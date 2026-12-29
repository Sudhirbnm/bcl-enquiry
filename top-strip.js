/* Ganak: the top strip in full screen (Sumit, 2026-12-29).
   The dark bar with the window buttons belongs to Chrome; a page cannot hide it. F11 (full screen) does, and it stays
   on from page to page. While it is on, moving the mouse to the very top of the screen brings down this strip.
   Only F11 leaves that full screen, a page cannot, so the strip says so. Chrome shows its own round x in the middle of
   the top edge: keep the middle of the strip empty. Every page includes this file next to win-buttons.js. */
(function () {
  if (window.top !== window) return;                       // not in the unseen data-refresh frame
  const full = matchMedia('(display-mode: fullscreen)'), mouse = matchMedia('(hover: hover) and (pointer: fine)');
  const H = 44;
  const css = `
#topStrip{position:fixed;top:0;left:0;right:0;height:${H}px;z-index:2147483000;display:flex;align-items:center;gap:4px;padding:0 14px;box-sizing:border-box;
  background:#2a1710;color:#fff;border-bottom:2px solid #a4531f;box-shadow:0 8px 24px rgba(42,23,16,.35);font:500 14px/1 'Figtree','Segoe UI',Arial,sans-serif;
  transform:translateY(-110%);visibility:hidden;transition:transform .18s ease,visibility 0s .18s}
#topStrip.on{transform:none;visibility:visible;transition:transform .18s ease}
#topStrip img{width:24px;height:24px;border-radius:4px;margin-right:8px}
#topStrip button{height:32px;padding:0 12px;border:0;border-radius:4px;background:transparent;color:#fff;font:inherit;cursor:pointer}
#topStrip button:hover{background:#8a4318}
#topStrip button:focus-visible{outline:2px solid #fff;outline-offset:-2px}
#topStrip span{margin-left:auto;color:#e9e4de}
@media(prefers-reduced-motion:reduce){#topStrip,#topStrip.on{transition:none}}
@media print{#topStrip{display:none}}`;
  let bar = null, timer = 0;
  function build() {
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    bar = document.createElement('div'); bar.id = 'topStrip';
    bar.innerHTML = '<img src="img/ganak-icon-192.png" alt=""><button type="button" data-go="back">‹ Back</button><button type="button" data-go="reload">Reload</button><button type="button" data-go="home">Home</button><span>Press F11 for the window buttons</span>';
    bar.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      e.stopPropagation(); hide();
      if (b.dataset.go === 'back') history.back();
      else if (b.dataset.go === 'reload') location.reload();
      else location.href = 'index.html';
    });
    document.body.appendChild(bar);
  }
  const isOn = () => !!bar && bar.classList.contains('on');
  function show() { timer = 0; if (!full.matches) return; if (!bar) build(); void bar.offsetWidth; bar.classList.add('on'); }
  function hide() { clearTimeout(timer); timer = 0; if (bar) bar.classList.remove('on'); }
  document.addEventListener('mousemove', e => {
    if (!full.matches || !mouse.matches) return;
    if (isOn()) { if (e.clientY > H + 12) hide(); return; }
    // a short rest at the edge, so a quick pass over the top does not drop the strip on a button about to be clicked
    if (e.clientY <= 2) { if (!timer && !e.buttons) timer = setTimeout(show, 120); }
    else if (timer) { clearTimeout(timer); timer = 0; }
  }, true);
  full.addEventListener('change', () => { if (!full.matches) hide(); });
})();
