# Picnic interest registration (stage one), static version

A static page for GitHub Pages. Responses are saved to a private Google Sheet and emailed to you.

## Setup (about 10 minutes)
1. **Create the Sheet.** In Google Sheets, make a new blank spreadsheet and name it "Picnic responses". Keep it private (never share the link publicly).
2. **Add the script.** In the Sheet: Extensions > Apps Script. Delete the sample code, paste in `apps-script/Code.gs`, and save.
3. **Deploy it.** Deploy > New deployment > type **Web app**. Set *Execute as*: **Me**, *Who has access*: **Anyone**. Deploy, approve the permission prompts, and copy the **Web app URL**.
4. **Connect the page.** Paste that URL into `config.js` in place of `PASTE_YOUR_WEB_APP_URL_HERE`.
5. **Publish.** Push these files to GitHub and turn on Settings > Pages (deploy from the main branch, root folder).
6. **Test.** Submit the form yourself. A row should appear in the "Responses" tab and an email should arrive in your Gmail.

If you edit `Code.gs` later, use Deploy > Manage deployments > Edit > New version so the live URL picks up the change.

## Organizer view
Open the Sheet: Data > Create a filter to filter by school, Lagos area, "Close to Ikeja?" and "Available?". File > Download > CSV or Excel exports everything.
Nobody is hidden or auto-rejected.

## Notes
- Duplicates (same email or phone) are rejected by the script. Server-side validation, a hidden trap field and a timing check run in the script.
- Free Gmail allows about 100 script emails a day. Rows are still saved after that. Set `SEND_EMAILS = false` to turn emails off.
- The Web app URL is visible in the page source. That's normal: it can only add responses, not read them.
- If `config.js` isn't filled in, the form shows an error instead of pretending to save.
