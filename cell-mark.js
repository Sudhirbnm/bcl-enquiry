/* Ganak: click a figure to light up its row and its column, to point at it while presenting (Sumit, 2026-12-28). Works in every report table by itself.
   Click it again, or press Esc, to clear. One highlight at a time; it stays when the table redraws (sort, open / close a row, filters).
   In a row that opens on a click, the name and its arrow still open it; the figures highlight. Links, buttons and headings keep their own click.
   data-nomark on a table (or anything around it) leaves it out. Colours: the end of report-look.css. */
(function () {
  let S = null, on = [];   // S: which figure is picked, by its texts · on: the cells lit now
  const clean = s => String(s || '').replace(/[↕▲▼▾▸+−›\s]+/g, ' ').trim();
  const NAME = '.tree,.lbl,.l,.pt,.br';
  const numeric = t => { t = t.trim(); return /^[-–—]?$/.test(t) || (/\d/.test(t) && !/[a-z]{3}/i.test(t.replace(/\b(lac|lakhs?|crore|days?)\b/ig, ''))); };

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
  const tableKey = t => (t.id || '') + '#' + (t.closest('[data-win]') ? 'w' : '');

  function unlight() { on.forEach(([c, k]) => c.classList.remove(k)); on = []; }
  function light(td) {
    unlight();
    const t = td.closest('table'), G = grid(t), x = G.at.get(td), add = (c, k) => { c.classList.add(k); on.push([c, k]); };
    add(td.parentNode, 'mk-r');
    new Set(G.g.map(r => r[x])).forEach(c => { if (c && c.colSpan === 1) add(c, 'mk-c'); });
    add(td, 'mk-x');
    return { G, x, t };
  }
  function clear() { unlight(); S = null; }
  function pick(td) {
    if (td.classList.contains('mk-x')) return clear();
    const { G, x, t } = light(td);
    S = { td, table: tableKey(t), head: headOf(t, G, x), row: rowKey(td.parentNode) };
  }
  // after a redraw: the same row and column of the same table, if they are on the page
  function again() {
    if (!S || (S.td.isConnected && S.td.classList.contains('mk-x'))) return;
    for (const t of document.querySelectorAll('table')) {
      if (tableKey(t) !== S.table || t.closest('[data-nomark]')) continue;
      const G = grid(t), n = G.g[0] ? Math.max(...G.g.slice(0, 4).map(r => r.length)) : 0;
      let x = 0; while (x < n && headOf(t, G, x) !== S.head) x++;
      if (x === n) continue;
      for (const b of t.tBodies) for (const r of b.rows) if (nameOf(r) === S.row.split('‹')[0] && rowKey(r) === S.row) {
        const c = G.g[r.rowIndex][x]; if (c && c.tagName === 'TD') { S.td = c; light(c); return; }
      }
    }
    unlight();
  }

  document.addEventListener('click', e => {
    if (e.button || !e.target.closest) return;
    const td = e.target.closest('td'), r = td && td.parentNode;
    if (!td || !td.closest('tbody') || td.closest('[data-nomark]') || td.colSpan > 1) return;
    if (getComputedStyle(td).display !== 'table-cell') return;              // phone view where rows are cards
    if (e.target.closest('a,button,input,select,textarea,label,[contenteditable]')) return;
    const own = e.target.closest('[onclick]');
    if (own && own !== r && r.contains(own)) return;                       // the cell has a click of its own
    const sel = getSelection(); if (sel && !sel.isCollapsed) return;        // copying text
    if (r.onclick) {
      if (td.matches(NAME) || td.querySelector('img') || (td.cellIndex === 0 && !td.matches('.pos')) || !numeric(td.textContent)) return;
      const f = r.onclick; r.onclick = null; setTimeout(() => { r.onclick = f; });   // the click still closes open lists, but does not open the row
    }
    pick(td);
  }, true);
  // Esc closes an open window first; the highlight behind it stays
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || !S) return;
    const w = [...document.querySelectorAll('[data-win]')].find(b => b.getClientRects().length);
    if (!w || w.contains(S.td)) clear();
  }, true);

  let wait = false;
  new MutationObserver(() => { if (S && !wait) { wait = true; requestAnimationFrame(() => { wait = false; again(); }); } }).observe(document.documentElement, { childList: true, subtree: true });
})();
