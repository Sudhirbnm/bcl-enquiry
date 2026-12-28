/* Ganak: Mac-style window buttons for every pop-up window (Sumit, 2026-12-25).
   Red = close, green = full screen / back to normal size. Double-click on the title bar does the same as green;
   Esc leaves full screen first, a second Esc closes the window.
   A new pop-up: give its box the attribute data-win, put data-winbar on its title row, and WIN.bar('closeFn()') before the title.
   The size sits on the box as class "win-full", so a redraw of the contents keeps it; call WIN.reset(box) when the window closes. */
(function () {
  const css = `
.win-btns{display:inline-flex;gap:8px;margin-right:12px;vertical-align:1px;flex:0 0 auto}
.win-btns button{position:relative;width:14px;height:14px;padding:0;margin:0;border:none;border-radius:50%;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;box-shadow:inset 0 0 0 1px rgba(0,0,0,.22)}
.win-btns button::before{content:'';position:absolute;inset:-7px -4px}
.win-btns .wb-x{background:#ff5f57}.win-btns .wb-f{background:#28c840}
.win-btns svg{width:8px;height:8px;opacity:0;pointer-events:none}
.win-btns:hover svg,.win-btns button:focus-visible svg{opacity:.75}
.win-btns button:focus-visible{outline:2px solid #0071e3;outline-offset:2px}
.win-btns .s-in{display:none}.win-full .win-btns .s-in{display:block}.win-full .win-btns .s-out{display:none}
@media(hover:none){.win-btns{gap:14px}.win-btns button{width:18px;height:18px}.win-btns svg{width:10px;height:10px;opacity:.75}}
[data-winbar]{user-select:none}[data-winbar] :is(input,.card-s){user-select:text}
[data-win].win-full{position:fixed!important;inset:0!important;width:100%!important;max-width:none!important;height:100%!important;max-height:none!important;border-radius:0!important;margin:0!important;box-sizing:border-box}
body:has(.win-full){overflow:hidden}
body:has(.win-full) :is(.bai-fab,#vdBtn,.vd-pan){display:none!important}
@media print{.win-btns{display:none}}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  const svg = (c, d) => `<svg class="${c}" viewBox="0 0 10 10" aria-hidden="true"><path d="${d}" fill="none" stroke="#000" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const label = b => { const f = b.closest('.win-full'), t = f ? 'Back to normal size (Esc)' : 'Full screen'; b.title = t; b.setAttribute('aria-label', t); };
  const labels = box => box.querySelectorAll('.wb-f').forEach(label);
  function toggle(box) { box.classList.toggle('win-full'); labels(box); }
  function reset(box) { if (box) { box.classList.remove('win-full'); labels(box); } }
  function bar(close) {
    return `<span class="win-btns"><button type="button" class="wb-x" title="Close" aria-label="Close" onclick="${close}">${svg('', 'M2 2L8 8M8 2L2 8')}</button><button type="button" class="wb-f" title="Full screen" aria-label="Full screen">${svg('s-out', 'M5.5 1.5H8.5V4.5M4.5 8.5H1.5V5.5M8.5 1.5L1.5 8.5')}${svg('s-in', 'M8.5 4.5H5.5V1.5M1.5 5.5H4.5V8.5')}</button></span>`;
  }
  document.addEventListener('mouseover', e => { const b = e.target.closest && e.target.closest('.wb-f'); if (b) label(b); });
  document.addEventListener('click', e => { const b = e.target.closest('.wb-f'); if (b) toggle(b.closest('[data-win]')); });
  document.addEventListener('dblclick', e => {
    const h = e.target.closest('[data-winbar]'); if (!h || e.target.closest('button,input,select,label,a') || !h.querySelector('.wb-f')) return;
    const box = h.closest('[data-win]'); if (box) toggle(box);
  });
  // a search box marked data-esc that holds text takes Esc first, to clear itself
  // first on the page to hear Esc, so the window's own "Esc closes" does not run while it is full screen
  window.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || (e.target.matches && e.target.matches('[data-esc]') && e.target.value)) return; const box = document.querySelector('.win-full'); if (!box) return;
    e.stopImmediatePropagation(); e.preventDefault(); reset(box);
  }, true);
  window.WIN = { bar, reset };
})();
