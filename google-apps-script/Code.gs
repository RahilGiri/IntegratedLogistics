/**
 * Integrated Logistics — Google Apps Script Backend for Website Forms
 *
 * Saves every Quick-Quote Drawer & Contact Form submission to a Google Sheet
 * and emails an instant alert to admin@integratedlogistics.co.in,
 * vikasgiri2008@gmail.com, and rahilgiri1316@gmail.com.
 *
 * SETUP (takes ~2 minutes):
 * 1. Create a new Google Sheet (e.g. "Integrated Logistics Inquiries").
 * 2. Open Extensions -> Apps Script.
 * 3. Delete any default code and paste this entire file.
 * 4. Click Deploy -> New deployment -> Select type: Web app.
 * 5. Set "Execute as": Me
 *    Set "Who has access": Anyone
 * 6. Click Deploy, authorize permissions, and copy the Web app URL
 *    (looks like: https://script.google.com/macros/s/XXXX/exec).
 * 7. Paste that URL into FORM_ENDPOINT at the top of js/main.js.
 */

const NOTIFY_EMAIL = 'admin@integratedlogistics.co.in,vikasgiri2008@gmail.com,rahilgiri1316@gmail.com';
const SHEET_NAME = 'Inquiries';

const HEADERS = [
  'Timestamp (IST)',
  'Source Form',
  'Name / Company',
  'Phone',
  'Email',
  'Inquiry Type',
  'Service Mode',
  'Pickup City',
  'Drop City',
  'Message / Cargo Details',
  'Page URL',
];

function doPost(e) {
  try {
    const raw = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}';
    const data = JSON.parse(raw);

    // Silent honeypot check for spam bots
    if (data.website && String(data.website).trim() !== '') {
      return jsonResponse({ status: 'success', ignored: true });
    }

    const name = clean_(data.name);
    const phone = clean_(data.phone);
    if (!name || !phone) {
      return jsonResponse({ status: 'error', message: 'Name and phone number are required.' });
    }

    const timestamp = Utilities.formatDate(new Date(), 'Asia/Kolkata', 'dd-MMM-yyyy hh:mm a');
    const row = [
      timestamp,
      clean_(data.source || 'Website Form'),
      name,
      phone,
      clean_(data.email),
      clean_(data.subject),
      clean_(data.service),
      clean_(data.origin),
      clean_(data.destination),
      clean_(data.message),
      clean_(data.pageUrl),
    ];

    // 1. Append to Google Sheet (auto-creates tab + headers on first run)
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    let sheet = ss.getSheetByName(SHEET_NAME);
    if (!sheet) {
      sheet = ss.insertSheet(SHEET_NAME);
    }
    if (sheet.getLastRow() === 0) {
      sheet.appendRow(HEADERS);
      sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold');
      sheet.setFrozenRows(1);
    }
    sheet.appendRow(row);

    // 2. Send instant email notification
    const routeText = (data.origin || data.destination)
      ? `${clean_(data.origin) || '—'} → ${clean_(data.destination) || '—'}`
      : 'Not specified';

    const emailSubject = `[Integrated Logistics] New ${clean_(data.service || data.subject || 'Inquiry')} — ${name}`;
    const emailBody = [
      `New website inquiry received (${timestamp} IST)`,
      '--------------------------------------------------',
      `Source:       ${clean_(data.source || 'Website Form')}`,
      `Name/Company: ${name}`,
      `Phone:        ${phone}`,
      `Email:        ${clean_(data.email) || 'Not provided'}`,
      `Inquiry Type: ${clean_(data.subject) || '—'}`,
      `Service Mode: ${clean_(data.service) || '—'}`,
      `Route:        ${routeText}`,
      '',
      'Cargo Details / Message:',
      clean_(data.message) || '—',
      '',
      `Submitted from: ${clean_(data.pageUrl) || '—'}`,
    ].join('\n');

    const mailOptions = {
      to: NOTIFY_EMAIL,
      subject: emailSubject,
      body: emailBody,
    };
    const replyEmail = clean_(data.email);
    if (replyEmail && replyEmail.indexOf('@') > 0) {
      mailOptions.replyTo = replyEmail;
    }
    MailApp.sendEmail(mailOptions);

    return jsonResponse({ status: 'success', message: 'Inquiry saved and emailed.' });
  } catch (err) {
    return jsonResponse({ status: 'error', message: String(err) });
  }
}

function doGet() {
  return jsonResponse({ status: 'ok', service: 'Integrated Logistics Form Handler' });
}

function clean_(val) {
  return val == null ? '' : String(val).trim().slice(0, 2000);
}

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
