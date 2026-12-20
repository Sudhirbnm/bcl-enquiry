/**
 * Brand Concepts Limited — Secondary Sale Relay (Google Apps Script)
 * Serves the Secondary Billing files, the Item Master and (optionally) a stock file
 * from Dropbox to secondary-sale.html, the same way the Buying and Open PO relays do.
 *
 * The Dropbox links are NOT kept in this file (the repository is public).
 * Put them in Project Settings → Script properties, key FILES, as JSON:
 *
 *   [
 *     {"name":"Secondary Billing 26-27.xlsx","type":"secondary","url":"https://www.dropbox.com/scl/fi/...&dl=0"},
 *     {"name":"Secondary Billing 25-26.xlsx","type":"secondary","url":"https://www.dropbox.com/scl/fi/...&dl=0"},
 *     {"name":"Item Master.xlsx","type":"master","url":"https://www.dropbox.com/scl/fi/...&dl=0"},   ← optional: without it the page uses the Buying Relay's Item Master
 *     {"name":"Secondary Stock.xlsx","type":"stock","url":"https://www.dropbox.com/scl/fi/...&dl=0"},
 *     {"name":"Margin Master.xlsb","type":"margin","url":"https://www.dropbox.com/scl/fi/...&dl=0"},
 *     {"name":"Purchase.xlsx","type":"purchase","url":"https://www.dropbox.com/scl/fi/...&dl=0"},
 *     {"name":"Discount.xlsx","type":"discount","url":"https://www.dropbox.com/scl/fi/...&dl=0"}   ← optional: EOSS discount per EAN (Discount filter),
 *     {"name":"Location Master.xlsx","type":"location","url":"https://www.dropbox.com/scl/fi/...&dl=0"}   ← optional: store ACTIVE / CLOSE (Closed stores)
 *   ]
 *
 *   type: "secondary" = one billing file per FY (the FY is read from the name, e.g. "26-27")
 *         "master"    = Item Master (EANCODE, Brand, Department, MRP)
 *         "stock"     = optional; PARTY / Location / EANCODE / Stock Qty
 *         "margin"    = optional; party margin: PARTY / BRAND (e.g. TH-SLG) / CD % → Net Realisation
 *         "location"  = optional; Location Master: PARTY / LOCATION / DEPT / ACTIVE /CLOSED / BRAND (+ zone, city…) → Closed stores
 *         "purchase"  = optional; Purchase report: EANCode / GRN Qty / Rate → cost for GP
 *                       (without it the page falls back to the Buying relay's FY GRN files)
 *
 * Deploy → Web app · Execute as: Me · Who has access: Anyone.
 * Paste the Web App URL into SECONDARY_RELAY in secondary-sale.html.
 *
 * Actions:
 *   ?action=list                      → {status:'ok', files:[{name,type}]}
 *   ?action=file&name=…&have=<ver>    → {status:'same', version} when unchanged,
 *                                       else {status:'ok', version, b64}
 */
function doGet(e) {
  const p = (e && e.parameter) || {};
  try {
    if (p.action === 'list') {
      return out({ status: 'ok', files: files().map(f => ({ name: f.name, type: f.type })) });
    }
    if (p.action === 'file') {
      const f = files().find(x => x.name === p.name);
      if (!f) return out({ status: 'error', message: 'Unknown file: ' + p.name });
      const r = UrlFetchApp.fetch(direct(f.url), { followRedirects: true, muteHttpExceptions: true });
      if (r.getResponseCode() !== 200) return out({ status: 'error', message: 'Dropbox returned HTTP ' + r.getResponseCode() + ' for ' + f.name });
      const bytes = r.getContent();
      const version = Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, bytes)
        .map(b => ('0' + (b & 255).toString(16)).slice(-2)).join('') + ':' + bytes.length;
      if (p.have && p.have === version) return out({ status: 'same', version: version });
      return out({ status: 'ok', version: version, b64: Utilities.base64Encode(bytes) });
    }
    return out({ status: 'error', message: 'Unknown action' });
  } catch (err) {
    return out({ status: 'error', message: String(err.message || err) });
  }
}

// In the deployed copy the links may instead be listed here (keep this list empty in the public repo).
const FILES_INLINE = [];
function files() {
  const raw = PropertiesService.getScriptProperties().getProperty('FILES') || (FILES_INLINE.length ? JSON.stringify(FILES_INLINE) : '');
  if (!raw) throw new Error('Script property FILES is not set');
  const list = JSON.parse(raw);
  return list.filter(f => f && f.name && f.type && f.url);
}

// a Dropbox share link → direct download
function direct(url) {
  let u = String(url).trim();
  if (/[?&]dl=0/.test(u)) return u.replace(/([?&])dl=0/, '$1dl=1');
  if (!/[?&]dl=1/.test(u)) u += (u.indexOf('?') >= 0 ? '&' : '?') + 'dl=1';
  return u;
}

function out(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
