/* Ganak: light up columns and rows under a glass magnifier, to point at them while presenting (Sumit, 2026-12-28). Works in every report table by itself.
   Move over a table: a small strip shows above the column and another beside the row. Click the strip to light that column or row, click it again to clear it.
   As many as you like can be lit together; Esc clears them all. They stay when the table redraws (sort, open / close a row, filters).
   Headings, names and figures keep their own click. On a phone, tap a figure to get the strips.
   data-nomark on a table (or anything around it) leaves it out. Colours: the end of report-look.css. */
(function () {
  let S = [], shown = null;      // S: what is lit, {k:'c'|'r', table, key, el} · shown: the column and row the strips stand for
  const lit = [], glass = [];    // cells changed and glass put in, to undo on a redraw
  const clean = s => String(s || '').replace(/[↕▲▼▾▸+−›\s]+/g, ' ').trim();
  const NAME = '.tree,.lbl,.l,.pt,.br';
  const numeric = t => { t = t.trim(); return !!t && (/^[-–—]$/.test(t) || (/\d/.test(t) && !/[a-z]{3}/i.test(t.replace(/\b(lac|lakhs?|crore|days?|week cover)\b/ig, '')))); };

  // every row's cells by true column number (colspan, rowspan)
  function grid(t) {
    const g = [], at = new Map();
    [...t.rows].forEach((r, y) => {
      g[y] = g[y] || []; let x = 0;
      for (const c of r.cells) {
        while (g[y][x]) x++;
        at.set(c, x);
        for (let j = 0; j < c.rowSpan && y + j < t.rows.length; j++) { g[y + j] = g[y + j] || []; for (let i = 0; i < c.colSpan; i++) g[y + j][x + i] = c; }
        x += c.colSpan;
      }
    });
    return { g, at };
  }
  const headOf = (t, G, x) => [...(t.tHead ? t.tHead.rows : [])].filter(r => !r.matches('.ttop,.pk')).map(r => { const c = G.g[r.rowIndex][x]; return c ? clean(c.textContent) : ''; }).join('|');
  const depth = r => { const m = r.className.match(/\bl([0-9])\b/); return m ? +m[1] : r.matches('.ld') ? 2 : r.matches('.lp,.sub,.subrow') ? 1 : 0; };
  const nameOf = r => { const c = r.querySelector(NAME) || r.cells[0]; return c ? clean(c.textContent) : ''; };
  // a row is known by its name and the names it stands under
  function rowKey(r) {
    const k = [nameOf(r)]; let d = depth(r), p = r;
    while (d > 0 && (p = p.previousElementSibling)) if (depth(p) < d) { k.push(nameOf(p)); d = depth(p); }
    return k.join('‹');
  }
  // a table is known by its place on the page and its headings
  function tableKey(t) {
    const w = t.closest('[data-win]'), all = [...(w || document).querySelectorAll('table')].filter(q => w || !q.closest('[data-win]'));
    return (w ? 'w' : 'p') + all.indexOf(t) + '#' + [...(t.tHead ? t.tHead.rows : [])].filter(r => !r.matches('.ttop,.pk')).map(r => clean(r.textContent)).join('|');
  }
  const skip = t => t.closest('[data-nomark]') || !t.tBodies.length || !t.tBodies[0].rows.length || !t.tBodies[0].rows[0].cells[0] || getComputedStyle(t.tBodies[0].rows[0].cells[0]).display !== 'table-cell';   // last: phone view where rows are cards

  /* ---- lighting ---- */
  const setVars = (c, o) => { for (const k in o) c.style.setProperty(k, o[k]); };
  function put(host, cls, x, y, w, h) {
    const i = document.createElement('i'); i.className = 'mk-g ' + cls; i.setAttribute('aria-hidden', 'true');
    Object.assign(i.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px' });
    if (!host.classList.contains('mk-h')) { if (getComputedStyle(host).position === 'sticky') host.classList.add('mk-hs'); host.classList.add('mk-h'); }
    host.appendChild(i); glass.push(i);
  }
  function unlight() {
    glass.splice(0).forEach(i => { if (i.parentNode) { i.parentNode.classList.remove('mk-h', 'mk-hs'); i.remove(); } });
    lit.splice(0).forEach(c => { c.classList.remove('mk-on', 'mk-n'); ['--mf', '--ml', '--mp', '--mq'].forEach(k => c.style.removeProperty(k)); });
    document.querySelectorAll('table.mk').forEach(t => t.classList.remove('mk'));
  }
  function light() {
    unlight();
    const cells = new Set(), jobs = [];
    for (const s of S) {
      const e = s.el; if (!e || !e.isConnected || !e.getClientRects().length) continue;
      const t = s.k === 'c' ? e : e.closest('table'); t.classList.add('mk');
      if (s.k === 'r') { [...e.cells].forEach(c => cells.add(c)); jobs.push(s); }
      else { const G = s.G = grid(t); new Set(G.g.map(r => r[s.x])).forEach(c => { if (c && c.colSpan === 1) cells.add(c); }); jobs.push(s); }
    }
    // figures grow under the glass; the side space shrinks by as much, so nothing moves
    const list = [...cells].map(c => { const q = getComputedStyle(c); return [c, c.tagName === 'TD' && !c.matches(NAME) && numeric(c.textContent), parseFloat(q.fontSize), parseFloat(q.lineHeight), parseFloat(q.paddingLeft), parseFloat(q.paddingRight)]; });
    for (const [c, n, f, l, a, b] of list) {
      c.classList.add('mk-on'); lit.push(c);
      if (n) { c.classList.add('mk-n'); setVars(c, { '--mf': f * 1.15 + 'px', '--ml': (l || f * 1.2) + 'px', '--mp': Math.max(0, a - 8) + 'px', '--mq': Math.max(1, b - 3) + 'px' }); }
    }
    const O = 3;   // the glass stands a little over the edges
    for (const s of jobs) {
      if (s.k === 'r') {
        const r = s.el.getBoundingClientRect(), h = [...s.el.cells].find(c => c.getClientRects().length && getComputedStyle(c).position !== 'sticky') || s.el.cells[0], b = h.getBoundingClientRect();
        // a table a few pixels wider than its frame: end the glass at the frame, so its edge is not cut off
        let w = r.width;
        for (let p = s.el.closest('table').parentElement, i = 0; p && i < 2; p = p.parentElement, i++) if (getComputedStyle(p).overflowX !== 'visible') { const d = p.scrollWidth - p.clientWidth; if (d > 0 && d < 16) w -= d; break; }
        put(h, 'row', r.left - b.left - h.clientLeft, -O - h.clientTop, w, r.height + 2 * O);
      } else {
        const t = s.el, seen = [...new Set(s.G.g.map(r => r[s.x]))].filter(c => c && c.colSpan === 1 && c.getClientRects().length), hd = seen.filter(c => c.closest('thead')), bd = seen.filter(c => !c.closest('thead'));
        for (const [q, cls] of [[hd, bd.length ? 'top' : 'top bot'], [bd, hd.length ? 'bot' : 'top bot']]) if (q.length) {
          const a = q[0].getBoundingClientRect(), z = q[q.length - 1].getBoundingClientRect();
          put(q[0], 'col ' + cls, -O - q[0].clientLeft, -q[0].clientTop, a.width + 2 * O, z.bottom - a.top);
        }
      }
    }
  }
  // after a redraw: find the same columns and rows again
  function again() {
    if (!S.length) return;
    let T = null;
    for (const s of S) {
      if (s.el && s.el.isConnected && s.k === 'r') continue;
      T = T || [...document.querySelectorAll('table')].filter(t => !t.closest('[data-nomark]')).map(t => [t, tableKey(t)]);
      const f = T.find(q => q[1] === s.table), t = f && f[0]; s.el = null; if (!t) continue;
      if (s.k === 'c') {
        const G = grid(t), n = Math.max(0, ...G.g.slice(0, 4).map(r => r.length));
        for (let x = 0; x < n; x++) if (headOf(t, G, x) === s.key) { s.el = t; s.x = x; break; }
      } else for (const b of t.tBodies) for (const r of b.rows) if (!s.el && nameOf(r) === s.key.split('‹')[0] && rowKey(r) === s.key) s.el = r;
    }
    light(); mo.takeRecords(); watch();
  }
  function toggle(k) {
    const { t, x, row } = shown, table = tableKey(t), key = k === 'c' ? headOf(t, grid(t), x) : rowKey(row);
    const i = S.findIndex(s => s.k === k && s.table === table && s.key === key);
    if (i >= 0) S.splice(i, 1); else S.push(k === 'c' ? { k, table, key, el: t, x } : { k, table, key, el: row });
    light(); mo.takeRecords(); watch(); strips();
  }
  function clear() { S = []; unlight(); mo.takeRecords(); if (shown) strips(); }

  /* ---- the two strips ---- */
  const mk = (cls, tip) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'mk-b ' + cls; b.title = tip; b.setAttribute('aria-label', tip); b.hidden = true; return b; };
  const bc = mk('mk-bc', 'Highlight this column (click again to clear)'), br = mk('mk-br', 'Highlight this row (click again to clear)');
  bc.onclick = e => { e.stopPropagation(); if (shown) toggle('c'); };
  br.onclick = e => { e.stopPropagation(); if (shown) toggle('r'); };
  const hide = () => { bc.hidden = br.hidden = true; shown = null; };
  // the part of the table that is on screen
  function view(t) {
    let { left, top, right, bottom } = t.getBoundingClientRect();
    for (let p = t.parentElement; p && p !== document.body; p = p.parentElement) if (getComputedStyle(p).overflow !== 'visible') { const b = p.getBoundingClientRect(); left = Math.max(left, b.left); top = Math.max(top, b.top); right = Math.min(right, b.right); bottom = Math.min(bottom, b.bottom); }
    return { left, top, right, bottom };
  }
  function strips(size) {
    const { t, x, cell, row } = shown, v = view(t), W = shown.size = size || shown.size;
    if (!bc.isConnected) document.body.append(bc, br);
    const c = cell && cell.getBoundingClientRect(), a = c && Math.max(c.left, v.left), z = c && Math.min(c.right, v.right);
    bc.hidden = !c || z - a < 12;
    if (!bc.hidden) Object.assign(bc.style, { left: a + 'px', top: Math.max(0, v.top - W + 1) + 'px', width: z - a + 'px', height: W + 'px' });
    const r = row && row.getBoundingClientRect(); br.hidden = !r || r.bottom > v.bottom + 20 || r.top < v.top;
    if (!br.hidden) Object.assign(br.style, { left: Math.max(0, v.left - W + 1) + 'px', top: r.top + 'px', width: W + 'px', height: r.height + 'px' });
    const on = (k, el) => S.some(s => s.k === k && s.el === el && (k === 'r' || s.x === x));
    bc.classList.toggle('on', on('c', t)); br.classList.toggle('on', !!row && on('r', row));
  }
  function aim(px, py, size) {
    const hit = (x, y) => { const e = document.elementFromPoint(x, y); return e && e.closest('table'); };
    const t = hit(px, py) || hit(px, py + size) || hit(px + size, py);
    if (!t || skip(t)) return hide();
    const G = grid(t), rows = [...t.rows].filter(r => !r.closest('thead')), wide = rows.find(r => r.cells.length > 1 && [...r.cells].every(c => c.colSpan === 1)) || rows.find(r => r.cells.length > 1);
    const cell = wide && [...wide.cells].find(c => { const b = c.getBoundingClientRect(); return c.colSpan === 1 && px >= b.left && px < b.right; });
    const row = rows.find(r => { const b = r.getBoundingClientRect(); return py >= b.top && py < b.bottom; });
    shown = { t, cell, x: cell ? G.at.get(cell) : -1, row }; strips(size);
  }
  let tick = false;
  document.addEventListener('pointermove', e => {
    if (e.pointerType === 'touch' || tick || e.target === bc || e.target === br) return;
    tick = true; requestAnimationFrame(() => { tick = false; aim(e.clientX, e.clientY, 13); });
  }, { passive: true });
  document.addEventListener('pointerup', e => { if (e.pointerType === 'touch' && e.target !== bc && e.target !== br) { if (e.target.closest && e.target.closest('td')) aim(e.clientX, e.clientY, 24); else hide(); } }, { passive: true });
  document.addEventListener('scroll', hide, { passive: true, capture: true });
  document.documentElement.addEventListener('mouseleave', hide);
  // Esc closes an open window first; what is lit behind it stays
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || !S.length) return;
    const w = [...document.querySelectorAll('[data-win]')].find(b => b.getClientRects().length);
    if (!w || S.some(s => s.el && w.contains(s.el))) clear();
  }, true);

  let wait = false;
  const soon = () => { if (S.length && !wait) { wait = true; requestAnimationFrame(() => { wait = false; again(); }); } };
  const mo = new MutationObserver(l => { if (l.some(m => m.target !== document.body || [...m.addedNodes].some(n => n !== bc && n !== br))) soon(); });
  mo.observe(document.documentElement, { childList: true, subtree: true });
  // a table that changes size (window, a column shown or hidden) needs its glass cut again
  const sizes = new Map(), ro = new ResizeObserver(l => { if (l.some(q => { const n = Math.round(q.contentRect.width) + 'x' + Math.round(q.contentRect.height), o = sizes.get(q.target); sizes.set(q.target, n); return o && o !== n; })) soon(); });
  function watch() { ro.disconnect(); sizes.clear(); new Set(S.map(s => s.el && s.el.closest('table'))).forEach(t => t && ro.observe(t)); }
})();
