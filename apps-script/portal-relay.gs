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
    sheet.appendRow([
      data.id, data.submittedAt, data.type, data.company, data.thirdParty,
      data.contact, data.phone, data.email, data.city, data.brands,
      data.category, data.productName, data.productSize, data.quantity, data.budget,
      data.occasion, data.deliveryDate, data.deliveryLocCount,
      data.deliveryLoc, data.specialReq, data.salesName, data.channel, data.reference
    ]);
    return json_({ status: 'success' });
  } catch (err) { return json_({ status: 'error', message: String(err) }); }
}
