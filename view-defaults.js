/* Ganak — admin default views (Sumit, 2026-12-21).
   The portal owner (Sumit) gets a "View" button on every report:
     · Arrange columns — ◀ ▶ arrows (or drag) on every column heading change the column sequence;
       a heading over a group of columns moves the whole group.
     · Save as default view — saves the column sequence and the page's view set-up (filters) for everybody.
     · Back to built-in view — removes the saved default.
   Everybody else just opens the reports in the admin's saved view; their own changes last for their visit only.
   Defaults live in the AI relay (Script properties VIEW_<page>); this browser keeps a copy so a report opens at once.
   A page can register its own view state: VIEWDEF.register({key, get, describe, scope}).
   Pages that don't keep their filter selects (select[id], outside tables and pop-ups) as the default;
   period pickers (FY / month / week / date) are never saved, so the reports stay rolling. */
(function () {
  const RELAY = 'https://script.google.com/macros/s/AKfycbwWP1jZqjr0gFvPlHL_4DNeEARJ1bk3Hc79HLSAQpLz63zjJdtFnBezmhlJHO2iHsdNMQ/exec';
  const PAGE = (location.pathname.split('/').pop() || 'index').replace(/\.html?$/i, '') || 'index';
  const CK = 'bcl_views_v1';
  const PERIOD = /(^|[-_])(fy|year|years|month|months|mfrom|mto|from|to|week|weeks|date|period|day)s?($|[-_])/i;
  let user = null; try { user = JSON.parse(sessionStorage.getItem('bcl_user') || 'null'); } catch (e) { }
  const ADMIN = !!(user && user.owner);   // only the portal owner (Sumit) sets default views (2026-12-25)
  const token = () => { try { return sessionStorage.getItem('bcl_ai_token') || ''; } catch (e) { return ''; } };

  let VIEWS = null; try { VIEWS = JSON.parse(localStorage.getItem(CK) || 'null'); } catch (e) { }
  let HOOK = null;            // page's own view state
  let DRAFT = null;           // admin's unsaved column sequence {tableKey: order}
  let ARR = false;            // arrange mode on

  const pageKey = () => PAGE + (HOOK && HOOK.key ? ':' + HOOK.key() : '');
  const cur = () => (VIEWS && VIEWS[pageKey()]) || null;
  const colsNow = () => DRAFT || ((cur() || {}).cols) || {};

  /* ───────── loading the saved defaults ───────── */
  let fetched = null;
  function fetchViews() {
    if (fetched) return fetched;
    fetched = fetch(RELAY + '?action=views').then(r => r.json()).then(j => {
      if (j && j.status === 'ok') { VIEWS = j.views || {}; try { localStorage.setItem(CK, JSON.stringify(VIEWS)); } catch (e) { } sweep(); }
      return VIEWS;
    }).catch(() => VIEWS);
    return fetched;
  }
  // resolves at once from this browser's copy; the first time on a device it waits for the relay (max 3 s)
  function ready() {
    const net = fetchViews();
    if (VIEWS) return Promise.resolve(VIEWS);
    return Promise.race([net, new Promise(r => setTimeout(() => r(VIEWS), 3000))]);
  }

  /* ───────── column sequence ───────── */
  const norm = s => String(s || '').replace(/[↕▲▼◀▶⋮]/g, '').replace(/\s+/g, ' ').trim();
  const hText = th => { let s = ''; th.childNodes.forEach(n => { if (!(n.classList && (n.classList.contains('ts-ar') || n.classList.contains('vd-ar')))) s += n.textContent; }); return norm(s); };
  // every cell of a table section with its first column and width (handles colspan / rowspan)
  function grid(rows) {
    const occ = [], out = []; let width = 0;
    rows.forEach((r, ri) => {
      occ[ri] = occ[ri] || []; let c = 0; const cells = [];
      [...r.cells].forEach(td => {
        if (td.matches('.mtap')) return;   // the phone cards' own tap mark (Factory), not a column
        while (occ[ri][c]) c++;
        const cs = td.colSpan || 1, rs = td.rowSpan || 1;
        for (let y = 0; y < rs; y++) { occ[ri + y] = occ[ri + y] || []; for (let x = 0; x < cs; x++) occ[ri + y][c + x] = 1; }
        cells.push({ td, s: c, e: c + cs, r: ri, rs }); c += cs; width = Math.max(width, c);
      });
      out.push(cells);
    });
    return { rows: out, width };
  }
  function tableKey(t) {
    const anc = t.parentElement && t.parentElement.closest('[id]');
    const box = anc || document.body, idx = [...box.querySelectorAll('table')].indexOf(t);
    const sc = HOOK && HOOK.scope ? HOOK.scope() : ((location.hash.match(/[#&]v=([^&]*)/) || [])[1] || '');
    return (sc ? sc + '|' : '') + (anc ? anc.id : 'page') + '|' + idx;
  }
  // header structure: top-level units (a group heading or a single column) and the columns under each
  function units(t) {
    if (!t.tHead || !t.tHead.rows.length || t.tHead.rows.length > 3) return null;
    const g = grid([...t.tHead.rows]), n = t.tHead.rows.length;
    const leaves = []; g.rows.forEach(r => r.forEach(c => { if (c.r + c.rs === n) leaves.push(c); }));
    leaves.sort((a, b) => a.s - b.s);
    const seen = {}, key = (txt, bag) => { const k = txt || '·'; bag[k] = (bag[k] || 0) + 1; return bag[k] > 1 ? k + '#' + bag[k] : k; };
    const top = [...t.tHead.rows].findIndex(r => !r.matches('.ttop'));   // a total row above the headings is not a heading
    const U = g.rows[Math.max(top, 0)].map(c => ({ key: key(hText(c.td), seen), th: c.td, s: c.s, e: c.e, leaves: [] }));
    leaves.forEach(l => { const u = U.find(u => l.s >= u.s && l.e <= u.e); if (u) u.leaves.push(l); });
    U.forEach(u => { const b = {}; u.leaves.forEach(l => { l.key = key(hText(l.td), b); }); });
    return { U, width: g.width };
  }
  // fill the slots of the known items with them in the saved order; others keep their place
  function bySaved(list, saved, k) {
    if (!saved || !saved.length) return list.slice();
    const rank = new Map(saved.map((x, i) => [x, i]));
    const known = list.filter(x => rank.has(k(x))).sort((a, b) => rank.get(k(a)) - rank.get(k(b)));
    let i = 0; return list.map(x => rank.has(k(x)) ? known[i++] : x);
  }
  function permute(t, ord) {
    const H = units(t); if (!H) return false;
    const cols = [];
    bySaved(H.U, ord.u, u => u.key).forEach(u => {
      const ls = u.leaves.length ? bySaved(u.leaves, ord.l && ord.l[u.key], l => l.key) : [];
      if (!ls.length) { for (let c = u.s; c < u.e; c++)cols.push(c); return; }
      ls.forEach(l => { for (let c = l.s; c < l.e; c++)cols.push(c); });
    });
    if (cols.length !== H.width || cols.every((c, i) => c === i)) return false;
    const pos = []; cols.forEach((c, i) => { pos[c] = i; });
    const secs = [t.tHead, ...t.tBodies, t.tFoot].filter(Boolean), plans = [];
    for (const sec of secs) {
      const g = grid([...sec.rows]);
      for (let ri = 0; ri < g.rows.length; ri++) {
        const cells = g.rows[ri];
        if (cells.length < 2) continue;
        if (cells.some(c => c.e > H.width)) return false;
        for (const c of cells) {   // a merged cell must stay in one piece
          c.p = Infinity; let hi = -1; for (let x = c.s; x < c.e; x++) { c.p = Math.min(c.p, pos[x]); hi = Math.max(hi, pos[x]); }
          if (hi - c.p + 1 !== c.e - c.s) return false;
        }
        const want = cells.slice().sort((a, b) => a.p - b.p);
        if (want.some((c, i) => c !== cells[i])) plans.push([sec.rows[ri], want]);
      }
    }
    plans.forEach(([tr, want]) => { want.forEach(c => tr.appendChild(c.td)); const m = tr.querySelector('.mtap'); if (m) tr.appendChild(m); });
    return plans.length > 0;
  }

  let busy = false, pend = false;
  function sweep() {
    pend = false; if (busy) return; busy = true;
    try {
      const all = colsNow();
      document.querySelectorAll('table').forEach(t => {
        if (!t.tHead || t.closest('.vd-pan')) return;
        const k = tableKey(t), o = all[k];
        if (o) permute(t, o);
        if (ARR) arrows(t, k); else t.querySelectorAll('.vd-ar').forEach(x => x.remove());
      });
    } finally { mo.takeRecords(); busy = false; }
  }
  // runs before the page paints (and before table-sort's own pass), so a report never flashes its built-in order
  const mo = new MutationObserver(() => { if (!busy && !pend) { pend = true; queueMicrotask(sweep); } });
  mo.observe(document.documentElement, { childList: true, subtree: true });

  /* ───────── arrange mode (admin) ───────── */
  function currentOrder(t) {
    const H = units(t); if (!H) return null;
    const o = { u: H.U.map(u => u.key), l: {} };
    H.U.forEach(u => { if (u.leaves.length > 1) o.l[u.key] = u.leaves.map(l => l.key); });
    return { H, o };
  }
  function move(t, th, dir) {
    const k = tableKey(t), co = currentOrder(t); if (!co) return;
    const { H, o } = co;
    let list = null, key = null;
    const top = H.U.find(u => u.th === th);
    if (top) { list = o.u; key = top.key; }
    else { const u = H.U.find(u => u.leaves.some(l => l.td === th)); if (!u) return; list = o.l[u.key]; key = u.leaves.find(l => l.td === th).key; }
    if (!list) return;
    const i = list.indexOf(key), j = i + dir; if (i < 0 || j < 0 || j >= list.length) return;
    list.splice(i, 1); list.splice(j, 0, key);
    DRAFT = Object.assign({}, colsNow(), { [k]: o });
    sweep(); paintPanel();
  }
  function arrows(t, k) {
    const H = units(t); if (!H) return;
    const mark = (th, canL, canR) => {
      let a = th.querySelector(':scope > .vd-ar');
      if (!a) { a = document.createElement('span'); a.className = 'vd-ar'; a.innerHTML = '<b data-d="-1" title="Move left">◀</b><b data-d="1" title="Move right">▶</b>'; th.appendChild(a); th.draggable = true; }
      a.children[0].style.visibility = canL ? '' : 'hidden'; a.children[1].style.visibility = canR ? '' : 'hidden';
    };
    if (H.U.length > 1) H.U.forEach((u, i) => mark(u.th, i > 0, i < H.U.length - 1));
    H.U.forEach(u => { if (u.leaves.length > 1 && u.leaves[0].td !== u.th) u.leaves.forEach((l, i) => mark(l.td, i > 0, i < u.leaves.length - 1)); });
  }
  // arrow clicks never reach a heading's own sort / filter
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('.vd-ar b'); if (!b) return;
    e.stopPropagation(); e.preventDefault();
    const th = b.closest('th'), t = th && th.closest('table'); if (t) move(t, th, +b.dataset.d);
  }, true);
  let dragTh = null;
  document.addEventListener('dragstart', e => { if (!ARR) return; const th = e.target.closest && e.target.closest('th'); if (th && th.querySelector(':scope > .vd-ar')) { dragTh = th; e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', ''); } catch (x) { } } }, true);
  document.addEventListener('dragover', e => { if (dragTh && e.target.closest && e.target.closest('th')) e.preventDefault(); }, true);
  document.addEventListener('drop', e => {
    if (!dragTh) return; const to = e.target.closest && e.target.closest('th'), from = dragTh; dragTh = null;
    if (!to || to === from || to.closest('table') !== from.closest('table')) return; e.preventDefault();
    const t = from.closest('table'), H = units(t); if (!H) return;
    const top = H.U.findIndex(u => u.th === from);
    let list, a, b;
    if (top >= 0) { list = H.U.map(u => u.th); a = top; b = list.indexOf(to); }
    else { const u = H.U.find(u => u.leaves.some(l => l.td === from)); if (!u) return; list = u.leaves.map(l => l.td); a = list.indexOf(from); b = list.indexOf(to); }
    if (b < 0) return; const d = b > a ? 1 : -1; for (let i = a; i !== b; i += d) move(t, from, d);
  }, true);

  /* ───────── page view state ───────── */
  function pickSelects() {
    const o = {};
    document.querySelectorAll('select[id]').forEach(s => {
      if (s.closest('table,.vd-pan,[role=dialog],.modal,.overlay,#md') || PERIOD.test(s.id) || !s.offsetParent) return;
      o[s.id] = s.value;
    });
    return o;
  }
  // put saved selects back as soon as each one has the saved option; stops once the person changes a filter
  function applySelects(sel) {
    const left = new Set(Object.keys(sel || {})); if (!left.size) return;
    let stop = false;
    const tryAll = () => {
      if (stop) return;
      left.forEach(id => {
        const s = document.getElementById(id); if (!s) return;
        if ([...s.options].some(o => o.value === sel[id])) { left.delete(id); if (s.value !== sel[id]) { s.value = sel[id]; s.dispatchEvent(new Event('change', { bubbles: true })); } }
      });
      if (!left.size) end();
    };
    const ob = new MutationObserver(tryAll), end = () => { stop = true; ob.disconnect(); };
    document.addEventListener('change', e => { if (e.isTrusted && e.target.tagName === 'SELECT') end(); }, true);
    ob.observe(document.documentElement, { childList: true, subtree: true });
    setTimeout(end, 120000); tryAll();
  }

  /* ───────── admin panel ───────── */
  let pan = null;
  function toast(msg, bad) {
    let t = document.getElementById('vdToast'); if (!t) { t = document.createElement('div'); t.id = 'vdToast'; document.body.appendChild(t); }
    t.textContent = msg; t.className = 'show' + (bad ? ' bad' : ''); clearTimeout(t._h); t._h = setTimeout(() => { t.className = ''; }, 3200);
  }
  async function save(clear) {
    const tk = token();
    if (!tk) { toast('Please sign out and sign in to the portal again, then save.', true); return; }
    let view = null;
    if (!clear) {
      view = { cols: colsNow(), by: (user && user.name) || '', at: new Date().toISOString() };
      if (HOOK && HOOK.get) view.state = HOOK.get(); else view.sel = pickSelects();
      Object.keys(view.cols).forEach(k => { if (!view.cols[k]) delete view.cols[k]; });
    }
    try {
      const r = await fetch(RELAY, { method: 'POST', body: JSON.stringify({ action: 'saveView', token: tk, page: pageKey(), view }) });
      const j = await r.json();
      if (j.status !== 'ok') throw new Error(j.message || 'Could not save');
      VIEWS = j.views || {}; try { localStorage.setItem(CK, JSON.stringify(VIEWS)); } catch (e) { }
      DRAFT = null; if (clear) { ARR = false; toast('Built-in view is back for everybody. Reloading…'); setTimeout(() => location.reload(), 900); }
      else toast('Saved. Everybody now opens this report in this view.');
      sweep(); paintPanel();
    } catch (e) { toast(e.message || 'Could not save', true); }
  }
  function paintPanel() {
    if (!pan) return;
    const v = cur(), d = v && v.at ? new Date(v.at) : null;
    const what = HOOK && HOOK.describe ? HOOK.describe() : 'column sequence and the filters on screen (not the period)';
    pan.querySelector('.vd-body').innerHTML =
      `<div class="vd-h">Default view · ${PAGE.replace(/-/g, ' ')}${HOOK && HOOK.key ? ' · ' + HOOK.key() : ''}</div>
       <label class="vd-row"><input type="checkbox" ${ARR ? 'checked' : ''} data-a="arr"><span>Arrange columns<small>◀ ▶ on each heading, or drag a heading</small></span></label>
       ${DRAFT ? '<div class="vd-note">Column changes not saved yet.</div>' : ''}
       <button class="vd-btn pri" data-a="save">Save as default view</button>
       <div class="vd-note">Saves the ${what} for every user.</div>
       ${v ? `<button class="vd-btn" data-a="clear">Back to built-in view</button>
       <div class="vd-note">Current default saved${v.by ? ' by ' + esc(v.by) : ''}${d ? ' on ' + d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : ''}.</div>` : '<div class="vd-note">No default saved yet: the report opens in its built-in view.</div>'}
       ${DRAFT ? '<button class="vd-btn" data-a="undo">Undo column changes</button>' : ''}`;
  }
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function mountAdmin() {
    if (!ADMIN || document.getElementById('vdBtn')) return;
    const css = document.createElement('style');
    css.textContent =
      '#vdBtn{position:fixed;left:14px;bottom:14px;z-index:9998;border:1px solid rgba(0,0,0,.12);background:#2a1710;color:#fff;font:600 12px/1 Figtree,Segoe UI,Roboto,sans-serif;padding:9px 12px;border-radius:999px;box-shadow:0 4px 14px rgba(0,0,0,.18);cursor:pointer}' +
      '#vdBtn.on{background:#8a4318}' +
      '.vd-pan{position:fixed;left:14px;bottom:56px;z-index:9999;width:290px;background:#fff;color:#2a1710;border:1px solid rgba(0,0,0,.12);border-radius:14px;box-shadow:0 12px 40px rgba(0,0,0,.22);font:13px/1.4 Figtree,Segoe UI,Roboto,sans-serif;padding:14px;display:none}' +
      '.vd-pan.open{display:block}.vd-h{font-weight:700;margin-bottom:10px;text-transform:capitalize}' +
      '.vd-row{display:flex;gap:8px;align-items:flex-start;margin:6px 0 10px;cursor:pointer}.vd-row small{color:#54392c;display:block}' +
      '.vd-btn{display:block;width:100%;margin:8px 0 2px;padding:8px 10px;border-radius:9px;border:1px solid rgba(0,0,0,.15);background:#e9e4de;font:600 12.5px Figtree,Segoe UI,Roboto,sans-serif;cursor:pointer;color:#2a1710}' +
      '.vd-btn.pri{background:#8a4318;color:#fff;border-color:#8a4318}.vd-note{font-size:11.5px;color:#54392c;margin:2px 0 4px}' +
      '.vd-ar{display:inline-flex;gap:2px;margin-left:4px;vertical-align:middle}.vd-ar b{font-size:9px;line-height:1;padding:2px 3px;border-radius:4px;background:#8a4318;color:#fff;cursor:pointer;font-weight:400}' +
      'th[draggable=true]{cursor:grab}' +
      '#vdToast{position:fixed;left:50%;bottom:24px;transform:translateX(-50%) translateY(20px);opacity:0;transition:.25s;z-index:10000;background:#2a1710;color:#fff;padding:10px 16px;border-radius:10px;font:13px Figtree,Segoe UI,Roboto,sans-serif;pointer-events:none}' +
      '#vdToast.show{opacity:1;transform:translateX(-50%)}#vdToast.bad{background:#c0392b}' +
      '@media print{#vdBtn,.vd-pan,.vd-ar{display:none!important}}';
    document.head.appendChild(css);
    const b = document.createElement('button'); b.id = 'vdBtn'; b.type = 'button'; b.textContent = '⚙ View'; b.title = 'Admin: arrange columns and save the default view';
    pan = document.createElement('div'); pan.className = 'vd-pan'; pan.innerHTML = '<div class="vd-body"></div>';
    b.onclick = e => { e.stopPropagation(); pan.classList.toggle('open'); paintPanel(); };
    pan.addEventListener('click', e => {
      e.stopPropagation(); const a = e.target.closest('[data-a]'); if (!a) return;
      const act = a.dataset.a;
      if (act === 'arr') { ARR = a.checked; b.classList.toggle('on', ARR); sweep(); paintPanel(); }
      else if (act === 'save') save(false);
      else if (act === 'clear') { if (confirmClear(a)) save(true); }
      else if (act === 'undo') { DRAFT = null; location.reload(); }
    });
    document.addEventListener('click', () => pan.classList.remove('open'));
    document.body.appendChild(b); document.body.appendChild(pan);
  }
  // two taps instead of a browser dialog
  function confirmClear(btn) { if (btn.dataset.sure) return true; btn.dataset.sure = 1; btn.textContent = 'Tap again to remove the default'; return false; }

  /* ───────── public ───────── */
  window.VIEWDEF = {
    ready,
    // the saved view for this page (or the given key); null when none
    get: k => { const v = VIEWS && VIEWS[PAGE + (k ? ':' + k : (HOOK && HOOK.key ? ':' + HOOK.key() : ''))]; return v || null; },
    register(h) { HOOK = h; paintPanel(); sweep(); },
    refresh: sweep,
    isAdmin: ADMIN,
    isOwner: ADMIN
  };
  const boot = () => {
    mountAdmin(); sweep();
    ready().then(() => { if (!HOOK || !HOOK.get) { const v = cur(); if (v && v.sel) applySelects(v.sel); } sweep(); });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
