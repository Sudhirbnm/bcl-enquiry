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
 *         "budget"    = optional; Secondary Budget: PARTY / Location / BRAND / DPT / Apr-NSV … Mar-NSV (₹ Lakhs) → Budget, Achv %, Gap
 *         "whstock"   = optional; WH Stock: EANCODE / Total Stock / Reserved / Free Stock → warehouse stock (Merchandising tab)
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
    if (p.action === 'bagline') return out(bagline());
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

// ---- action=bagline: every bagline.com product picture by EAN (Shopify variant SKU = EAN), read live (2026-12-20) ----
// The report matches EAN → Brand · Style · Colour through the Item Master. EXTRA_IMAGES: [Brand, Style, Colour, link] for
// styles not listed on bagline under their own EANs (e.g. NOS reorders re-coded with new EANs); Style Images.xlsx rows win over both.
const EXTRA_IMAGES = [
 [
  "JUICY COUTURE",
  "BLOSSOM PAILLETTES SB",
  "Black",
  "https://cdn.shopify.com/s/files/1/0642/9927/0400/files/8903496304589_1_0c9bffcd-2700-4821-8d3d-b7dd31756d09.jpg"
 ],
 [
  "JUICY COUTURE",
  "BLOSSOM PAILLETTES SB",
  "PINK GLOW",
  "https://cdn.shopify.com/s/files/1/0642/9927/0400/files/8903496304596_1_43cc0ed0-709e-4767-860e-a79c09cefff3.jpg"
 ],
 [
  "JUICY COUTURE",
  "DAYDREAMER HOBO",
  "DARK SAND",
  "https://cdn.shopify.com/s/files/1/0642/9927/0400/files/8903496304459_1.jpg"
 ],
 [
  "JUICY COUTURE",
  "DAYDREAMER HOBO",
  "Dark Red",
  "https://cdn.shopify.com/s/files/1/0642/9927/0400/files/8903496304336_1_4d63e648-ba81-49a1-b42c-d1b325b07739.jpg"
 ]
];
// Shops read live; Shopify variant SKU = EAN. The brand's own Indian site comes first, so its picture wins (Sumit, 2026-12-20:
// JC pictures from juicycouture.in, Off-White from off---white.in); bagline.com covers the other brands.
// A page the shop refuses (e.g. 429 too many requests) is asked again, so one busy moment can't drop a whole site (2026-12-25:
// JC apparel lost its pictures that way). sites = products read per shop, so the report can tell a partial list.
const SHOPS = ['https://juicycouture.in', 'https://www.off---white.in', 'https://www.bagline.com'];
function bagline() {
  const rows = [], seen = {}, sites = {};
  SHOPS.forEach(site => {
    let n = 0, done = false;
    for (let start = 1; start < 200 && !done; start += 4) {
      let pages = [start, start + 1, start + 2, start + 3], got = {};
      for (let tryNo = 0; tryNo < 4 && pages.length; tryNo++) {
        if (tryNo) Utilities.sleep(1500 * tryNo);
        const res = UrlFetchApp.fetchAll(pages.map(pg => ({ url: site + '/products.json?limit=250&page=' + pg, muteHttpExceptions: true })));
        const again = [];
        res.forEach((r, i) => {
          if (r.getResponseCode() !== 200) { again.push(pages[i]); return; }
          try { got[pages[i]] = JSON.parse(r.getContentText()).products || []; } catch (e) { again.push(pages[i]); }
        });
        pages = again;
      }
      for (let pg = start; pg < start + 4; pg++) {
        const ps = got[pg];
        if (!ps || !ps.length) { done = true; break; }
        n += ps.length;
        ps.forEach(p => {
          const i0 = p.images && p.images[0] && p.images[0].src;
          (p.variants || []).forEach(v => {
            const sku = String(v.sku || '').trim(), im = (v.featured_image && v.featured_image.src) || i0;
            if (sku && im && !seen[sku]) { seen[sku] = 1; rows.push([sku, String(im).split('?')[0]]); }
          });
        });
      }
    }
    sites[site.replace(/^https:\/\/(www\.)?/, '')] = n;
  });
  return { status: 'ok', rows: rows, extra: EXTRA_IMAGES, sites: sites, fetchedAt: new Date().toISOString() };
}
