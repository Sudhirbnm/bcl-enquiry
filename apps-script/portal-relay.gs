/**
 * Brand Concepts Limited — Portal Relay (Google Apps Script)
 * Saves the portal's enquiry form into the "Institutional Enquiries" sheet and passes on published report data.
 * It has nothing to do with logins: users, passwords and access live in the AI relay (ai-relay.gs).
 * Deploy → Web app · Execute as: Me · Who has access: Anyone. The account needs edit access to the sheet.
 */
const SHEET_ID = '1gOTr8sAGYpbLbI-U5J4iBBmwafaf1RGKdUbl3wrgFrQ';
const CSV = {
  getBuyingData: 'https://docs.google.com/spreadsheets/d/e/2PACX-1vR79cB8jbVKOI91P7935cuoa9o8jRw5dYrBZRS_jzjcS_o9mG3T4T96VDXBslF1duZTr5e3qMJ4BM-j/pub?gid=363091407&single=true&output=csv',
  getSecondaryData: 'https://docs.google.com/spreadsheets/d/e/2PACX-1vSHpkEWfsR6_jSQLfRzVGiLii17zcI7x9v3RRMSRZ-di6nrgSQakrVPffX-0VD0838O2z64KTz0lfeN/pub?gid=0&single=true&output=csv',
  getInwardData: 'https://docs.google.com/spreadsheets/d/e/2PACX-1vSrFi63lFtAJ2Xt785caEHNfp5J0ChHr6P3k-TkzUPuBOVwVT68_39DXP3SV2KysohK3ydMNEUlz2ic/pub?gid=229194212&single=true&output=csv'
};

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function doGet(e) {
  try {
    const action = (e && e.parameter && e.parameter.action) || '';
    if (Object.keys(CSV).indexOf(action) < 0) return json_({ status: 'ok' });
    return ContentService.createTextOutput(UrlFetchApp.fetch(CSV[action]).getContentText()).setMimeType(ContentService.MimeType.TEXT);
  } catch (err) { return json_({ status: 'error', message: String(err) }); }
}

function doPost(e) {
  try {
    const data = JSON.parse(e.parameter && e.parameter.payload ? e.parameter.payload : e.postData.contents);
    // only enquiries: the form sends action "enquiry", older copies of it send no action
    if (data.action && data.action !== 'enquiry') return json_({ status: 'error', message: 'Unknown action' });
    const ss = SpreadsheetApp.openById(SHEET_ID);
    const sheet = ss.getSheetByName('Institutional Enquiries') || ss.getSheetByName('Sheet1');
    sheet.appendRow(enquiryRow_(data));
    return json_({ status: 'success' });
  } catch (err) { return json_({ status: 'error', message: String(err) }); }
}

// One sheet row, in the order of the sheet's headings. The names are the ones the form in index.html sends.
function enquiryRow_(d) {
  const text = v => { const s = String(v == null ? '' : v).trim(); return s && "'" + s; };   // the ' keeps "+91 98…" or "=…" as plain text
  const number = v => /^\d[\d,]*(\.\d+)?$/.test(String(v || '').trim()) ? Number(String(v).replace(/,/g, '')) : text(v);
  const today = Utilities.formatDate(new Date(), 'Asia/Kolkata', 'dd MMM yyyy');
  const id = /^ENQ-\w{1,20}$/.test(d.id || '') ? d.id : 'ENQ-' + Date.now().toString(36).toUpperCase();
  const deliveryDate = /^\d{4}-\d\d-\d\d$/.test(d.deliveryDate || '') ? d.deliveryDate : text(d.deliveryDate);
  return [
    id, today, d.source === 'third' ? 'Via 3rd Party' : 'Direct', text(d.clientName), text(d.agencyName),
    text(d.contactPerson), text(d.phone), text(d.email), text(d.city), text(d.brands),
    text(d.category), text(d.productName), text(d.sizes), number(d.quantity), number(d.budget),
    text(d.occasion), deliveryDate, '',                    // No. of Locations: the form does not ask for it
    text(d.deliveryLoc), text(d.specialReq), text(d.ownerName), text(d.ownerChannel), text(d.refNo)
  ];
}
