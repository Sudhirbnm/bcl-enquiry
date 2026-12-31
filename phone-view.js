/* Ganak on the phone: one layout for every report (Sumit, 2026-12-30, "Party list, tap to open").
   Works on screens up to 760px; the computer layout is never touched. Every report page includes this file last.
   What it does, by reading the page and pressing the page's own buttons (no report logic lives here):
     · header in one line: back, brand logo or report name, refresh; tabs under it with "All n"
     · filters: one Filters button opens the page's own filter bar as a sheet; the main picks stand beside it
     · KPI cards share one card
     · tables: a list with the name and three figures, a tap opens the other figures; "Full table" shows the table itself
     · bottom bar: Home, Brands, Ask AI, Excel, More (every other button of the page)
   The table stays in the page, hidden behind its list, so sorting, saved views, Excel and highlighting go on working on it.
   Help it from a page: data-ph="1" on a heading = show this figure in the list · data-ph="2" = show these words under the name first · data-phone="off" on a table = leave it alone. */
(function () {
  if (window.top !== window) return;                       // not in the unseen data-refresh frame
  const MQ = matchMedia('(max-width:760px)'), D = document, KEY = 'bcl_phone_table', STEP = 100;
  let on = false, full = false, mo = null, pend = false, W = [];
  try { full = localStorage.getItem(KEY) === 'full'; } catch (e) { }
  const OPEN = new Set(), MORE = new Map();
  const $ = (s, r) => (r || D).querySelector(s), $$ = (s, r) => [...(r || D).querySelectorAll(s)];
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const clean = s => String(s || '').replace(/[↕▲▼◀▶]/g, '').replace(/\s+/g, ' ').trim();
  const noEmoji = s => clean(s).replace(/[\u{1F000}-\u{1FAFF}\u2600-\u27BF\u2B00-\u2BFF\u21BB\uFE0F⬇⤴✕]/gu, '').trim();
  const svg = (p, z, w) => `<svg width="${z || 22}" height="${z || 22}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w || 1.8}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
  const IC = { back: svg('<path d="m15 5-7 7 7 7"/>', 24, 2), dn: svg('<path d="m6 9 6 6 6-6"/>', 14, 2.4), rt: svg('<path d="m9 5 7 7-7 7"/>', 14, 2.2), fil: svg('<path d="M4 6h16M7 12h10M10 18h4"/>', 17, 2.2), ref: svg('<path d="M21 12a9 9 0 1 1-2.6-6.4L21 8"/><path d="M21 3v5h-5"/>', 21),
    home: svg('<path d="M3 11 12 3.5 21 11v9.5h-6v-6H9v6H3z"/>'), brand: svg('<path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"/>'), ai: svg('<path d="M11 3.5 13 10l6.5 2-6.5 2-2 6.5L9 14l-6.5-2L9 10z"/><path d="M19 3v4m-2-2h4"/>'),
    xl: svg('<path d="M12 4v11m-4-4 4 4 4-4M4 19h16"/>'), more: svg('<path d="M5 12h.01M12 12h.01M19 12h.01"/>', 22, 3.2), list: svg('<path d="M4 6h16M4 12h16M4 18h16"/>', 17, 2), x: svg('<path d="m6 6 12 12M18 6 6 18"/>') };

  const BAR = '.topbar,.hdr', FBAR = '.filter-bar,.fbar,.filters';
  const css = `
.ph-ui{display:none}
@media(max-width:760px){
body.ph{padding-bottom:calc(64px + env(safe-area-inset-bottom))}
body.ph :is(.topbar,.hdr,.tabs,.nav,.brandbar,.viewbar){display:none!important}
body.ph :is(.bai-fab,#vdBtn){visibility:hidden!important;pointer-events:none!important}
body.ph .vd-pan{bottom:calc(76px + env(safe-area-inset-bottom))}
body.ph .toast:not(.show,.on){visibility:hidden}body.ph .toast{bottom:calc(78px + env(safe-area-inset-bottom))}
body.ph .main{width:auto;padding:0 10px 16px}
.ph-ui{display:block;font-family:var(--font);color:var(--text)}.ph-ui button{font:inherit;color:inherit;background:none;border:0;padding:0;margin:0;cursor:pointer;-webkit-tap-highlight-color:transparent}
#phTop{position:sticky;top:0;z-index:110;background:var(--bg);padding-top:env(safe-area-inset-top)}
#phTop .r1{display:flex;align-items:center;height:54px;padding:0 4px}
#phTop .r1>button{flex:none;width:44px;height:44px;display:grid;place-items:center;color:var(--accent)}
#phTop .r1>button.busy svg{animation:phsp 1s linear infinite}@keyframes phsp{to{transform:rotate(360deg)}}
#phTop .r1>.ti{flex:1;height:54px;padding-top:4px;flex-wrap:wrap;align-content:center;row-gap:1px;width:auto!important;min-width:0;display:flex!important;align-items:center;justify-content:center;gap:8px;color:var(--text)!important}
#phTop .ti img{display:block;max-width:min(236px,56vw);max-height:32px;width:auto;height:auto}
#phTop .ti img.rb-logo{height:min(var(--h),30px)}
#phTop .ti b{font:400 21px/1.15 var(--title);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#phTop .ti svg{flex:none;color:var(--accent)}
#phTop .r2{display:flex;border-bottom:1px solid var(--bd2);height:42px}#phTop .r2:empty{display:none}
#phTop .r2 div{flex:1;min-width:0;display:flex;overflow-x:auto;scrollbar-width:none;padding-left:6px}#phTop .r2 div::-webkit-scrollbar{display:none}
#phTop .r2 div button{flex:none;padding:0 10px;font-size:15px;font-weight:500;color:var(--t2);white-space:nowrap}
#phTop .r2 div button.on{font-weight:700;color:var(--text);box-shadow:inset 0 -4px var(--mark)}
#phTop .r2>button{flex:none;display:flex;align-items:center;gap:6px;padding:0 14px 0 12px;border-left:1px solid var(--bd);font-size:14px;font-weight:600;color:var(--accent)}
#phChips{display:flex;gap:6px;padding:9px 12px;overflow-x:auto;scrollbar-width:none}#phChips::-webkit-scrollbar{display:none}#phChips:empty{display:none}
#phChips button{flex:none;height:36px;display:flex;align-items:center;gap:5px;padding:0 9px;background:#fff;border:1px solid var(--bd2);border-radius:4px;font-size:13.5px;font-weight:500;white-space:nowrap;max-width:210px}
#phChips button span{overflow:hidden;text-overflow:ellipsis}#phChips button svg{flex:none;color:var(--accent)}
#phChips .f{background:var(--accent);border-color:var(--accent);color:#fff;font-weight:600}#phChips .f svg{color:#fff}
#phTop .ti small{flex:0 0 100%;text-align:center;font-size:11.5px;line-height:1.2;color:var(--t2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#phNav{position:fixed;left:0;right:0;bottom:0;z-index:105;background:#fff;border-top:1px solid var(--bd2);display:flex;padding:6px 6px env(safe-area-inset-bottom)}
#phNav button{flex:1;display:flex;flex-direction:column;align-items:center;gap:1px;font-size:12px;font-weight:500;color:var(--t2);height:54px}#phNav button[hidden]{display:none}
#phDim{position:fixed;inset:0;z-index:300;background:rgba(42,23,16,.55)}#phDim[hidden],#phSheet[hidden],#phFh[hidden],#phFf[hidden]{display:none}
#phSheet{position:fixed;left:0;right:0;bottom:0;z-index:310;background:#fff;border-radius:12px 12px 0 0;padding:6px 18px calc(16px + env(safe-area-inset-bottom));max-height:86vh;overflow-y:auto}
.ph-sh{display:flex;justify-content:space-between;align-items:center;height:52px}.ph-sh h2{font:400 24px var(--title)}.ph-sh button{width:44px;height:44px;margin-right:-10px;display:grid;place-items:center}
#phSheet .it{display:flex;width:100%;align-items:center;justify-content:space-between;gap:10px;min-height:50px;padding:6px 0;border-top:1px solid #ddd3c8;font-size:16px;text-align:left}#phSheet .it.on{font-weight:700;color:var(--accent)}#phSheet .it svg{color:var(--accent);flex:none}
#phSheet .br{display:grid;grid-template-columns:1fr 1fr;gap:8px}#phSheet .br button{min-height:54px;padding:6px 10px;border:1px solid var(--bd);border-radius:4px;display:flex;align-items:center;justify-content:center;font-weight:600;font-size:14px}#phSheet .br button.on{border:2px solid var(--accent)}
#phSheet .br img{height:calc(var(--h)*.8);width:auto;max-width:100%;object-fit:contain}
/* the page's own filter bar as a sheet */
body.ph :is(.filter-bar,.fbar,.filters){position:fixed!important;left:0;right:0;top:calc(9vh + 58px)!important;bottom:calc(76px + env(safe-area-inset-bottom));z-index:320!important;width:auto!important;max-width:none!important;margin:0!important;background:#fff!important;padding:0 18px 20px!important;flex-direction:column;flex-wrap:nowrap!important;align-items:stretch!important;justify-content:flex-start!important;gap:0!important;overflow-y:auto;border:0!important;visibility:hidden;pointer-events:none;box-shadow:none!important}
body.ph.ph-f :is(.filter-bar,.fbar,.filters){visibility:visible;pointer-events:auto}
#phFh{position:fixed;left:0;right:0;top:9vh;z-index:321;background:#fff;border-radius:12px 12px 0 0;padding:6px 18px 0;height:58px}
#phFf{position:fixed;left:0;right:0;bottom:0;z-index:321;background:#fff;display:flex;gap:10px;padding:12px 18px calc(16px + env(safe-area-inset-bottom));border-top:1px solid #ddd3c8}
#phFf button{flex:1;height:48px;font-size:16px;font-weight:600;border:1px solid var(--bd2);border-radius:4px}#phFf .p{flex:2;background:var(--accent);border-color:var(--accent);color:#fff}
body.ph-f,body.ph-s{overflow:hidden}
body.ph .filter-bar .fl{flex:none!important;flex-direction:row;flex-wrap:wrap;align-items:center;gap:0 12px;padding:6px 0;border-bottom:1px solid #ddd3c8}
body.ph .filter-bar .fl label:not(.ms-it){flex:0 0 38%;font-size:15px!important;color:var(--text)}
body.ph .filter-bar .fl>:is(.ms,select,.seg){flex:1;min-width:0;max-width:none}
body.ph .filter-bar .fl:has(.ms.open)>.ms{flex:1 0 100%}
body.ph :is(.ms-btn,.msel-btn,.filter-bar select,.fbar select,.filters select){width:100%!important;max-width:none!important;min-width:0!important;min-height:40px;font-size:15px!important}
body.ph .filter-bar .fl :is(.ms-pan,.ms-pan.wide){position:static!important;width:100%!important;max-width:none;box-shadow:none;padding:6px 0;margin:0}
body.ph .filter-bar .fl .ms-list{max-height:none;display:block}body.ph .fl .ms-it{padding:10px 4px;font-size:15px}body.ph .ms-it input{width:20px;height:20px}body.ph .ms-q{font-size:16px;padding:9px}
body.ph .filter-bar .fl-actions{display:none!important}body.ph .filter-bar .btn-share{position:absolute!important;visibility:hidden!important}
body.ph .ms-pop{position:static!important;width:100%!important;max-width:none!important;box-shadow:none!important;border:0;padding:8px 0}body.ph .ms-pop .ms-list{max-height:none}
body.ph :is(.filter-bar>:is(.ms,.msel,select),.fbar>:is(.msel,select),.filters>select){flex:none!important;margin:6px 0 0}
body.ph :is(.fbar,.filters)>:is(.fl,.flbl){display:block;margin-top:12px;font:500 13px var(--font);letter-spacing:0;text-transform:none;color:var(--t2)}
body.ph :is(.filter-label,.fsep,.fclr,.btn-clear,.clr-btn,.info-icon){display:none!important}
body.ph :is(.msel,.filter-bar>.ms){position:relative;width:100%}
/* KPI cards in one card */
body.ph .ph-k{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:8px 10px;background:#fff;border:1px solid var(--bd2);border-radius:4px;padding:10px 13px;margin:0 0 10px}
body.ph .ph-k .kpi{grid-column:span 2;background:none;border:0!important;box-shadow:none!important;padding:0;min-width:0;overflow:visible}body.ph .ph-k .kpi::before{display:none}
body.ph .ph-k .kpi :is(.k,.s,.kpi-label,.kpi-lbl,.kpi-sub){font-size:12.5px;line-height:1.3;color:var(--t2);margin:0;letter-spacing:0;text-transform:none}
body.ph .ph-k .kpi :is(.v,.kpi-value,.kpi-val){font-size:16.5px;line-height:1.3;margin:0}
body.ph .ph-k .kpi.b1,body.ph .ph-k .kpi.b2{grid-column:span 3;order:-1;border-bottom:1px solid #ddd3c8!important;padding-bottom:8px;margin-right:-10px}body.ph .ph-k .kpi.b2{text-align:right;margin:0 0 0 -10px;padding-left:10px}
body.ph .ph-k .kpi:is(.b1,.b2) :is(.v,.kpi-value,.kpi-val){font-size:26px;line-height:1.2;white-space:nowrap}
body.ph .ph-k.four .kpi{grid-column:span 3}body.ph .ph-k.four .kpi :is(.v,.kpi-value,.kpi-val){font-size:19px}body.ph .ph-k.four .kpi .v.zv{font-size:16px}
body.ph .ph-k.six .kpi:not(.b1,.b2) .s:not(.keep){display:none}
/* tables */
body.ph .card{padding:0 12px 12px;margin-bottom:10px;border-radius:4px}body.ph .card-h{min-height:44px;margin-bottom:6px;padding-top:7px}body.ph .bgrid{margin-top:10px}body.ph .card-h:has(>.ph-seg){align-items:flex-start}body.ph .card-h:has(>.ph-seg)>*{order:3}body.ph .card-h:has(>.ph-seg)>.ph-seg{order:2}body.ph .card-h:has(>.ph-seg)>:first-child{order:1;flex:0 0 calc(100% - 150px);min-width:0}
.ph-seg{display:inline-flex!important;flex:none;margin-left:auto;border:1px solid var(--bd2);border-radius:4px;overflow:hidden}.ph-seg button{padding:7px 10px;font-size:13px;font-weight:500}.ph-seg button.on{background:var(--accent);color:#fff;font-weight:600}
.ph-bar{display:flex!important;justify-content:flex-end;padding:0 0 8px}
body.ph :is(.ph-hide,.ph-xl){display:none!important}
body.ph .ph-w{overflow:visible!important;max-height:none!important}body.ph .ph-w.md-b{overflow-y:auto!important}
body.ph .card>.ph-w,body.ph .card>.ph-w~.note{margin-inline:0}body.ph .card>.ph-w{margin-inline:-12px}
.ph-l{font:500 15px/1.25 var(--num)!important;font-variant-numeric:tabular-nums;background:#fff}
.ph-l .lh,.ph-l .lr{display:flex;align-items:center;padding-left:12px}
.ph-l .lh{background:var(--head);color:#fff;min-height:34px;padding-top:4px;padding-bottom:4px;font-size:12.5px;font-weight:600;border-bottom:3px solid #c98a4f;position:sticky;top:var(--phh,90px);z-index:20}
body.ph .md-b .ph-l .lh,body.ph .modal .ph-l .lh{top:0}
.ph-l .c{flex:none;text-align:right;overflow-wrap:anywhere;line-height:1.2}.ph-l .n{flex:1;min-width:0;padding-right:6px}.ph-l .e{flex:none;width:32px;display:grid;place-items:center;color:var(--accent)}
.ph-l .lh .c{cursor:pointer}.ph-l.sm .lr{font-size:13px}.ph-l.sm .lh{font-size:12px}.ph-l.sm .n b{font-size:14px}
.ph-l .lr{min-height:47px;padding-top:5px;padding-bottom:5px;border-bottom:1px solid #ddd3c8}.ph-l .lr.t{cursor:pointer}
.ph-l .n b{display:block;font-weight:600;overflow-wrap:break-word}.ph-l .n small,.ph-l .c small{display:block;font:400 12.5px/1.3 var(--font);color:var(--t2)}.ph-l .c small{font-family:var(--num)}
.ph-l .d1{padding-left:20px;box-shadow:inset 5px 0 0 var(--mark)}.ph-l .d2{padding-left:30px;box-shadow:inset 5px 0 0 #cf9a6e}.ph-l .d3{padding-left:40px;box-shadow:inset 5px 0 0 #cf9a6e}.ph-l .d1 .n b,.ph-l .d2 .n b,.ph-l .d3 .n b{font-weight:500}
.ph-l .lr.o{background:#f1ece6;border-bottom-color:transparent}.ph-l .lr.o .e svg{transform:rotate(180deg)}
.ph-l .sub{background:var(--sum)}
.ph-l .tt{background:var(--total);color:#fff;border:0;position:sticky;bottom:calc(61px + env(safe-area-inset-bottom));z-index:15;--text:#fff;--t2:#fff;--t3:#fff;--dim:#fff;--muted:#fff;--accent:#fff;--green:#b9f5c8;--red:#ffc9c4;--amber:#ffd9a0}.ph-l .tt.o{background:var(--total)}
body.ph .md-b .ph-l .tt,body.ph .modal .ph-l .tt{bottom:0}
.ph-l .dt{background:#f1ece6;box-shadow:inset 5px 0 0 var(--mark);padding:2px 12px 12px 16px;border-bottom:1px solid var(--bd2)}
.ph-l .dg{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:9px 10px}.ph-l .dg small{display:block;font:400 12.5px/1.3 var(--font);color:var(--t2)}.ph-l .dg div{font-weight:600;font-size:15.5px;overflow-wrap:anywhere}.ph-l .dg .lo div{font-size:12.5px;line-height:1.55}.ph-l .dg .w{grid-column:1/-1;font-weight:500}
.ph-l .gh{font:600 13px var(--font);margin:12px 0 5px;padding-top:8px;border-top:1px solid var(--bd)}.ph-l .gh:first-child{margin-top:4px;border:0;padding-top:0}
.ph-l .ob{display:flex;align-items:center;gap:6px;min-height:44px;margin-bottom:-10px;font:600 15px var(--font);color:var(--accent)}
.ph-l .gt{padding:0 0 0 5px}.ph-l .gt .ob,.ph-l .gt .dg{margin:8px 12px 4px}.ph-l .gs{overflow-x:auto}
.ph-l .gs table{width:100%;border-collapse:collapse;table-layout:fixed;font:500 13px/1.25 var(--num);font-variant-numeric:tabular-nums}.ph-l .gs table.g6{min-width:430px}.ph-l .gs table.g7{min-width:490px}
.ph-l .gs :is(td,th){text-align:right;vertical-align:top;padding:7px 3px;border:0;border-bottom:1px solid #ddd3c8;white-space:nowrap;background:none;text-transform:none;letter-spacing:0}.ph-l .gs td:not(.up,.down,.neg,.od,.badv,.c-red,.c-amber,.c-green){color:var(--text)}.ph-l .gs .yh :is(td,th){font:600 12.5px var(--num);color:var(--t2);border-bottom-color:var(--bd2)}
.ph-l .gs tr>:first-child{width:76px;text-align:left;white-space:normal;padding-left:7px;font:600 13px/1.25 var(--font);color:var(--text);position:sticky;left:0;background:#f1ece6}.ph-l .gs tbody tr:last-child>*{border-bottom:0}
.ph-l .gs tr>.z{font-weight:700;background:#fff;border-left:2px solid var(--mark);padding-right:6px}.ph-l .gs .yh>.z{color:var(--text);font-weight:700}.ph-l .gs .chg{font-size:11.5px}.ph-l .gs .gr td{font-size:12px}.ph-l .gs .fl :is(td,th){padding-right:12px}.ph-l .gs .fl tr>:first-child{width:64px;font-family:var(--num)}.ph-l .gs .fl .yh>*{white-space:normal;vertical-align:bottom;font-size:12px}
.ph-l .fw{padding:10px 12px;border-bottom:1px solid #ddd3c8;font:500 14px var(--font)}.ph-l .mr{display:block;width:100%;min-height:46px;font:600 15px var(--font);color:var(--accent);border-bottom:1px solid #ddd3c8}
.ph-l :is(.up,.c-green){color:var(--green)}.ph-l :is(.down,.neg,.od,.badv,.c-red,.v.red){color:var(--red)}.ph-l .c-amber{color:var(--amber)}.ph-l .sg,.ph-l .chg{font-size:12.5px}.ph-l .chg{display:block;font-weight:500;white-space:nowrap}.ph-l .sg.st{display:inline-block;width:0;overflow:visible}.ph-l :is(.c,.dg) .poslink{color:inherit}
.ph-cap{padding:0 12px 6px;font:500 13px var(--font);color:var(--t2)}
@media(max-width:400px){.ph-l .gs table{font-size:12px}.ph-l .gs :is(td,th){padding-left:2px;padding-right:3px}.ph-l .gs tr>:first-child{width:62px;font-size:12px}.ph-l .gs tr>.z{padding-right:5px}.ph-l .gs .chg{font-size:11px}}
/* the table itself: only the name column stays in place */
body.ph .rep :is(th,td).pos{position:static;width:48px;min-width:48px;max-width:48px;padding-left:6px;padding-right:6px}
body.ph .rep :is(th,td).tree{left:0;min-width:118px;max-width:150px;white-space:normal}
/* windows fill the phone */
body.ph .md{padding:0}body.ph .md-box.card{padding-top:calc(12px + env(safe-area-inset-top))}body.ph .md-box{width:100%!important;height:100%;max-height:none;border-radius:0!important;padding-bottom:0}
}
@media print{.ph-ui{display:none!important}}`;

  /* ───────── small helpers ───────── */
  // shown by the page itself, not counting the bars this file hides
  function pageShows(e) {
    for (let p = e; p && p !== D.body; p = p.parentElement) {
      if (p.matches('.fl-actions')) return p.style.display !== 'none' && p.parentNode.style.display !== 'none';
      if (p.matches('.topbar,.hdr,.tabs,.nav,.brandbar,.viewbar')) return p.style.display !== 'none' || !!p.closest('.rb-left,.rb-right');
      if (p.hidden || getComputedStyle(p).display === 'none') return false;
    }
    return true;
  }
  const seen = e => !!(e && e.getClientRects().length);
  const setHtml = (e, h) => { if (e && e._h !== h) { e._h = h; e.innerHTML = h; return true; } return false; };
  const mk = (tag, id, html) => { const e = D.createElement(tag); e.id = id; e.className = 'ph-ui'; if (html) e.innerHTML = html; return e; };
  let ui = null;

  /* ───────── header, tabs, bottom bar ───────── */
  const inBrand = () => D.body.classList.contains('inbrand');
  const portal = () => { const a = $('a[href="index.html"]'); a ? a.click() : location.href = 'index.html'; };
  const refreshBtn = () => $$(BAR + ',.brandbar').flatMap(b => $$('button', b)).find(b => /refresh/i.test(b.textContent));
  function tabs() {
    const vb = $('#viewBar'); if (vb && vb.style.display !== 'none' && inBrand()) return $$('#viewSeg button');
    const t = $$('#pageSeg button,.tabs>.tab,#tabs .tab,.navbtn,.page-tabs button'); return t.filter(b => pageShows(b) && b.style.display !== 'none');
  }
  const isOn = b => b.classList.contains('active') || b.classList.contains('on');
  const isXl = b => b.matches('.btn-share') || /excel|⬇|download/i.test(b.textContent) && !/upload|load excel|template/i.test(b.textContent);
  function excels() {
    const bar = $$('.fl-actions button,.filter-bar .btn-share,.topbar button,.hdr button').filter(b => isXl(b) && pageShows(b));
    const inV = $$('#view button,#content button,.main button').filter(b => isXl(b) && !b.closest('.ph-ui') && (seen(b) || b.classList.contains('ph-xl')) && !b.closest('.md,.modal,.bai-inline'));
    inV.forEach(b => { if (b.closest('.card-h,.card')) b.classList.add('ph-xl'); });
    return bar.concat(inV);
  }
  function extras() {
    const skip = new Set([refreshBtn(), ...tabs(), ...excels()]);
    const L = $$('.topbar :is(button,.badge.warn,.pill-warn),.hdr button,.rb-right :is(button,.badge.warn),#segBox button,.fl-actions button').filter(b => !skip.has(b) && !b.closest('.modeSeg,.rb-title,.page-tabs') && clean(b.textContent) && pageShows(b) && b.style.display !== 'none' && !b.hidden);
    const v = $('#vdBtn'); if (v) L.push(v);
    return [...new Set(L)].filter(b => !(b.closest('#pageSeg') && isOn(b)));
  }
  function head() {
    const rt = $('#rbTitle'), t = inBrand() && rt ? rt : null, sw = !!(t && t.classList.contains('canswitch'));
    let ti; if (t) { const im = $('.rb-logo', t); ti = im ? im.outerHTML : `<b>${esc(clean([...t.childNodes].filter(n => !(n.matches && n.matches('.rb-caret,.rb-menu'))).map(n => n.textContent).join('')))}</b>`; }
    else ti = `<b>${esc(noEmoji(D.body.dataset.phTitle || ($('.logo-title,.htitle') || $(BAR.split(',').map(x => x + ' h1').join(',')) || {}).textContent || D.title).replace(/\s*\/.*$/, ''))}</b>`;
    const as = $('#asOf,#dataUpdatedPill,#dataupdated-badge') || $('#refresh-badge'), ax = as && as.style.display !== 'none' && !/—\s*$/.test(clean(as.textContent)) ? noEmoji(as.textContent) : '';
    setHtml(ui.top.firstChild, `<button type="button" data-a="back" aria-label="Back">${IC.back}</button><button type="button" class="ti" ${sw ? 'data-a="brand"' : ''} aria-label="${sw ? 'Switch brand' : 'Report'}">${ti}${sw ? IC.dn : ''}${ax ? `<small>${esc(ax)}</small>` : ''}</button>${refreshBtn() ? `<button type="button" data-a="ref" aria-label="Refresh">${IC.ref}</button>` : '<button type="button" tabindex="-1" aria-hidden="true"></button>'}`);
    const T = tabs(), r2 = ui.top.lastChild, tx = T.map(b => noEmoji(b.textContent)), i = T.findIndex(isOn);
    if (setHtml(r2, T.length > 1 ? `<div>${tx.map((x, j) => `<button type="button" data-a="tab" data-i="${j}" class="${j === i ? 'on' : ''}">${esc(x)}</button>`).join('')}</div>${T.length > 4 ? `<button type="button" data-a="tabs">${IC.list} All ${T.length}</button>` : ''}` : '')) {
      const o = $('.on', r2); if (o) { const d = o.parentNode; d.scrollLeft = o.offsetLeft - d.offsetLeft - (d.clientWidth - o.offsetWidth) / 2; }
    }
    const xl = excels(), nav = ui.nav.children; setHtml(nav[3], IC.xl + (xl.length && xl.every(b => b.matches('.btn-share')) ? 'Share' : 'Excel'));
    nav[1].hidden = !(inBrand() && $('#rbBack') && $('#rbBack').style.display !== 'none');
    nav[2].hidden = !$('.bai-fab') || $('.bai-fab').hidden || $('.bai-fab').style.display === 'none'; nav[3].hidden = !xl.length; nav[4].hidden = !extras().length;
  }

  /* ───────── filters ───────── */
  const fbar = () => $$(FBAR).find(b => !b.closest('.ph-ui') && b.style.display !== 'none' && getComputedStyle(b).display !== 'none' && $('select,.ms,.msel,.seg', b));
  function fields() {
    const b = fbar(); if (!b) return [];
    const L = $$('.fl', b).filter(f => f.children.length > 1 && getComputedStyle(f).display !== 'none' && !f.matches('span'));
    if (L.length) return L.map(f => { const c = $('.ms-btn,select,.seg .active', f); return c && { label: clean($('label', f).textContent), value: c.matches('select') ? (c.selectedOptions[0] || {}).textContent : clean(c.textContent), el: f, part: c.matches('.part') }; }).filter(Boolean);
    return $$('select,.ms-btn,.msel-btn', b).filter(c => getComputedStyle(c).display !== 'none' && !c.closest('.ms-pan,.ms-pop')).map(c => { const v = c.matches('select') ? (c.selectedOptions[0] || {}).textContent : clean(c.textContent).replace(/[▾▼]\s*$/, ''); return { label: /month/i.test(c.title) ? c.title.replace(/\s*\(.*/, '') : '', value: v || '', el: c, part: !/^(all|domestic \+ import)/i.test(v || '') }; });
  }
  const FIRST = /^(financial years?|stores|view by.*rows|view by|state|qty \/ value|month \/ quarter)$/i;
  function chips() {
    const F = fields(); if (!F.length) { ui.top.classList.add('nochip'); setHtml(ui.chips, ''); return; } ui.top.classList.remove('nochip');
    const rank = f => /^financial/i.test(f.label) ? 0 : /^stores$/i.test(f.label) ? 1 : f.part || !f.label ? 2 : 3;
    const P = F.map((f, i) => ({ f, i })).filter(x => FIRST.test(x.f.label) || (x.f.part && !/^columns$/i.test(x.f.label)) || (!x.f.label && x.i < 3)).sort((a, b) => rank(a.f) - rank(b.f) || a.i - b.i).slice(0, 7);
    setHtml(ui.chips, `<button type="button" class="f" data-a="fil">${IC.fil} Filters</button>` + P.map(({ f, i }) => {
      const v = clean(f.value).replace(/\s*\(load\)$/, ''), t = !f.label || /^(financial year|view by)/i.test(f.label) || /^seg/.test(f.label) || (f.label === 'Stores' && v !== 'All') ? (f.label === 'Stores' ? v + ' stores' : v) : f.label === 'Stores' ? 'All stores' : f.label + ': ' + v;
      return `<button type="button" data-a="fil" data-i="${i}"><span>${esc(t)}</span> ${IC.dn}</button>`;
    }).join(''));
  }
  function openFilters(i) {
    const F = fields(); D.body.classList.add('ph-f'); ui.dim.hidden = ui.fh.hidden = ui.ff.hidden = false;
    const f = i != null && F[i]; if (!f) { const b = fbar(); if (b) b.scrollTop = 0; return; }
    setTimeout(() => { f.el.scrollIntoView({ block: 'start' }); const b = f.el.matches('.ms-btn,.msel-btn') ? f.el : $('.ms-btn', f.el); if (b && !b.closest('.open')) b.click(); if (D.activeElement && D.activeElement.matches('input')) D.activeElement.blur(); }, 30);
  }
  function resetFilters() {
    const c = $('.fclr,.btn-clear,.clr-btn'); if (c) return c.click();
    const ids = fields().filter(f => !/view by|columns|years|^stores$/i.test(f.label)).map(f => $('.ms', f.el)).filter(Boolean).map(m => m.id);
    ids.forEach(id => { const a = $('#' + id + ' .ms-all input'); if (a && !a.checked) a.click(); });
  }

  /* ───────── sheets ───────── */
  function sheet(title, html) { ui.sheet.innerHTML = `<div class="ph-sh"><h2>${esc(title)}</h2><button type="button" data-a="close" aria-label="Close">${IC.x}</button></div>` + html; ui.sheet.hidden = ui.dim.hidden = false; ui.sheet.scrollTop = 0; D.body.classList.add('ph-s'); }
  function closeAll() {
    if (!ui) return; const f = D.body.classList.contains('ph-f'); D.body.classList.remove('ph-f', 'ph-s'); ui.sheet.hidden = ui.dim.hidden = ui.fh.hidden = ui.ff.hidden = true;
    if (f && window.msClose) window.msClose();
  }
  let picks = [];
  const pickName = b => { const n = noEmoji(b.textContent), c = /^excel$/i.test(n) && b.closest('.card'), t = c && $('.card-t', c); return t ? n + ' · ' + headText(t).replace(/ i$/, '') : n; };
  const pickList = (title, L) => { picks = L; sheet(title, L.map((b, i) => `<button type="button" class="it${isOn(b) && !b.closest('.fl-actions') ? ' on' : ''}" data-a="pick" data-i="${i}">${esc(pickName(b))}${IC.rt}</button>`).join('')); };
  function brandSheet() {
    if (typeof window.brandMenu !== 'function') return; if (!$('#rbMenu')) window.brandMenu();
    const L = $$('#rbMenu .rbm-it'); picks = L.map(b => b); sheet('Switch brand', `<div class="br">${L.map((b, i) => `<button type="button" data-a="pick" data-i="${i}" class="${b.classList.contains('on') ? 'on' : ''}">${b.innerHTML}</button>`).join('')}</div>`);
  }

  /* ───────── tables as lists ───────── */
  const FIX = /\b(tot|total|gtot|grandtotal|grand-total|total-row|ttop)\b/i;
  const txt = c => clean(c ? c.textContent : '');
  const num = s => /^([-–—−]|no budget)$/i.test(s) || !s || (/\d/.test(s) && !/[a-z]{4}/i.test(s.replace(/\b(lakhs?|crore|days?|stores?)\b/ig, '')));
  function gridOf(rows) { const g = []; rows.forEach((r, y) => { g[y] = g[y] || []; let x = 0; for (const c of r.cells) { while (g[y][x]) x++; for (let j = 0; j < c.rowSpan; j++) { g[y + j] = g[y + j] || []; for (let i = 0; i < c.colSpan; i++) g[y + j][x + i] = c; } x += c.colSpan; } }); return g.slice(0, rows.length); }
  const headText = th => { if (!th) return ''; const c = th.cloneNode(true); $$('.ts-ar,.vd-ar,.hf,.mk-g,input', c).forEach(e => e.remove()); $$('br,.sub', c).forEach(e => e.before(' ')); return clean(c.textContent); };
  const META = /date|month$|^fy$|ean|bar ?code|\bcode|\bno\.?$|^size$|^no of/i, YR = /^(fy )?\d\d-\d\d$/i;

  function model(t) {
    const hr = [...t.tHead.rows].filter(r => !r.matches('.ttop,.pk')); if (!hr.length) return null;
    const G = gridOf(hr), n = Math.max(...G.map(r => r.length)), body = [...t.tBodies].flatMap(b => [...b.rows]), smp = body.filter(r => r.cells.length >= n - 1 && !FIX.test(r.className)).slice(0, 25);
    const cols = [];
    for (let x = 0; x < n; x++) {
      const path = []; G.forEach(r => { const c = r[x]; if (c && !path.includes(c)) path.push(c); });
      const th = path[path.length - 1], T = path.map(headText), last = T[T.length - 1] || '', group = T.slice(0, -1).filter(Boolean).join(' · ');
      const cells = smp.map(r => r.cells.length >= n ? r.cells[x] : null).filter(Boolean), vals = cells.map(txt), gap = !T.join('') && vals.every(v => !v) || (th && th.matches('.gap'));
      cols.push({ x, th, last, group, gap, text: vals.some(v => v && !/^(–|no budget)$/i.test(v)) && vals.filter(v => !num(v)).length > vals.filter(v => v && num(v) && !/^[–-]$/.test(v)).length, cls: th ? th.className : '', hint: th && th.dataset.ph === '1' });
    }
    // name: the page's own name column, else the first column of words that is not a running number
    let nm = cols.find(c => /\btree\b/.test(c.cls)) || cols.find(c => c.text && /^(store|location|door|style name|style)s?\b/i.test(c.last) && !/›|\//.test(c.last)) || cols.find(c => /\blbl\b/.test(c.cls) && c.last !== '#') || cols.find(c => c.text && c.last !== '#') || cols.find(c => c.last !== '#' && !c.gap) || cols[0];
    let up = null; if (smp.some(r => r.cells.length >= n && !txt(r.cells[nm.x]))) { const c2 = cols.find(c => c.text && c.x > nm.x); if (c2) { up = nm; nm = c2; } }
    const pos = cols.find(c => c !== nm && /^(active )?pos$/i.test(c.last)), rk = cols.find(c => c.last === '#');
    const rest = cols.filter(c => c !== nm && c !== up && c !== pos && c !== rk && !c.gap), side = rest.filter(c => c.text).sort((a, b) => (b.th && b.th.dataset.ph === '2') - (a.th && a.th.dataset.ph === '2')), fig = rest.filter(c => !c.text);
    /* the three figures */
    const good = fig.filter(c => !META.test(c.last)); let pool = good.length > 2 ? good : fig, cap = '', pick = fig.filter(c => c.hint);
    const pair = new Map();
    if (!pick.length && fig.length > 3) {
      if (t.matches('.yoy')) pool = fig.filter(c => /\blast\b/.test(c.cls) || (c.th.cellIndex === c.th.parentNode.cells.length - 1));
      if (t.matches('.yoy') && pool.length && YR.test(pool[0].last)) cap = pool[0].last + ' · change from the year before';
      const tg = fig.filter(c => /^total$/i.test(c.group)); if (tg.length) { pool = tg; cap = 'Total of all departments'; }
      const years = pool.filter(c => YR.test(c.last));
      if (years.length > 1 && !t.matches('.yoy')) { const g0 = years[0].group, y = years.filter(c => c.group === g0), tt = pool.find(c => c.group === g0 && /^total$/i.test(c.last)); pick = y.slice(tt ? -2 : -3); if (tt) pick.push(tt); cap = g0; }
      else {
        const nmOf = c => /^this year$/i.test(c.last) && c.group ? c.group : c.last;
        const find = re => pool.find(c => !pick.includes(c) && re.test(nmOf(c)) && !/^last year$/i.test(c.last)) || pool.find(c => !pick.includes(c) && re.test(c.group) && t.matches('.yoy'));
        const add = re => { if (pick.length < 3) { const c = find(re); if (c) pick.push(c); } };
        [/^(ly )?nsv( ₹ ?l(ac|akhs?)?)?$/i, /^(ttl|total|grand total|total (open )?order.*)$/i, /^taxable value$/i].forEach(re => { if (!pick.length) add(re); });
        if (!pick.length) pick.push(pool[0]);
        [/^goly( %)?$/i, /^achv/i, /^growth vs ly$/i, /^same .* ly$/i, /^growth/i, /^gp ?%$/i, /^overdue/i, /^balance/i, /^(sale )?qty\.?$/i, /^value/i, /^stock qty/i].forEach(add);
        pool.forEach(c => { if (pick.length < 3 && !pick.includes(c) && !/^(last year|ly )/i.test(c.last)) pick.push(c); });
      }
    } else if (!pick.length) pick = fig.slice();
    // last year's figure stands small under this year's
    const m = pick[0]; if (m && fig.length > 3) { const ly = fig.find(c => c !== m && !pick.includes(c) && (/^last year$/i.test(c.last) && c.group === m.group && /^this year$/i.test(m.last) || /^ly nsv$/i.test(c.last) && /^nsv$/i.test(m.last))); if (ly) pair.set(m, ly); }
    pick.sort((a, b) => a.x - b.x); if (m && pair.size) pick = [m, ...pick.filter(c => c !== m)];
    // the same headings (years) under every figure: an opened row shows them as one small table, figures down, years across
    let grid = null; const gm = new Map(); rest.forEach(c => { if (c.group) gm.has(c.group) ? gm.get(c.group).push(c) : gm.set(c.group, [c]); });
    const g1 = ([...gm.values()][0] || []).length, gl = [...gm.values()].map(a => a.slice(0, g1)), sg = a => a.map(c => c.last).join('|');
    if (gl.length && gl[0].length > 1 && gl[0].length < 8 && YR.test(gl[0][0].last) && gl[0].every((c, i, a) => YR.test(c.last) || (i === a.length - 1 && /^total$/i.test(c.last))) && gl.every(a => sg(a) === sg(gl[0]))) grid = gl;
    if (t.dataset.phCap) cap = t.dataset.phCap;
    const label = c => { let s = /^this year$/i.test(c.last) && c.group ? c.group : c.last || c.group; if (t.matches('.yoy') && YR.test(s) && c.group) s = c.group.replace(/ \((growth|change, pts)\)$/, ''); if (/^(goly|growth)$/i.test(c.group) && !/goly|growth/i.test(s)) s = c.group + ' ' + s; return s.replace(/\s*\(₹L\/month\)/, '').replace(/^NSV$/, 'NSV ₹L'); };
    return { t, n, cols, nm, up, pos, rk, side, pick, pair, cap, label, grid, gridLast: t.matches('.yoy'), det: rest.filter(c => !pick.includes(c) && !side.slice(0, 2).includes(c) && ![...pair.values()].includes(c)), body, ttop: $$('thead tr.ttop', t) };
  }
  // the figure as the table shows it, with its colour
  function cellHtml(c) { if (!c) return ''; const q = c.cloneNode(true); $$('.mk-g', q).forEach(e => e.remove()); $$('[id]', q).forEach(e => e.removeAttribute('id')); return q.innerHTML.trim(); }
  const cellCls = c => c ? ['up', 'down', 'neg', 'od', 'ga', 'badv', 'c-red', 'c-amber', 'c-green'].filter(k => c.classList.contains(k)).join(' ') : '';
  const cellSty = c => { const k = c && c.style.color; return k ? ` style="color:${esc(k)}"` : ''; };
  const depthOf = r => { const m = r.className.match(/\bl([0-9])\b/); return m ? +m[1] : r.matches('.ld') ? 2 : r.matches('.lp,.sub,.subrow') ? 1 : 0; };
  const toggler = r => { const g = $('.tg:not(.sp),.tog', r); if (g && clean(g.textContent)) return { el: g.hasAttribute('onclick') ? g : r, open: /[▾−–-]/.test(g.textContent) }; const x = $('.xp', r); return x && clean(x.textContent + '▸'.repeat(+/[▸▶]/.test(x.textContent))) ? { el: r, open: /▾/.test(x.textContent) } : null; };
  function nameOf(c) {
    if (!c) return { t: '', s: '' }; const q = c.cloneNode(true), s = $$('.p-last,.sub,small,.card-s', q).map(e => { const x = clean(e.textContent); e.remove(); return x; }).join(' · ');
    $$('.xp,.tg,.tog,input,.mk-g,.arrow', q).forEach(e => e.remove());
    const link = $('a,button,[onclick]', q); return { t: clean(q.textContent), h: link ? q.innerHTML : '', s };
  }
  const brief = s => s.replace(/^Discount %/, 'Discount').replace(/\s*\((growth|change, pts)\)/, '').replace(/ Value \(₹L\)/, ' ₹L').replace(/\((₹L?)(, NSV)?\)/, '$1').replace(/\s*\(.*\)$/, '');
  const sigOf = (t, m) => (t.id || '') + '|' + [...new Set(m.cols.map(c => c.group.replace(/ \((growth|change, pts)\)$/, '') + (YR.test(c.last) ? '' : c.last)))].join('|').slice(0, 300);

  function draw(w) {
    const t = w.t, m = model(t); if (!m || !m.pick.length) { w.bad = true; return; }
    w.m = m; const S = sigOf(t, m), P = m.pick, lim = MORE.get(S) || STEP; w.S = S;
    const at = (r, c) => { if (!c) return null; if (r.cells.length >= m.n) return r.cells[c.x]; let x = 0; for (const q of r.cells) { if (x === c.x) return q.colSpan === 1 || c === m.nm || c === m.up ? q : null; x += q.colSpan; if (x > c.x) return c === m.nm ? q : null; } return null; };
    const rows = w.rows = []; const stack = []; let shown = 0, left = 0, h = '';
    const kinds = r => FIX.test(r.className) || /^(grand )?total\b|\btotal$/i.test(nameOf(at(r, m.nm)).t) || /^(grand )?total\b|\btotal$/i.test(txt(r.cells[0]));
    const all = m.ttop.concat(m.body), last = all.length - 1;
    let tail = '', upN = '';
    all.forEach((r, i) => {
      if (r.style.display === 'none' || r.hidden) return;
      const cs = r.cells; if (!cs.length) return;
      if (cs.length === 1 && m.n > 1) { if (clean(cs[0].textContent)) h += `<div class="fw">${cellHtml(cs[0])}</div>`; return; }
      const tot = kinds(r), grand = tot && (r.matches('.ttop') || i === last || (i === 0 && m.t.matches('.sty')) || /grand|\btot\b/i.test(r.className) && i >= last - 1), d = tot ? 0 : Math.min(depthOf(r), 3);
      if (!tot && shown >= lim) { left++; return; } if (!tot) shown++;
      const N = nameOf(at(r, m.nm)); let nt = N.t; if (m.up) { const u = nameOf(at(r, m.up)).t; if (tot) nt = u || nt; else { if (u) upN = u; if (upN && upN !== nt) N.s = upN; } } if (r.matches('.ttop')) nt = 'Total';
      stack.length = d; stack[d] = nt; const k = S + '»' + (tot ? 'tot»' : '') + stack.join('»') + (m.rk || m.side.length ? '»' + m.side.map(c => txt(at(r, c))).join('»') : '');
      const g = toggler(r), det = m.det.filter(c => { const q = at(r, c); return q && txt(q); }), pc = m.pos && at(r, m.pos), pt = txt(pc), drill = !g && r.hasAttribute('onclick');
      const extra = det.length || drill, tap = g || extra, open = OPEN.has(k) && extra, j = rows.length; rows.push({ r, k, g, extra: !!extra, open });
      const side = r.matches('.ttop') ? '' : m.side.slice(0, 2).map(c => nameOf(at(r, c)).t).filter(x => x && x !== '–').join(' · ');
      const sub = [pt && pt !== '–' ? pt + (pt === '1' ? ' store' : ' stores') : '', side, N.s].filter(Boolean).join(' · ');
      const rkt = m.rk ? txt(at(r, m.rk)) : '';
      let q = `<div class="lr d${d}${tot ? grand ? ' tt' : ' sub' : ''}${tap ? ' t' : ''}${open || (g && g.open && !extra) ? ' o' : ''}" data-j="${j}"${tap ? ' role="button" tabindex="0"' : ''}><span class="n"><b>${rkt ? rkt + '. ' : ''}${N.h || esc(nt) || '–'}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</span>` +
        P.map(c => { const e = at(r, c), l = m.pair.get(c); return `<span class="c" style="width:§${c.x}§"><span class="${cellCls(e)}"${cellSty(e)}>${cellHtml(e) || '–'}</span>${l ? `<small>${esc(txt(at(r, l)))}</small>` : ''}</span>`; }).join('') + `<span class="e">${tap ? IC.dn : ''}</span></div>`;
      if (open) {
        const GR = new Map(); det.forEach(c => { const y = c.group && !/^(kpi|period)$/i.test(c.group) ? c.group : ''; GR.has(y) ? GR.get(y).push(c) : GR.set(y, [c]); });
        // a group of one line (This Year / Last Year) keeps its name on the figures
        const one = [...GR.values()].every(a => a.length < 3) && GR.size > 1;
        const item = (c, lb) => { const e = at(r, c), x = txt(e), wide = c.text && x.length > 24; return `<span class="${wide ? 'w' : /\S{12}/.test(x) ? 'lo' : ''}"><small>${esc(lb)}</small><div class="${cellCls(e)}"${cellSty(e)}>${cellHtml(e)}</div></span>`; };
        const short = c => c.group && c.last ? c.group + ' ' + c.last.replace(/^this year$/i, 'TY').replace(/^last year$/i, 'LY') : c.last || c.group;
        if (m.grid && m.grid.some(g => g.some(c => txt(at(r, c))))) {
          // figures down, years across; few figures over many years (Buying) stand the other way round, so nothing has to be swiped
          const g0 = m.grid[0], flip = g0.length > 5 && m.grid.length < 4, z = i => m.gridLast && i === g0.length - 1 ? ' z' : '', yr = c => esc(c.last.replace(/^FY /, ''));
          const td = (c, k) => { const e = at(r, c); return `<td class="${cellCls(e)}${k}"${cellSty(e)}>${cellHtml(e) || '–'}</td>`; }, more = det.filter(c => !m.grid.some(g => g.includes(c)));
          const hd = flip ? m.grid.map(g => `<th scope="col">${esc(g[0].group.replace(/ \+ GOLY%/i, ''))}</th>`).join('') : g0.map((c, i) => `<th scope="col" class="${z(i)}">${yr(c)}</th>`).join('');
          const rowsH = flip ? g0.map((c, i) => `<tr><th scope="row">${yr(c)}</th>${m.grid.map(g => td(g[i], '')).join('')}</tr>`).join('') : m.grid.map(g => `<tr><th scope="row">${esc(brief(g[0].group))}</th>${g.map((c, i) => td(c, z(i))).join('')}</tr>`).join('');
          q += `<div class="dt gt"><div class="gs"><table class="${flip ? 'fl' : 'g' + g0.length}${/\(growth\)/.test(g0[0].group) ? ' gr' : ''}" data-nomark><tbody><tr class="yh"><td></td>${hd}</tr>${rowsH}</tbody></table></div>` + (more.length ? `<div class="dg">${more.map(c => item(c, c.last || c.group)).join('')}</div>` : '');
        } else q += `<div class="dt">` + (one ? `<div class="dg">${det.map(c => item(c, short(c))).join('')}</div>` : [...GR].map(([y, a]) => `${y ? `<div class="gh">${esc(y)}</div>` : ''}<div class="dg">${a.map(c => item(c, c.last || c.group)).join('')}</div>`).join(''));
        q += (pc && $('a', pc) ? `<button type="button" class="ob" data-p="${j}">See the ${esc(pt)} ${pt === '1' ? 'store' : 'stores'} ${IC.rt}</button>` : '') + (drill ? `<button type="button" class="ob" data-d="${j}">Open ${esc(nt)} ${IC.rt}</button>` : '') + '</div>';
      }
      if (grand && r.matches('.ttop')) tail += q; else h += q;
    });
    if (left) { const mr = `<button type="button" class="mr" data-m="1">Show ${Math.min(STEP, left)} more of ${left.toLocaleString('en-IN')}</button>`, z = h.lastIndexOf('<div class="lr d0 tt'); h = z > 0 ? h.slice(0, z) + mr + h.slice(z) : h + mr; }
    const ar = c => { const a = c.th && c.th.classList.contains('ts-act') && $('.ts-ar', c.th); return a ? ' ' + a.textContent : ''; };
    const L = `<div class="lh"><span class="n">${esc(headText(m.nm.th) || '')}</span>${P.map((c, i) => `<span class="c" data-s="${i}" style="width:§${c.x}§">${esc(m.label(c))}${m.pair.has(c) ? '<br>last year' : ''}${ar(c)}</span>`).join('')}<span class="e"></span></div>`;
    const cap = m.cap ? `<div class="ph-cap">${esc(m.cap)}</div>` : '';
    // each figure column is as wide as its longest figure or heading word
    const cw = {}; P.forEach(c => { let k = 0; rows.forEach(o => { const e = at(o.r, c); if (e) k = Math.max(k, Math.max(...(($('.chg', e) ? [...e.childNodes].map(z => clean(z.textContent)) : [txt(e)]).map(z => z.length))) * 8.3 + (e.classList.contains('ga') ? 13 : 0)); }); m.label(c).split(' ').forEach(x => { k = Math.max(k, x.length * 7.2 + 4); }); cw[c.x] = Math.round(Math.min(Math.max(k + 8, 56), P.length < 3 ? 130 : 98)); });
    const sum = P.reduce((a, c) => a + cw[c.x], 0), room = (w.l.clientWidth || innerWidth - 22) - 44 - 104, sm = sum > room; if (sm) P.forEach(c => { cw[c.x] = Math.round(cw[c.x] * Math.max(.8, room / sum)); }); w.l.classList.toggle('sm', sm);
    setHtml(w.l, (cap + L + h + tail).replace(/§(\d+)§/g, (z, x) => cw[x] + 'px'));
  }
  function tapRow(w, j) {
    const o = w.rows[j]; if (!o) return; const y = o.g, want = o.extra ? !o.open : !(y && y.open);
    if (o.extra) want ? OPEN.add(o.k) : OPEN.delete(o.k);
    if (y && y.open !== want) y.el.click(); draw(w); mo && mo.takeRecords(); soon();
  }
  function listClick(e, w) {
    const b = e.target.closest('[data-p],[data-d],[data-m],[data-s]');
    if (b) {
      if (b.dataset.p) { const r = w.rows[b.dataset.p].r, a = $('a', r.cells[w.m.pos.x]); a && a.click(); }
      else if (b.dataset.d) w.rows[b.dataset.d].r.click();
      else if (b.dataset.m) { MORE.set(w.S, (MORE.get(w.S) || STEP) + STEP); draw(w); }
      else { const th = w.m.pick[b.dataset.s].th; if (th && (th.classList.contains('ts-on') || (th.matches('.srt') && th.hasAttribute('onclick')) || (th.hasAttribute('onclick') && !th.matches('.hth')))) th.click(); }
      return;
    }
    if (e.target.closest('a,button,input,select,[onclick]')) return;   // links inside the figures keep their own click
    const r = e.target.closest('.lr.t'); if (r) tapRow(w, +r.dataset.j);
  }
  const SEG = () => `<button type="button" data-a="lst" class="${full ? '' : 'on'}">List</button><button type="button" data-a="ful" class="${full ? 'on' : ''}">${D.documentElement.classList.contains('mob') ? 'Cards' : 'Full table'}</button>`;   // Factory has its own phone cards in place of the table
  const usable = t => t.tHead && t.tBodies.length && !t.closest('[data-phone="off"],.vd-pan,.bai-drawer,.bai-inline,.ph-ui,#remFill,form') && !$('tbody :is(select,textarea,input:not([type=checkbox]))', t) && Math.max(...[...t.tHead.rows].map(r => [...r.cells].reduce((a, c) => a + c.colSpan, 0))) > ($('thead th[data-ph="1"]', t) ? 1 : 2);
  function tables() {
    W = W.filter(w => { if (w.t.isConnected && w.l.isConnected) return true; w.l.remove(); w.s && w.s.remove(); return false; });
    $$('table').forEach(t => {
      let w = W.find(q => q.t === t); if (!w) {
        if (!seen(t) || !usable(t)) return;
        const box = t.parentNode, l = D.createElement('div'); l.className = 'ph-ui ph-l'; w = { t, l, box, rows: [] };
        l.addEventListener('click', e => listClick(e, w)); l.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.lr.t')) { e.preventDefault(); tapRow(w, +e.target.dataset.j); } });
        box.insertBefore(l, t); W.push(w);
        // one List / Full table switch per card
        const card = t.closest('.card,.md-box,.tbl-card,.chart-card') || box; if (!$('.ph-seg', card)) {
          const s = D.createElement('div'); s.className = 'ph-ui ph-seg'; const h = $('.card-h', card);
          if (h && h.contains(t) === false) { h.appendChild(s); w.s = s; } else { const b = D.createElement('div'); b.className = 'ph-ui ph-bar'; b.appendChild(s); box.parentNode.insertBefore(b, box); w.s = b; }
        }
      }
      if (w.S && !seen(w.box)) return;   // on a tab that is not open
      draw(w); const list = !full && !w.bad; w.l.classList.toggle('ph-hide', !list); t.classList.toggle('ph-hide', list); w.box.classList.toggle('ph-w', list);
    });
    $$('.ph-seg').forEach(s => setHtml(s, SEG()));
  }
  function kpis() {
    $$('.kpis,.kpi-grid').forEach(g => {
      const K = [...g.children].filter(e => e.matches('.kpi')); if (K.length < 4 || g.closest('#anaCard')) return; g.classList.add('ph-k');
      const lab = K.map(e => txt($('.k,.kpi-label,.kpi-lbl', e))), a = lab.findIndex(x => /^achievement/i.test(x)), two = a > 0 ? a : 1;
      const big = K.length > 4 && !$('.zv', g); g.classList.toggle('four', !big);
      K.forEach((e, i) => { e.classList.toggle('b1', big && i === 0); e.classList.toggle('b2', big && i === two); const s = $('.s', e); if (s) s.classList.toggle('keep', /^gp/i.test(lab[i])); });
      g.classList.toggle('six', K.length > 5);
    });
  }

  /* ───────── running ───────── */
  function sweep() {
    pend = false; if (!on) return;
    try { head(); chips(); kpis(); tables(); } catch (e) { console.error('phone view', e); }
    const h = ui.top.offsetHeight; if (h) D.documentElement.style.setProperty('--phh', h + 'px');
    mo.takeRecords();
  }
  const soon = () => { if (!pend) { pend = true; requestAnimationFrame(() => setTimeout(sweep, 0)); } };
  const mine = n => { const e = n.nodeType === 1 ? n : n.parentElement; return !!(e && e.closest('.ph-ui')); };
  function act(e) {
    const b = e.target.closest('[data-a]'); if (!b || !b.closest('.ph-ui')) return; const a = b.dataset.a, i = +b.dataset.i;
    e.stopPropagation();
    if (a === 'back') { const r = $('#rbBack'); inBrand() && r && r.style.display !== 'none' ? r.click() : portal(); }
    else if (a === 'home') portal();
    else if (a === 'brands') $('#rbBack').click();
    else if (a === 'brand') brandSheet();
    else if (a === 'ref') { const r = refreshBtn(); if (r) { b.classList.add('busy'); setTimeout(() => b.classList.remove('busy'), 2500); r.click(); } }
    else if (a === 'tab') { tabs()[i].click(); scrollTo(0, 0); }
    else if (a === 'tabs') pickList('Go to', tabs());
    else if (a === 'fil') openFilters(b.dataset.i == null ? null : i);
    else if (a === 'reset') resetFilters();
    else if (a === 'close') closeAll();
    else if (a === 'ai') $('.bai-fab').click();
    else if (a === 'xl') { const X = excels(); X.length > 1 ? pickList('Download', X) : X[0] && X[0].click(); }
    else if (a === 'more') pickList('More', extras());
    else if (a === 'pick') { const p = picks[i], tab = p && tabs().includes(p); closeAll(); if (p) { p.click(); if (tab) scrollTo(0, 0); } }
    else if (a === 'lst' || a === 'ful') { full = a === 'ful'; try { localStorage.setItem(KEY, full ? 'full' : 'list'); } catch (x) { } }
    soon();
  }
  function start() {
    if (on || !D.body) return; on = true;
    if (!ui) {
      const st = D.createElement('style'); st.textContent = css; D.head.appendChild(st);
      ui = { top: mk('div', 'phTop', '<div class="r1"></div><div class="r2"></div>'), chips: mk('div', 'phChips'), nav: mk('div', 'phNav', [['home', 'home', 'Home'], ['brands', 'brand', 'Brands'], ['ai', 'ai', 'Ask AI'], ['xl', 'xl', 'Excel'], ['more', 'more', 'More']].map(x => `<button type="button" data-a="${x[0]}">${IC[x[1]]}${x[2]}</button>`).join('')),
        dim: mk('div', 'phDim'), sheet: mk('div', 'phSheet'), fh: mk('div', 'phFh', `<div class="ph-sh"><h2>Filters</h2><button type="button" data-a="close" aria-label="Close">${IC.x}</button></div>`), ff: mk('div', 'phFf', '<button type="button" data-a="reset">Reset</button><button type="button" class="p" data-a="close">Show report</button>') };
      ui.dim.dataset.a = 'close'; ui.dim.hidden = ui.sheet.hidden = ui.fh.hidden = ui.ff.hidden = true;
      D.addEventListener('click', act, true);
      D.addEventListener('keydown', e => { if (e.key === 'Escape') closeAll(); });
      mo = new MutationObserver(l => { if (l.some(m => !mine(m.target) && !(m.type === 'childList' && [...m.addedNodes, ...m.removedNodes].every(mine) && (m.addedNodes.length || m.removedNodes.length)))) soon(); });
    }
    D.body.prepend(ui.top, ui.chips); D.body.append(ui.nav, ui.dim, ui.sheet, ui.fh, ui.ff); D.body.classList.add('ph');
    mo.observe(D.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['class', 'style', 'hidden'] }); D.addEventListener('change', soon); sweep();
  }
  function stop() {
    if (!on) return; on = false; mo.disconnect(); closeAll(); D.body.classList.remove('ph');
    W.forEach(w => { w.l.remove(); w.t.classList.remove('ph-hide'); w.box.classList.remove('ph-w'); }); W = []; $$('.ph-seg,.ph-bar').forEach(e => e.remove()); $$('.ph-xl').forEach(e => e.classList.remove('ph-xl'));
    $$('.ph-k').forEach(g => { g.classList.remove('ph-k', 'six', 'four'); $$('.b1,.b2', g).forEach(e => e.classList.remove('b1', 'b2')); });
    Object.values(ui).forEach(e => e.remove());
  }
  const sync = () => MQ.matches ? start() : stop();
  MQ.addEventListener('change', sync);
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', sync); else sync();
})();
