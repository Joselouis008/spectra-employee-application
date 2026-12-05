/* Builds the A4 application form (layout follows the company's paper form). */
(function () {
  "use strict";

  function date(iso) {
    if (!iso) return "";
    var p = iso.split("-");
    return p[2] + "-" + p[1] + "-" + p[0];
  }

  window.buildApplicationPdf = function (d, photo, logo, ref) {
    var doc = new window.jspdf.jsPDF({ unit: "mm", format: "a4", compress: true });
    var M = 10, W = 190, y;
    var v = function (k) { return String(d[k] || "").trim(); };

    function header(h, cx) {
      doc.setDrawColor(60).setLineWidth(0.2);
      doc.rect(M, M, W, h);
      if (logo) doc.addImage(logo.data, "PNG", M + 3, M + 3, 30, 30 * logo.h / logo.w, "logo");
      doc.setFont("helvetica", "bold").setFontSize(10.5);
      doc.text("SPECTRA CONSTRUCTIONS AND INFRASTRUCTURE PVT LTD", cx, M + 13, { align: "center" });
      doc.setFontSize(10.5).text("EMPLOYEE FORM", cx, M + 21, { align: "center" });
    }

    function table(body, widths, extra) {
      var columnStyles = {};
      widths.forEach(function (w, i) { columnStyles[i] = { cellWidth: w }; });
      var options = {
        startY: y, margin: { left: M, right: M, top: M, bottom: M }, theme: "grid", body: body,
        columnStyles: columnStyles, rowPageBreak: "avoid",
        styles: { font: "helvetica", fontSize: 8, cellPadding: 1.4, textColor: 20, lineColor: 60,
                  lineWidth: 0.2, valign: "middle", overflow: "linebreak", minCellHeight: 6.2 }
      };
      for (var k in extra) options[k] = extra[k];
      doc.autoTable ? doc.autoTable(options) : window.autoTable(doc, options);
      y = doc.lastAutoTable.finalY;
    }
    function L(text, extra) {
      var c = { content: text, styles: { fontStyle: "bold", fontSize: 7.3 } };
      for (var k in extra) c[k] = extra[k];
      return c;
    }

    header(41.5, 106);
    // Photo box at the top right, as on the paper form
    doc.rect(168, M, 32, 41.5);
    if (photo) doc.addImage(photo, "JPEG", 168.5, M + 0.5, 31, 40);
    y = M + 41.5;

    var age = v("age") ? " / " + v("age") + " yrs" : "";
    table([
      [L("ECODE"), "", L("E NAME"), v("ename"), L("DOJ"), date(v("doj"))],
      [L("BLOOD GROUP"), v("bloodGroup"), L("DOB / AGE"), date(v("dob")) + age, L("DESIGNATION"), v("designation")]
    ], [28, 22, 24, 62, 24, 30]);

    table([
      [L("AADHAAR NUMBER"), v("aadhaar"), L("PAN CARD NUMBER"), v("pan")],
      [L("NATIONALITY"), v("nationality"), L("UAN NO"), v("uan")],
      [L("EMAIL ID"), v("email"), L("BANK DETAILS", { rowSpan: 2 }),
        { content: "NAME : " + v("bankHolder") + "\nACCOUNT NO : " + v("bankAccount") +
          "\nBANK NAME : " + v("bankName") + "\nIFSC CODE : " + v("ifsc"), rowSpan: 2 }],
      [L("PERMANENT ADDRESS"), v("address")],
      [L("MOBILE NUMBER"), v("mobile"), L("EMERGENCY CO. NO"), v("emergency")]
    ], [34, 66, 30, 60]);

    var edu = [[L("ACADEMIC DETAILS", { rowSpan: 5 }), L("QUALIFICATION"), L("YEAR OF PASSING"), L("DIVISION SECURED"), L("INSTITUTE / UNIVERSITY")]];
    for (var i = 1; i <= 4; i++) edu.push([v("edu" + i + "_qualification"), v("edu" + i + "_year"), v("edu" + i + "_division"), v("edu" + i + "_institute")]);
    table(edu, [34, 48, 28, 30, 50]);

    function person(n, o) { return [v(n), v(o)].filter(Boolean).join("  -  "); }
    table([
      [L("FAMILY DETAILS", { rowSpan: 5 }), L("FATHER NAME - OCCUPATION"), person("father", "fatherOcc")],
      [L("MOTHER NAME - OCCUPATION"), person("mother", "motherOcc")],
      [L("SPOUSE NAME - OCCUPATION"), person("spouse", "spouseOcc")],
      [L("CHILD - 1"), v("child1")],
      [L("CHILD - 2"), v("child2")]
    ], [34, 48, 108]);

    var jobs = [[L("EMPLOYMENT DETAILS", { rowSpan: 5 }), L("NAME OF ORGANISATION"), L("DESIGNATION"), L("FROM - TO"), L("ANNUAL CTC")]];
    for (var j = 1; j <= 4; j++) jobs.push([v("job" + j + "_org"), v("job" + j + "_designation"), v("job" + j + "_period"), v("job" + j + "_ctc")]);
    table(jobs, [34, 58, 34, 36, 28]);
    table([[L("TOTAL YEARS OF WORK EXPERIENCE - " + (d.fresher ? "Fresher" : v("totalExp")), { styles: { halign: "center", fontStyle: "bold" } })]], [190]);

    function refText(n) { return [v("ref" + n + "Name"), v("ref" + n + "Phone")].filter(Boolean).join("  -  "); }
    table([[L("REFERENCE - 1"), refText(1), L("REFERENCE - 2"), refText(2)]], [34, 61, 30, 65]);

    var today = new Date();
    var iso = today.getFullYear() + "-" + ("0" + (today.getMonth() + 1)).slice(-2) + "-" + ("0" + today.getDate()).slice(-2);
    table([
      [L("SIGNATURE OF EMPLOYEE", { rowSpan: 2 }), { content: "", rowSpan: 2 }, L("DATE"), date(iso)],
      [L("PLACE"), v("place")]
    ], [34, 91, 25, 40]);

    // Office use page: left blank for the interviewer
    doc.addPage();
    header(32, 112);
    y = M + 32;
    var center = { styles: { halign: "center", fontStyle: "bold" }, colSpan: 7 };
    var rating = [
      [L("OFFICE USE ONLY", center)],
      [L("Rate each characteristic from 1 to 5, with 1 being the highest rating and 5 being the lowest", center)],
      [L("PERSONAL CHARACTERISTICS"), L("1"), L("2"), L("3"), L("4"), L("5"), L("COMMENTS")]
    ];
    ["Personal Appearance", "Poise, Manner", "Speech", "Cooperation with the interviewer", "Job - Related Characteristics",
     "Experience for this job", "Knowledge of Job", "Interpersonal Relationships", "Effectiveness"].forEach(function (n) {
      rating.push([n, "", "", "", "", "", ""]);
    });
    table(rating, [55, 10, 10, 10, 10, 10, 85]);
    table([[{ content: "Remarks :", styles: { minCellHeight: 24, valign: "top", fontStyle: "bold" } }]], [190]);
    table([
      [L("Proposed CTC - PM"), "", L("Proposed Designation"), ""],
      [L("Proposed CTC - PA"), "", L("Place of Posting"), ""],
      [L("Interviewer Signature"), "", L("Date of Interview"), ""]
    ], [40, 55, 40, 55]);

    var pages = doc.getNumberOfPages();
    for (var p = 1; p <= pages; p++) {
      doc.setPage(p).setFont("helvetica", "normal").setFontSize(7).setTextColor(110);
      doc.text((ref ? "Ref: " + ref + "   " : "") + "Page " + p + " of " + pages, 200, 292, { align: "right" });
    }
    return doc;
  };
})();
