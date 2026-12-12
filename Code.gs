/**
 * Picnic interest registration: receives form submissions, saves them to this
 * Google Sheet, and emails the organizer. Bound to the Sheet (Extensions > Apps Script).
 */
var NOTIFY_EMAIL = '';   // leave empty to email the Google account that owns this script
var SEND_EMAILS = true;  // free Gmail can send ~100 script emails/day; rows still save if the quota is hit
var SHEET_NAME = 'Responses';
var HEADERS = ['Submitted (UTC)', 'Name', 'Surname', 'Email', 'Phone', 'School',
  'Why should they join?', 'Profession', 'Lagos area', 'Close to Ikeja?', 'Available?'];
var PROXIMITY = ['Very close', 'Close', 'Not close'];
var AVAILABILITY = ['Yes', 'No'];

function out_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
function clean_(v) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); }
function safe_(v) { v = String(v); return /^[=+\-@\t\r]/.test(v) ? "'" + v : v; }

function validate_(d) {
  var e = {}, o = {};
  ['name', 'surname', 'email', 'school', 'area'].forEach(function (f) { o[f] = clean_(d[f]); });
  o.reason = String(d.reason == null ? '' : d.reason).trim();
  o.profession = clean_(d.profession);
  var labels = { name: 'your name', surname: 'your surname', email: 'your email', school: 'your school',
    reason: 'your reason', area: 'your area in Lagos' };
  var max = { name: 60, surname: 60, email: 120, school: 120, reason: 1500, profession: 80, area: 80 };
  Object.keys(labels).forEach(function (f) { if (!o[f]) e[f] = 'Please enter ' + labels[f] + '.'; });
  Object.keys(max).forEach(function (f) { if ((o[f] || '').length > max[f]) e[f] = 'Please keep this under ' + max[f] + ' characters.'; });
  if (!e.email && !/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(o.email)) e.email = 'Enter a valid email address, like name@example.com.';
  var raw = String(d.phone == null ? '' : d.phone).replace(/[\s\-().]/g, '');
  var m = raw.match(/^(?:\+?234|0)([789][01]\d{8})$/);
  if (!raw) e.phone = 'Please enter your phone number.';
  else if (!m) e.phone = 'Enter a Nigerian number, like 0803 123 4567 or +234 803 123 4567.';
  else o.phone = '+234' + m[1];
  if (!e.reason && o.reason.length < 20) e.reason = 'Tell us a little more (at least 20 characters).';
  o.proximity = clean_(d.proximity); o.availability = clean_(d.availability);
  if (PROXIMITY.indexOf(o.proximity) < 0) e.proximity = 'Choose how close you are to Ikeja.';
  if (AVAILABILITY.indexOf(o.availability) < 0) e.availability = 'Let us know if you\u2019d be available.';
  return { values: o, errors: e };
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
    var d;
    try { d = JSON.parse(e.postData.contents); } catch (err) { return out_({ ok: false, error: 'Invalid request.' }); }
    // Spam traps: hidden field filled in, or form submitted implausibly fast.
    if (d.website || (typeof d.elapsed === 'number' && d.elapsed < 2500)) return out_({ ok: true });

    var r = validate_(d);
    if (Object.keys(r.errors).length) return out_({ ok: false, errors: r.errors });
    var v = r.values;

    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME);
    if (sheet.getLastRow() === 0) {
      sheet.appendRow(HEADERS);
      sheet.setFrozenRows(1);
      sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold');
    }
    // Duplicate check on email or phone.
    var last = sheet.getLastRow();
    if (last > 1) {
      var rows = sheet.getRange(2, 4, last - 1, 2).getValues();
      for (var i = 0; i < rows.length; i++) {
        if (String(rows[i][0]).toLowerCase() === v.email.toLowerCase() || String(rows[i][1]).replace(/^'/, '') === v.phone) {
          return out_({ ok: false, errors: { email: 'This email or phone number has already registered an interest. No need to send it again.' } });
        }
      }
    }
    var phoneCell = sheet.getRange(last + 1, 5);
    phoneCell.setNumberFormat('@');
    sheet.appendRow([new Date().toISOString().slice(0, 19).replace('T', ' '), safe_(v.name), safe_(v.surname),
      safe_(v.email), v.phone, safe_(v.school), safe_(v.reason), safe_(v.profession), safe_(v.area),
      v.proximity, v.availability]);
    SpreadsheetApp.flush();

    if (SEND_EMAILS) {
      try {
        MailApp.sendEmail({
          to: NOTIFY_EMAIL || Session.getEffectiveUser().getEmail(),
          subject: 'New picnic interest: ' + v.name + ' ' + v.surname + ' (' + v.availability + ')',
          body: 'Name: ' + v.name + ' ' + v.surname + '\nEmail: ' + v.email + '\nPhone: ' + v.phone +
            '\nSchool: ' + v.school + '\nProfession: ' + (v.profession || '-') + '\nArea: ' + v.area +
            '\nClose to Ikeja: ' + v.proximity + '\nAvailable: ' + v.availability +
            '\n\nWhy they should join:\n' + v.reason
        });
      } catch (mailErr) { /* the row is already saved; ignore email quota errors */ }
    }
    return out_({ ok: true });
  } catch (err) {
    return out_({ ok: false, error: 'We couldn\u2019t save your response. Please try again shortly.' });
  } finally {
    try { lock.releaseLock(); } catch (x) {}
  }
}

// Visiting the web app URL in a browser shows nothing about respondents.
function doGet() { return out_({ ok: true, service: 'picnic-interest' }); }
