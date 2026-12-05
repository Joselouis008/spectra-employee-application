# Spectra Employee Application Form

GitHub Pages (website) + Google Apps Script (sends the email). No Drive, Sheets or database.

## Files
| File | Purpose |
|---|---|
| `index.html`, `styles.css` | The form |
| `app.js` | Validation, photo preview, submission |
| `pdf.js` | Builds the 2-page A4 form in your paper layout |
| `config.js` | **Your Web App URL goes here** |
| `assets/logo.png` | Logo cropped from your scanned form (replace with the original if you have it) |
| `vendor/` | jsPDF 4.2.1 and jsPDF-AutoTable 5.0.9 (both MIT) |
| `apps-script/Code.gs` | **Email backend: your HR email goes here** |
| `apps-script/appsscript.json` | Permissions (send email only) |

## Part A: Email backend (about 10 minutes)
1. Sign in to the Google account that should **send** the emails. A company Google Workspace account is recommended.
2. Open <https://script.google.com> and choose **New project**. Name it `Spectra Application Mailer`.
3. Replace everything in `Code.gs` with the contents of `apps-script/Code.gs`.
4. Change `HR_EMAIL: 'hr@example.com'` to your HR address. Save.
5. **Project Settings** (gear icon): tick **Show "appsscript.json" manifest file in editor**. Back in the editor, replace `appsscript.json` with the supplied one. Save.
6. In the toolbar select the function `sendTestEmail`, click **Run**, and allow the permission. If Google shows "Google hasn't verified this app", choose **Advanced > Go to project** (it is your own script).
7. Check that HR received the test email (also look in Spam).
8. **Deploy > New deployment > gear > Web app**. Set **Execute as: Me** and **Who has access: Anyone**. Click **Deploy**.
9. Copy the **Web app URL** ending in `/exec`.
10. Open that URL in a private window. You should see `{"ok":true,...}`.

If "Anyone" is not offered, your Workspace administrator has restricted it. Ask them to allow it for this script.

## Part B: Website
1. Open `config.js` and replace `PASTE_YOUR_WEB_APP_URL_HERE` with the `/exec` URL. Save.
2. On <https://github.com> choose **New repository**, e.g. `spectra-application`. Public (GitHub Free needs a public repository for Pages).
3. **Add file > Upload files**. Drag in everything **inside** this folder, keeping the `assets` and `vendor` folders. `index.html` must be at the top level. Commit.
4. **Settings > Pages**: Source **Deploy from a branch**, Branch **main**, folder **/ (root)**. Save.
5. After a few minutes the address appears there: `https://<username>.github.io/spectra-application/`

Do not commit your edited `Code.gs` (with the real HR address) to the public repository; you can skip uploading the `apps-script` folder altogether.

Git command line alternative:
```
git init && git add . && git commit -m "Application form" && git branch -M main
git remote add origin https://github.com/<username>/spectra-application.git && git push -u origin main
```

## Part C: Test before sharing
- [ ] Submit with sample (not real) data from a phone and from a computer
- [ ] HR receives one email with 6 attachments: form PDF, photo, Aadhaar, PAN, passbook, resume
- [ ] The photo appears in the email body and on the form PDF
- [ ] Download PDF and Print work
- [ ] Empty submission is blocked with highlighted fields

## Changing things later
- Website: edit the file on GitHub and commit. Hard-refresh to see it.
- `Code.gs`: save, then **Deploy > Manage deployments > edit (pencil) > Version: New version > Deploy**. This keeps the same URL. Saving alone does not update the live app.

## Troubleshooting
| Symptom | Check |
|---|---|
| "Form is not connected yet" | `config.js` URL must start `https://script.google.com/` and end `/exec` |
| "Could not confirm delivery" | Access must be **Anyone**; open the `/exec` URL in a private window. Also check HR's inbox, then retry |
| No email | Spam folder; `HR_EMAIL`; Apps Script **Executions** page |
| "Daily email limit" | Google's quota (below) |
| Applicant cannot type their language | The PDF supports English characters only |

## Limits
- Google's published quota: 100 email recipients per day for gmail.com accounts, 1,500 for Workspace. Each HR address counts. Quotas can change: <https://developers.google.com/apps-script/guides/services/quotas>
- 4 MB per document and 5 MB for the original photo, so the email stays within the 25 MB attachment limit.
- The script accepts up to 30 submissions an hour (`MAX_PER_HOUR`).

## Privacy and security: please read
- Nothing is written to Drive or Sheets, and the website keeps nothing in the browser. **Copies do exist in email**: the HR inbox and the sending account's Sent folder. Limit who can open them, turn on 2-step verification, and set a deletion schedule.
- The script remembers only random reference numbers and an hourly counter, for up to 6 hours, to stop duplicate emails.
- GitHub says Pages "shouldn't be used for sensitive transactions like sending passwords or credit card numbers". Applicant data here goes straight to Google, not to GitHub, but this form collects Aadhaar and bank details, so have your company approve this hosting choice.
- Aadhaar and bank data carry legal duties in India (including the DPDP Act). Ask your legal adviser about the consent wording, retention period and whether masked Aadhaar is enough.
- The form is public: anyone with the link can submit. For stronger protection add a CAPTCHA with server-side verification.
- Treat attachments from applicants with care and keep virus scanning on.
