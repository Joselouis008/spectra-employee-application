(function () {
  "use strict";

  var MB = 1024 * 1024;
  var MAX_DOC = 4 * MB, MAX_PHOTO = 5 * MB;
  var DOCS = { docAadhaar: "Aadhaar", docPan: "PAN", docPassbook: "Bank_Passbook", docResume: "Resume" };
  var RULES = {
    aadhaar: [/^[2-9]\d{3}\s?\d{4}\s?\d{4}$/, "Enter a 12-digit Aadhaar number"],
    pan: [/^[A-Z]{5}\d{4}[A-Z]$/, "PAN format is ABCDE1234F"],
    uan: [/^\d{12}$/, "UAN has 12 digits"],
    mobile: [/^[6-9]\d{9}$/, "Enter a 10-digit mobile number"],
    account: [/^\d{9,18}$/, "Account number has 9 to 18 digits"],
    ifsc: [/^[A-Z]{4}0[A-Z0-9]{6}$/, "IFSC format is SBIN0001234"],
    year: [/^(19|20)\d{2}$/, "Enter a 4-digit year"]
  };

  var form = document.getElementById("appForm");
  var statusEl = document.getElementById("status");
  var submitBtn = document.getElementById("submitBtn");
  var photoData = "", logo = null, busy = false, finalDoc = null, finalName = "";
  var submissionId = newId();

  function $(id) { return document.getElementById(id); }
  function all(sel) { return Array.prototype.slice.call(form.querySelectorAll(sel)); }

  function newId() {
    var a = new Uint8Array(6);
    window.crypto.getRandomValues(a);
    return "SPC-" + new Date().toISOString().slice(0, 10).replace(/-/g, "") + "-" +
      Array.prototype.map.call(a, function (b) { return ("0" + b.toString(16)).slice(-2); }).join("").toUpperCase();
  }

  function say(text, bad) {
    statusEl.textContent = text;
    statusEl.className = "status" + (bad ? " bad" : "");
  }

  function setError(el, message) {
    var field = el.closest(".field") || el.closest("label");
    el.setAttribute("aria-invalid", message ? "true" : "false");
    if (!field) return;
    field.classList.toggle("invalid", !!message);
    var span = field.querySelector(".err");
    if (span) span.textContent = message;
  }

  /* ---------- Validation ---------- */
  function check(el) {
    var msg = "";
    var isFile = el.type === "file";
    var value = isFile ? "" : el.value.trim();

    if (el.disabled || el.readOnly || el.name === "website") msg = "";
    else if (el.type === "checkbox") msg = el.required && !el.checked ? "Please tick this box" : "";
    else if (isFile) {
      var file = el.files[0];
      if (!file) msg = el.required ? "Please upload this file" : "";
      else {
        var ext = (file.name.split(".").pop() || "").toLowerCase();
        var allowed = el.accept.indexOf("image/") === 0 ? ["jpg", "jpeg", "png"] : el.accept.replace(/\./g, "").split(",");
        var limit = el.id === "photo" ? MAX_PHOTO : MAX_DOC;
        if (allowed.indexOf(ext) < 0) msg = "This file type is not accepted";
        else if (!file.size) msg = "This file is empty";
        else if (file.size > limit) msg = "File is larger than " + limit / MB + " MB";
        else if (el.id === "photo" && !photoData) msg = "This image could not be read";
      }
    } else if (el.required && !value) msg = "This field is required";
    else if (el.validity.badInput) msg = "Enter a valid value";
    else if (value) {
      var rule = RULES[el.dataset.rule];
      if (rule && !rule[0].test(value)) msg = rule[1];
      else if (el.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) msg = "Enter a valid email address";
      else if (el.type === "number" && !el.validity.valid) msg = "Enter a number from 0 to 60 (one decimal)";
      else if (/[^\x20-\x7E\r\n]/.test(value)) msg = "Please use English letters, numbers and symbols only";
      else if (el.id === "dob") {
        var a = ageFrom(value);
        if (a === "" || a < 18 || a > 70) msg = "Age must be between 18 and 70";
      } else if (el.id === "bankAccount2" && value !== $("bankAccount").value.trim()) msg = "Account numbers do not match";
    }

    // An optional row that has been started must be completed
    var row = el.closest("fieldset.row");
    if (!msg && !el.disabled && row && !value) {
      var started = Array.prototype.some.call(row.querySelectorAll("input"), function (i) { return i.value.trim(); });
      if (started) msg = "Complete this row";
    }
    // Reference 2: name and number go together
    if (!msg && !value && (el.id === "ref2Name" || el.id === "ref2Phone") &&
        ($("ref2Name").value.trim() || $("ref2Phone").value.trim())) msg = "Complete this reference";

    setError(el, msg);
    return !msg;
  }

  function validate() {
    var first = null;
    all("input, select, textarea").forEach(function (el) {
      if (!check(el) && !first) first = el;
    });
    if (first) {
      first.scrollIntoView({ block: "center" });
      first.focus({ preventScroll: true });
      say("Please correct the highlighted fields.", true);
    }
    return !first;
  }

  /* ---------- Form behaviour ---------- */
  function ageFrom(iso) {
    var b = new Date(iso + "T00:00:00"), n = new Date();
    if (isNaN(b)) return "";
    var a = n.getFullYear() - b.getFullYear();
    if (n.getMonth() < b.getMonth() || (n.getMonth() === b.getMonth() && n.getDate() < b.getDate())) a--;
    return a;
  }

  function loadImage(src) {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      img.onload = function () { resolve(img); };
      img.onerror = reject;
      img.src = src;
    });
  }

  // Centre-crop to passport ratio (35 x 45) and compress
  function preparePhoto(file) {
    var url = URL.createObjectURL(file);
    return loadImage(url).then(function (img) {
      var c = document.createElement("canvas");
      c.width = 413; c.height = 531;
      var ctx = c.getContext("2d");
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, c.width, c.height);
      var s = Math.max(c.width / img.width, c.height / img.height);
      ctx.drawImage(img, (c.width - img.width * s) / 2, (c.height - img.height * s) / 2, img.width * s, img.height * s);
      URL.revokeObjectURL(url);
      return c.toDataURL("image/jpeg", 0.9);
    });
  }

  $("photo").addEventListener("change", function () {
    var input = this, file = input.files[0];
    photoData = "";
    $("photoPreview").hidden = true;
    $("photoPlaceholder").hidden = false;
    if (!file) return check(input);
    preparePhoto(file).then(function (data) {
      if (input.files[0] !== file) return;
      photoData = data;
      $("photoPreview").src = data;
      $("photoPreview").hidden = false;
      $("photoPlaceholder").hidden = true;
      check(input);
    }).catch(function () { check(input); });
  });

  Object.keys(DOCS).forEach(function (id) {
    $(id).addEventListener("change", function () {
      var f = this.files[0];
      this.parentNode.querySelector(".chosen").textContent =
        check(this) && f ? "Selected: " + f.name + " (" + (f.size / MB).toFixed(2) + " MB)" : "";
    });
  });

  form.addEventListener("input", function (e) {
    var el = e.target;
    if (el.hasAttribute("data-upper")) el.value = el.value.toUpperCase();
    if (el.getAttribute("aria-invalid") === "true" && el.type !== "file") check(el);
  });
  form.addEventListener("focusout", function (e) {
    var el = e.target;
    if (el.matches("input:not([type=file]):not([type=checkbox]), textarea") && el.value) check(el);
  });
  $("dob").addEventListener("change", function () { $("age").value = ageFrom(this.value); });

  all(".add").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var group = btn.dataset.add;
      var next = form.querySelector('fieldset[data-group="' + group + '"][hidden]');
      if (next) next.hidden = false;
      if (!form.querySelector('fieldset[data-group="' + group + '"][hidden]')) btn.hidden = true;
    });
  });

  $("fresher").addEventListener("change", function () {
    var off = this.checked;
    $("expBlock").hidden = off;
    Array.prototype.forEach.call($("expBlock").querySelectorAll("input"), function (i) {
      i.disabled = off;
      setError(i, "");
    });
  });

  // Changed details get a new reference, so a retry never drops an edit as a "duplicate"
  form.addEventListener("change", function () { submissionId = newId(); });

  /* ---------- PDF ---------- */
  function collect() {
    var d = {};
    all("input, select, textarea").forEach(function (el) {
      if (!el.name || el.type === "file" || el.disabled) return;
      d[el.name] = el.type === "checkbox" ? el.checked : el.value.trim();
    });
    return d;
  }

  function makePdf(ref) { return window.buildApplicationPdf(collect(), photoData, logo, ref); }

  function fileName() {
    var n = $("ename").value.trim().replace(/[^A-Za-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
    return "Application_" + (n || "Draft") + ".pdf";
  }

  function printDoc(doc) {
    doc.autoPrint();
    var url = doc.output("bloburl");
    // Pop-up blocked: fall back to a download the user can print
    if (!window.open(url, "_blank")) doc.save(fileName());
  }

  // Download and Print work on a partly filled form too
  $("previewBtn").addEventListener("click", function () { makePdf("").save(fileName()); });
  $("printBtn").addEventListener("click", function () { printDoc(makePdf("")); });
  $("doneDownload").addEventListener("click", function () { finalDoc.save(finalName); });
  $("donePrint").addEventListener("click", function () { printDoc(finalDoc); });
  $("newBtn").addEventListener("click", function () { window.location.reload(); });

  /* ---------- Submission ---------- */
  function toBase64(file) {
    return new Promise(function (resolve, reject) {
      var r = new FileReader();
      r.onload = function () { resolve(String(r.result).split(",")[1]); };
      r.onerror = function () { reject(new Error("Could not read " + file.name + ". Please select it again.")); };
      r.readAsDataURL(file);
    });
  }

  function send(url, payload) {
    var abort = new AbortController();
    var timer = setTimeout(function () { abort.abort(); }, 150000);
    // text/plain keeps this a "simple" request; Apps Script cannot answer a CORS pre-flight
    return fetch(url, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payload),
      redirect: "follow",
      signal: abort.signal
    }).then(function (res) {
      return res.json();
    }).catch(function () {
      throw new Error("We could not confirm delivery. Check your connection and press Submit again without changing anything, so HR does not get a duplicate email.");
    }).then(function (out) {
      clearTimeout(timer);
      if (!out || !out.ok) throw new Error((out && out.error) || "The server rejected the application.");
      return out;
    });
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (busy || !validate()) return;
    var url = (window.APP_CONFIG && window.APP_CONFIG.APPS_SCRIPT_URL) || "";
    if (!/^https:\/\/script\.google\.com\/.+\/exec$/.test(url)) {
      return say("This form is not connected yet. Add the Web App URL in config.js.", true);
    }

    busy = true;
    submitBtn.disabled = true;
    say("Sending your application. Please keep this page open…");

    var d = collect(), doc, name = fileName();
    var jobs = Object.keys(DOCS).map(function (id) {
      var f = $(id).files[0];
      return toBase64(f).then(function (data) {
        return { key: id, ext: f.name.split(".").pop().toLowerCase(), data: data };
      });
    });

    Promise.all(jobs).then(function (files) {
      doc = makePdf(submissionId);
      return send(url, {
        submissionId: submissionId,
        website: form.elements.website.value,
        consent: d.consent === true,
        applicant: { name: d.ename, designation: d.designation, email: d.email, mobile: d.mobile, place: d.place },
        form: doc.output("datauristring").split(",")[1],
        photo: photoData.split(",")[1],
        files: files
      });
    }).then(function () {
      finalDoc = doc;
      finalName = name;
      $("refNo").textContent = submissionId;
      form.hidden = true;
      document.querySelector(".intro").hidden = true;
      $("done").hidden = false;
      $("done").scrollIntoView();
    }).catch(function (err) {
      say(err.message, true);
    }).then(function () {
      busy = false;
      submitBtn.disabled = false;
    });
  });

  window.addEventListener("beforeunload", function (e) {
    if (!form.hidden && ($("ename").value || photoData)) { e.preventDefault(); e.returnValue = ""; }
  });

  /* ---------- Start-up ---------- */
  var today = new Date();
  $("dob").max = (today.getFullYear() - 18) + "-" + ("0" + (today.getMonth() + 1)).slice(-2) + "-" + ("0" + today.getDate()).slice(-2);

  loadImage("assets/logo.png").then(function (img) {
    var c = document.createElement("canvas");
    c.width = img.width; c.height = img.height;
    var ctx = c.getContext("2d");
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(img, 0, 0);
    logo = { data: c.toDataURL("image/png"), w: img.width, h: img.height };
  }).catch(function () { /* the PDF is still produced without the logo */ });
})();
