/* Brand Concepts Limited — AI Assistant (shared by the portal and every report)
   ─ Floating ✨ button + side panel, or mounted inside a report's "AI" tab
   ─ Automatic insights (no AI) supplied by each report
   ─ "Analyse" write-up and chat through the company AI Relay (key never in the browser)
   ─ Voice: speak in Hindi or English, answers read aloud; hands-free "Talk" mode
   A page sets it up with:  BCLAI.register({ report, about, context(), insights(), tasks, tabMount })
   data: { tools(), system(about), context(voice), run(name, input), doing(name, input), excel(question, answer, calls) } lets the AI ask
   the page for tables worked out from its full data (relay action dataChat, portal owner only; see secondary-ask.js)  */
(function () {
  const AI_RELAY = 'https://script.google.com/macros/s/AKfycbwWP1jZqjr0gFvPlHL_4DNeEARJ1bk3Hc79HLSAQpLz63zjJdtFnBezmhlJHO2iHsdNMQ/exec';   // ← AI Relay web-app URL (ends in /exec)
  const TOKEN_KEY = 'bcl_ai_token';
  const $ = (s, r) => (r || document).querySelector(s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ───────── styles (macOS look) ───────── */
  const css = `
.bai-fab{position:fixed;right:20px;bottom:20px;z-index:900;height:46px;padding:0 18px 0 14px;border-radius:23px;border:none;cursor:pointer;
  background:#2a1710;color:#fff;font:600 14px 'Figtree','Segoe UI',sans-serif;display:flex;align-items:center;gap:8px;
  box-shadow:0 6px 20px rgba(0,0,0,.22),0 1px 3px rgba(0,0,0,.2)}
.bai-fab:hover{background:#000}
.bai-fab .st{font-size:17px}
.bai-ov{position:fixed;inset:0;background:rgba(0,0,0,.12);z-index:950;display:none}
.bai-drawer{position:fixed;top:0;right:0;bottom:0;width:440px;max-width:100vw;z-index:960;background:#e9e4de;display:none;flex-direction:column;
  box-shadow:-10px 0 40px rgba(0,0,0,.14);border-left:1px solid rgba(0,0,0,.08)}
.bai-open .bai-ov{display:block}.bai-open .bai-drawer{display:flex}
.bai-inline .bai-win{display:none}.bai-win .win-btns{margin-right:2px;vertical-align:middle}
.bai-drawer.win-full :is(.bai-body,.bai-ft){padding-left:max(16px,calc(50% - 550px));padding-right:max(16px,calc(50% - 550px))}
@media(max-width:760px){.bai-win{display:none}}
.bai{display:flex;flex-direction:column;height:100%;min-height:0;font-family:'Figtree','Segoe UI',Roboto,sans-serif;color:#2a1710;font-size:14px;letter-spacing:-.005em}
.bai-hd{display:flex;align-items:center;gap:10px;padding:14px 16px;background:rgba(255,255,255,.85);-webkit-backdrop-filter:blur(20px);backdrop-filter:blur(20px);border-bottom:1px solid rgba(0,0,0,.08)}
.bai-hd .t{flex:1;min-width:0}.bai-hd .t b{display:block;font-size:15px;font-weight:600}.bai-hd .t span{font-size:12px;color:#54392c}
.bai-ib{width:30px;height:30px;border-radius:50%;border:none;background:#ddd3c8;color:#2a1710;cursor:pointer;font-size:14px;display:inline-flex;align-items:center;justify-content:center;flex:0 0 auto}
.bai-ib:hover{background:#cfc1b3}.bai-ib.on{background:#8a4318;color:#fff}
.bai-body{flex:1;overflow-y:auto;padding:14px 16px 6px;min-height:0}
.bai-card{background:#fff;border-radius:14px;padding:14px 15px;margin-bottom:12px;box-shadow:0 1px 2px rgba(0,0,0,.04),0 3px 12px rgba(0,0,0,.05)}
.bai-card h4{font-size:13px;font-weight:600;color:#54392c;margin:0 0 8px}
.bai-ins{list-style:none;margin:0;padding:0}
.bai-ins li{display:flex;gap:9px;padding:6px 0;border-top:1px solid #f0f0f3;line-height:1.4;font-size:13.5px}
.bai-ins li:first-child{border-top:none}
.bai-dot{width:8px;height:8px;border-radius:50%;margin-top:6px;flex:0 0 auto;background:#6a5145}
.bai-dot.warn{background:#ff3b30}.bai-dot.watch{background:#ff9500}.bai-dot.good{background:#34c759}.bai-dot.info{background:#8a4318}
.bai-btn{background:#8a4318;color:#fff;border:none;border-radius:8px;padding:8px 14px;font:500 13px 'Figtree','Segoe UI',sans-serif;cursor:pointer}
.bai-btn:hover{background:#6f3411}.bai-btn:disabled{opacity:.5;cursor:default}
.bai-btn.sec{background:#fff;color:#2a1710;border:1px solid #96806f}
.bai-acts{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}
.bai-msg{margin:0 0 12px;display:flex}
.bai-msg.u{justify-content:flex-end}
.bai-msg .b{max-width:88%;padding:9px 13px;border-radius:16px;line-height:1.5;word-wrap:break-word;overflow-wrap:anywhere}
.bai-msg.u .b{background:#8a4318;color:#fff;border-bottom-right-radius:5px}
.bai-msg.a .b{background:#fff;border-bottom-left-radius:5px;box-shadow:0 1px 2px rgba(0,0,0,.05)}
.bai-msg.e .b{background:#fff2f2;color:#d70015}
.bai-msg .b p{margin:0 0 7px}.bai-msg .b p:last-child{margin:0}
.bai-msg .b h3,.bai-msg .b h4{font-size:14px;margin:10px 0 5px}.bai-msg .b h3:first-child,.bai-msg .b h4:first-child{margin-top:0}
.bai-msg .b ul,.bai-msg .b ol{margin:4px 0 8px 18px;padding:0}.bai-msg .b li{margin:2px 0}
.bai-msg .b table{border-collapse:collapse;font-size:12px;margin:6px 0;display:block;overflow-x:auto}
.bai-msg .b th,.bai-msg .b td{border-bottom:1px solid #ececf0;padding:4px 8px;text-align:left;white-space:nowrap}
.bai-msg .b code{background:#f2f2f5;border-radius:4px;padding:0 4px;font-size:12.5px}
.bai-typing{display:inline-flex;gap:4px;padding:4px 2px}.bai-typing i{width:6px;height:6px;border-radius:50%;background:#a1a1a6;animation:baiB 1.2s infinite}
.bai-typing i:nth-child(2){animation-delay:.15s}.bai-typing i:nth-child(3){animation-delay:.3s}
@keyframes baiB{0%,80%,100%{opacity:.3}40%{opacity:1}}
.bai-sug{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 12px}
.bai-sug button{background:#fff;border:1px solid #96806f;border-radius:16px;padding:5px 11px;font:13px 'Figtree','Segoe UI',sans-serif;color:#2a1710;cursor:pointer}
.bai-sug button:hover{border-color:#8a4318;color:#8a4318}
.bai-ft{padding:10px 12px 12px;background:rgba(255,255,255,.85);-webkit-backdrop-filter:blur(20px);backdrop-filter:blur(20px);border-top:1px solid rgba(0,0,0,.08)}
.bai-row{display:flex;gap:8px;align-items:flex-end}
.bai-in{flex:1;resize:none;border:1px solid #96806f;border-radius:18px;padding:9px 14px;font:14px 'Figtree','Segoe UI',sans-serif;max-height:120px;min-height:38px;outline:none;background:#fff;color:#2a1710}
.bai-in:focus{border-color:#8a4318;box-shadow:0 0 0 4px rgba(138,67,24,.15)}
.bai-send{width:38px;height:38px;border-radius:50%;border:none;background:#8a4318;color:#fff;font-size:17px;cursor:pointer;flex:0 0 auto}
.bai-send:disabled{background:#96806f}
.bai-mic{width:38px;height:38px;border-radius:50%;border:1px solid #96806f;background:#fff;cursor:pointer;flex:0 0 auto;display:flex;align-items:center;justify-content:center;color:#2a1710}
.bai-mic.rec{background:#ff3b30;border-color:#ff3b30;color:#fff;animation:baiP 1.2s infinite}
@keyframes baiP{0%{box-shadow:0 0 0 0 rgba(255,59,48,.45)}70%{box-shadow:0 0 0 10px rgba(255,59,48,0)}100%{box-shadow:0 0 0 0 rgba(255,59,48,0)}}
.bai-opts{display:flex;align-items:center;gap:8px;margin-top:8px;font-size:12px;color:#54392c}
.bai-seg{display:inline-flex;background:#ddd3c8;border-radius:7px;padding:2px}
.bai-seg button{border:none;background:none;border-radius:5px;padding:3px 9px;font:500 12px 'Figtree','Segoe UI',sans-serif;color:#2a1710;cursor:pointer}
.bai-seg button.on{background:#fff;box-shadow:0 1px 2px rgba(0,0,0,.12)}
.bai-talk{margin-left:auto;border:1px solid #96806f;background:#fff;border-radius:14px;padding:4px 11px;font:500 12px 'Figtree','Segoe UI',sans-serif;color:#2a1710;cursor:pointer}
.bai-talk.on{background:#34c759;border-color:#34c759;color:#fff}
.bai-msg .bai-src{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:8px;padding-top:8px;border-top:1px solid #f0f0f3;font-size:12px;color:#54392c}
.bai-src button{background:#fff;color:#2a1710;border:1px solid #96806f;border-radius:7px;padding:4px 10px;font:500 12px 'Figtree','Segoe UI',sans-serif;cursor:pointer}
.bai-src button:disabled{opacity:.5}
.bai-doing{display:block;font-size:12px;color:#54392c}
.bai-note{font-size:12px;color:#6a5145;text-align:center;padding:4px 0 10px}
.bai-inline{height:calc(100vh - 210px);min-height:520px;max-width:980px;margin:0 auto;border-radius:16px;overflow:hidden;background:#e9e4de;box-shadow:0 1px 2px rgba(0,0,0,.04),0 3px 12px rgba(0,0,0,.05);border:1px solid rgba(0,0,0,.06)}
@media(max-width:760px){
  .bai-drawer{width:100vw;border-left:none}
  .bai-fab{right:14px;bottom:calc(14px + env(safe-area-inset-bottom));height:44px;padding:0 14px}
  .bai-fab .lb{display:none}.bai-fab .st{font-size:19px}
  .bai-in{font-size:16px}
  .bai-inline{height:calc(100vh - 170px);min-height:420px;border-radius:12px}
}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  /* ───────── state ───────── */
  let CFG = null, node = null, drawer = null, inlineHost = null;
  let history = [];             // {role, content}
  let busy = false, speakOn = false, talkMode = false, lang = 'en-IN';
  try { lang = localStorage.getItem('bai_lang') || 'en-IN'; speakOn = localStorage.getItem('bai_speak') === '1'; } catch (e) { }
  const histKey = () => 'bai_hist_' + location.pathname.split('/').pop();

  const token = () => { try { return sessionStorage.getItem(TOKEN_KEY) || ''; } catch (e) { return ''; } };

  async function relay(body) {
    if (!AI_RELAY) throw new Error('The AI connection is not set up yet.');
    const t = token(); if (!t) throw new Error('Please sign out and sign in to the portal again to use AI.');
    const r = await fetch(AI_RELAY, { method: 'POST', body: JSON.stringify(Object.assign({ token: t }, body)) });
    const j = await r.json();
    if (j.status !== 'ok') { const e = new Error(j.message || 'AI request failed'); e.fromRelay = true; throw e; }
    return j;
  }

  /* ───────── tiny markdown ───────── */
  function md(src) {
    const lines = String(src || '').replace(/\r/g, '').split('\n'); let h = '', list = null, i = 0;
    const inl = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/(^|[^*])\*(?!\s)(.+?)\*(?!\*)/g, '$1<i>$2</i>').replace(/`([^`]+)`/g, '<code>$1</code>');
    const close = () => { if (list) { h += '</' + list + '>'; list = null; } };
    while (i < lines.length) {
      const l = lines[i];
      if (/^\s*\|.*\|\s*$/.test(l) && i + 1 < lines.length && /^\s*\|[\s:|-]+\|\s*$/.test(lines[i + 1])) {
        close(); const cells = x => x.trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim());
        h += '<table><thead><tr>' + cells(l).map(c => '<th>' + inl(c) + '</th>').join('') + '</tr></thead><tbody>'; i += 2;
        while (i < lines.length && /^\s*\|.*\|\s*$/.test(lines[i])) { h += '<tr>' + cells(lines[i]).map(c => '<td>' + inl(c) + '</td>').join('') + '</tr>'; i++; }
        h += '</tbody></table>'; continue;
      }
      let m;
      if ((m = l.match(/^\s*#{1,4}\s+(.*)/))) { close(); h += '<h4>' + inl(m[1]) + '</h4>'; }
      else if ((m = l.match(/^\s*[-*•]\s+(.*)/))) { if (list !== 'ul') { close(); h += '<ul>'; list = 'ul'; } h += '<li>' + inl(m[1]) + '</li>'; }
      else if ((m = l.match(/^\s*\d+[.)]\s+(.*)/))) { if (list !== 'ol') { close(); h += '<ol>'; list = 'ol'; } h += '<li>' + inl(m[1]) + '</li>'; }
      else if (!l.trim()) close();
      else { close(); h += '<p>' + inl(l) + '</p>'; }
      i++;
    }
    close(); return h;
  }

  /* ───────── what the AI is told ───────── */
  function pageContext() {
    let base = '';
    if (CFG.context) { try { base = String(CFG.context() || ''); } catch (e) { base = ''; } }
    if (CFG.context && !CFG.withScreen) return base;
    let scr = visibleTables().length ? defaultContext() : (SNAP ? SNAP.text : '');
    return (base ? base + '\n\n' : '') + (scr ? 'WHAT IS ON SCREEN:\n' + scr : '');
  }
  /* last report view seen before the user moved to the AI tab */
  let SNAP = null;
  function snapshot() { if (visibleTables().length || document.querySelector('.kpi')) SNAP = { text: defaultContext(), ins: domInsights() }; }
  function visibleTables() { return [...document.querySelectorAll('table')].filter(t => t.offsetParent && !t.closest('.bai') && t.tBodies.length && t.tBodies[0].rows.length); }

  /* automatic insights read from the tables on screen (any report) */
  function num(txt) {
    let t = String(txt || '').replace(/[↕▲▼₹,\s]/g, '').replace(/^rs\.?/i, ''); if (!t || /^[-–—]+$/.test(t)) return null;
    let neg = /^\(.*\)$/.test(t); t = t.replace(/^\(|\)$/g, '');
    const m = t.match(/^([-+]?\d*\.?\d+)(cr|l|lac|lakh|k|%)?$/i); if (!m) return null;
    let v = parseFloat(m[1]); const u = (m[2] || '').toLowerCase();
    if (u === 'cr') v *= 1e7; else if (u.startsWith('l')) v *= 1e5; else if (u === 'k') v *= 1e3;
    return neg ? -v : v;
  }
  const isTot = r => /\b(tot|total|grand|subtotal|gtot)\b/i.test(r.className) || /total|^ttl/i.test((r.cells[0] && r.cells[0].innerText || '').trim());
  function domInsights() {
    const out = [], tables = visibleTables().slice(0, 3);
    tables.forEach(t => {
      const hr = t.tHead ? t.tHead.rows[t.tHead.rows.length - 1] : null; if (!hr) return;
      const heads = [...hr.cells].map(c => c.innerText.replace(/[↕▲▼]/g, '').trim());
      const rows = [...t.tBodies[0].rows].filter(r => r.cells.length === heads.length && !isTot(r) && r.offsetParent);
      if (rows.length < 3) return;
      const numCols = heads.map((h, i) => i > 0 && rows.filter(r => num(r.cells[i].innerText) != null).length >= rows.length * 0.6);
      let vc = heads.findIndex((h, i) => numCols[i] && /total|net|nsv|value|amount|otb|cost|sale/i.test(h));
      if (vc < 0) for (let i = heads.length - 1; i > 0; i--) if (numCols[i]) { vc = i; break; }
      if (vc < 0) return;
      const label = r => (r.cells[0].innerText || '').trim().replace(/^[+−–-]\s*/, '').slice(0, 40);
      const vals = rows.map(r => ({ l: label(r), v: num(r.cells[vc].innerText) || 0, r }));
      const tot = vals.reduce((a, x) => a + Math.max(0, x.v), 0);
      const top = [...vals].sort((a, b) => b.v - a.v).slice(0, 3).filter(x => x.v > 0);
      if (top.length && tot > 0) {
        const sh = Math.round(top.reduce((a, x) => a + x.v, 0) / tot * 100);
        out.push({ t: 'info', html: '<b>' + esc(heads[0] || 'Top') + ' by ' + esc(heads[vc]) + ':</b> ' + top.map(x => esc(x.l) + ' (' + Math.round(x.v / tot * 100) + '%)').join(', ') + (top.length === 3 ? ' — top 3 = ' + sh + '%' : '') + '.' });
      }
      heads.forEach((h, i) => {
        if (!numCols[i] || !/otb|gap|var|growth|%|vs|diff|bal|cover/i.test(h)) return;
        const neg = rows.map(r => ({ l: label(r), v: num(r.cells[i].innerText), s: r.cells[i].innerText.trim() })).filter(x => x.v != null && x.v < 0);
        if (neg.length) { const w = neg.sort((a, b) => a.v - b.v)[0];
          out.push({ t: 'warn', html: '<b>' + neg.length + ' negative in ' + esc(h) + '</b> — lowest: ' + esc(w.l) + ' (' + esc(w.s) + ').' }); }
      });
      const per = heads.map((h, i) => numCols[i] && /^(fy\s*)?\d{2}(-|–)\d{2}$|^fy|^(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)|^q[1-4]/i.test(h) ? i : -1).filter(i => i > 0);
      if (per.length >= 2) {
        const a = per[per.length - 2], b = per[per.length - 1];
        const ch = rows.map(r => { const x = num(r.cells[a].innerText) || 0, y = num(r.cells[b].innerText) || 0; return { l: label(r), d: y - x, p: x ? (y - x) / x * 100 : null }; }).filter(x => x.d);
        if (ch.length) { ch.sort((p, q) => p.d - q.d); const dn = ch[0], up = ch[ch.length - 1];
          if (dn.d < 0) out.push({ t: 'watch', html: '<b>Biggest drop ' + esc(heads[a]) + ' → ' + esc(heads[b]) + ':</b> ' + esc(dn.l) + (dn.p != null ? ' (' + Math.round(dn.p) + '%)' : '') + '.' });
          if (up.d > 0) out.push({ t: 'good', html: '<b>Biggest rise:</b> ' + esc(up.l) + (up.p != null ? ' (+' + Math.round(up.p) + '%)' : '') + '.' }); }
      }
    });
    return out.slice(0, 7);
  }
  function defaultContext() {   // KPI cards + filters + every visible table on screen
    const root = $(CFG.root || 'main, .main, .content, body'); let out = [];
    const tab = document.querySelector('.tab.active, .navbtn.active, .page-tabs .on, .tabs .active');
    if (tab) out.push('Current view: ' + tab.textContent.trim());
    const f = [...root.querySelectorAll('select')].filter(s => s.offsetParent && s.selectedIndex > 0).map(s => s.options[s.selectedIndex].text);
    if (f.length) out.push('Filters applied: ' + f.join(', '));
    const k = [...root.querySelectorAll('.kpi')].filter(x => x.offsetParent).map(x => x.innerText.replace(/\s*\n\s*/g, ': '));
    if (k.length) out.push('Key figures:\n' + k.join('\n'));
    [...root.querySelectorAll('table')].filter(t => t.offsetParent && !t.closest('.bai')).forEach((t, n) => {
      const rows = [...t.rows].map(r => [...r.cells].map(c => c.innerText.replace(/[\n\t]+/g, ' ').replace(/[↕▲▼]/g, '').trim()).join('\t'));
      out.push('Table ' + (n + 1) + ':\n' + rows.join('\n'));
    });
    return out.join('\n\n').slice(0, 60000);
  }
  function system(voice) {
    return 'You are the AI assistant inside the Brand Concepts Limited internal portal (company: Brand Concepts Limited, a licensed fashion accessories company in India — luggage, bags, wallets, belts). ' +
      'You help staff read reports, understand report formats and data sheets, and analyse the numbers.\n' +
      'Currently open: ' + CFG.report + '.\n\n' + (CFG.about ? 'ABOUT THIS PAGE:\n' + CFG.about + '\n\n' : '') +
      'DATA ON SCREEN RIGHT NOW (this is live data; base numeric answers only on it — never invent figures; say when something is not in the data):\n' + pageContext() + '\n\n' +
      'Rules: Indian number format (lakh/crore, 1,23,456). Be specific: name orders, styles, brands, customers with their numbers. ' +
      'Reply in the language the user writes or speaks in: Hindi (Devanagari) for Hindi, English for English, natural Hinglish if they mix. ' +
      'You cannot change any report data; if asked, explain who updates which sheet. ' +
      (voice ? 'This is a VOICE conversation: answer in 2–4 short spoken sentences, no tables, no bullet symbols, no markdown.' : 'Use short headings and bullets; keep answers compact.');
  }

  /* ───────── UI ───────── */
  const ICON_MIC = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>';
  const ICON_SPK = on => on ? '🔊' : '🔈';

  function build() {
    node = document.createElement('div'); node.className = 'bai';
    node.innerHTML = `
<div class="bai-hd" data-winbar><span class="bai-win">${WIN.bar('BCLAI.close()')}</span><div class="t"><b>Assistant</b><span>${esc(CFG.report)}</span></div>
  <button class="bai-ib bai-spk" title="Read answers aloud">${ICON_SPK(speakOn)}</button>
  <button class="bai-ib bai-clr" title="New conversation">↺</button>
  <button class="bai-ib bai-x" title="Close">✕</button></div>
<div class="bai-body"></div>
<div class="bai-ft">
  <div class="bai-row"><textarea class="bai-in" rows="1" placeholder="Ask anything… (English / हिन्दी)"></textarea>
    <button class="bai-mic" title="Speak">${ICON_MIC}</button><button class="bai-send" title="Send">↑</button></div>
  <div class="bai-opts">Voice <span class="bai-seg"><button data-l="en-IN">English</button><button data-l="hi-IN">हिन्दी</button></span>
    <button class="bai-talk" title="Hands-free conversation">Talk</button></div>
</div>`;
    const inp = $('.bai-in', node);
    inp.addEventListener('input', () => { inp.style.height = 'auto'; inp.style.height = Math.min(inp.scrollHeight, 120) + 'px'; });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } });
    $('.bai-send', node).onclick = () => send();
    $('.bai-mic', node).onclick = () => listen(false);
    $('.bai-talk', node).onclick = () => { talkMode = !talkMode; $('.bai-talk', node).classList.toggle('on', talkMode); if (talkMode) { setSpeak(true); listen(true); } else stopVoice(); };
    $('.bai-spk', node).onclick = () => setSpeak(!speakOn);
    $('.bai-clr', node).onclick = () => { history = []; save(); stopVoice(); renderBody(); };
    $('.bai-x', node).onclick = () => close();
    node.querySelectorAll('.bai-seg button').forEach(b => b.onclick = () => { lang = b.dataset.l; try { localStorage.setItem('bai_lang', lang); } catch (e) { } paintLang(); });
    paintLang();
    if (!(window.SpeechRecognition || window.webkitSpeechRecognition)) { $('.bai-mic', node).style.display = 'none'; $('.bai-talk', node).style.display = 'none'; }
  }
  function paintLang() { node.querySelectorAll('.bai-seg button').forEach(b => b.classList.toggle('on', b.dataset.l === lang)); }
  function setSpeak(v) { speakOn = v; try { localStorage.setItem('bai_speak', v ? '1' : '0'); } catch (e) { } $('.bai-spk', node).innerHTML = ICON_SPK(v); $('.bai-spk', node).classList.toggle('on', v); if (!v) speechSynthesis && speechSynthesis.cancel(); }

  let insCache = null;
  async function renderBody() {
    const body = $('.bai-body', node); let h = '';
    h += '<div class="bai-card"><h4>' + (CFG.portal ? 'Your tasks' : 'Insights') + '</h4><div class="bai-insw"><div class="bai-typing"><i></i><i></i><i></i></div></div>' +
      (CFG.portal ? '' : '<div class="bai-acts"><button class="bai-btn bai-an">✨ Analyse with AI</button></div>') + '</div>';
    if (!history.length) {
      h += '<div class="bai-sug">' + (CFG.suggest || []).map(s => '<button>' + esc(s) + '</button>').join('') + '</div>';
    }
    history.forEach(m => { h += msgHtml(m.role === 'user' ? 'u' : 'a', m.shown || m.content); });
    body.innerHTML = h;
    const els = body.querySelectorAll('.bai-msg'); history.forEach((m, i) => addSource(els[i], i));
    body.querySelectorAll('.bai-sug button').forEach(b => b.onclick = () => send(b.textContent));
    const an = $('.bai-an', body); if (an) an.onclick = analyse;
    body.scrollTop = body.scrollHeight;
    fillInsights();
  }
  async function fillInsights() {
    const w = $('.bai-insw', node); if (!w) return;
    try {
      let list = CFG.insights ? await CFG.insights() : (visibleTables().length ? domInsights() : (SNAP ? SNAP.ins : []));
      if (!list || !list.length) { w.innerHTML = '<div style="color:#6a5145;font-size:13px">' + (CFG.portal ? 'No open tasks.' : 'Nothing stands out right now.') + '</div>'; return; }
      w.innerHTML = '<ul class="bai-ins">' + list.slice(0, 8).map(x => '<li><span class="bai-dot ' + (x.t || 'info') + '"></span><span>' + (x.html || esc(x.text)) + '</span></li>').join('') + '</ul>';
    } catch (e) { w.innerHTML = '<div style="color:#6a5145;font-size:13px">' + esc(e.message) + '</div>'; }
  }
  const msgHtml = (k, text) => '<div class="bai-msg ' + k + '"><div class="b">' + (k === 'u' ? esc(text) : md(text)) + '</div></div>';
  function addMsg(k, text) {
    const body = $('.bai-body', node); const s = $('.bai-sug', body); if (s) s.remove();
    body.insertAdjacentHTML('beforeend', msgHtml(k, text)); body.scrollTop = body.scrollHeight;
  }
  function save() { try { sessionStorage.setItem(histKey(), JSON.stringify(history.slice(-30))); } catch (e) { } }

  /* ───────── answers from the page's full data (CFG.data) ───────── */
  const STEPS = 8;               // most rounds of tables for one question
  const PRICE = { input_tokens: 2, cache_creation_input_tokens: 2.5, cache_read_input_tokens: 0.1, output_tokens: 10 };   // Claude Sonnet 5.5, US$ per million tokens
  async function askData(voice, onStep) {
    // earlier questions go as plain text; the tables of this question are added after them
    let past = history.slice(-9).map(m => ({ role: m.role, content: m.content }));
    while (past.length && past[0].role !== 'user') past.shift();
    past[past.length - 1] = { role: 'user', content: CFG.data.context(voice) + '\n' + past[past.length - 1].content };
    const messages = past, tools = CFG.data.tools(), sys = CFG.data.system(CFG.about), calls = []; let cost = 0;
    for (let i = 0; i < STEPS; i++) {
      const j = await relay({ action: 'dataChat', system: sys, tools: tools, messages: messages, last: i === STEPS - 1 });
      const u = j.usage || {}; for (const k in PRICE) cost += (u[k] || 0) * PRICE[k] / 1e6;
      if (j.stop_reason !== 'tool_use') {
        const text = j.content.filter(b => b.type === 'text').map(b => b.text).join('\n').trim();
        if (j.stop_reason === 'refusal') throw new Error('The AI would not answer this one. Please ask it another way.');
        if (!text) throw new Error('The AI did not finish the answer. Please ask again, or ask for less at once.');
        return { text: text + (j.stop_reason === 'max_tokens' ? '\n\n(The answer was cut short. Ask for less at once.)' : ''), calls, cost };
      }
      messages.push({ role: 'assistant', content: j.content });   // sent back unchanged, thinking blocks included
      const results = [];
      for (const b of j.content.filter(b => b.type === 'tool_use')) {
        onStep(CFG.data.doing(b.name, b.input)); await new Promise(r => setTimeout(r, 30));
        try { results.push({ type: 'tool_result', tool_use_id: b.id, content: await CFG.data.run(b.name, b.input) }); calls.push({ name: b.name, input: b.input }); }
        catch (e) { results.push({ type: 'tool_result', tool_use_id: b.id, is_error: true, content: String(e.message || e) }); }
      }
      messages.push({ role: 'user', content: results }); onStep('Writing the answer');
    }
    throw new Error('This needs too many steps. Please ask a narrower question.');
  }
  // under an answer from the full data: Excel of the tables behind it, and what the question cost
  function addSource(el, i) {
    const m = history[i]; if (!el || !m || m.cost == null) return;
    const w = document.createElement('div'); w.className = 'bai-src';
    if (m.calls && m.calls.some(c => c.name === 'sales_table')) {
      const b = document.createElement('button'); b.textContent = '⬇ Excel'; b.title = 'This answer and the full tables behind it';
      b.onclick = async () => { b.disabled = true; await new Promise(r => setTimeout(r, 30));
        try { const q = history[history.indexOf(m) - 1]; await CFG.data.excel(q ? q.shown || q.content : '', m.content, m.calls); } catch (e) { addMsg('e', 'Excel not made: ' + e.message); } b.disabled = false; };
      w.appendChild(b);
    }
    const s = document.createElement('span'); s.textContent = 'AI cost about $' + m.cost.toFixed(m.cost < 0.1 ? 3 : 2); w.appendChild(s);
    $('.b', el).appendChild(w);
  }

  async function ask(userText, shown, voice, screenOnly) {
    if (busy) return; busy = true; $('.bai-send', node).disabled = true;
    history.push({ role: 'user', content: userText, shown: shown || userText }); addMsg('u', shown || userText); save();
    const body = $('.bai-body', node); body.insertAdjacentHTML('beforeend', '<div class="bai-msg a bai-wait"><div class="b"><span class="bai-typing"><i></i><i></i><i></i></span></div></div>'); body.scrollTop = body.scrollHeight;
    try {
      let r = null;
      if (CFG.data && !screenOnly) {
        try { r = await askData(voice, t => { const d = $('.bai-wait .b', node); if (!d) return; let s = $('.bai-doing', d); if (!s) { s = document.createElement('span'); s.className = 'bai-doing'; d.appendChild(s); } s.textContent = t + '…'; }); }
        catch (e) { if (!(e.fromRelay && e.message === 'Unknown action')) throw e; }   // relay not updated yet: answer from the screen as before
      }
      if (r) {
        $('.bai-wait', node) && $('.bai-wait', node).remove();
        history.push({ role: 'assistant', content: r.text, calls: r.calls, cost: r.cost }); save(); addMsg('a', r.text);
        addSource([...node.querySelectorAll('.bai-msg.a')].pop(), history.length - 1);
        if (speakOn || voice) speak(r.text, () => { if (talkMode) listen(true); });
        return;
      }
      const j = await relay({ action: 'chat', system: system(voice), tasks: !!CFG.tasks, max_tokens: voice ? 500 : 1800,
        messages: history.map(m => ({ role: m.role, content: m.content })) });
      $('.bai-wait', node) && $('.bai-wait', node).remove();
      history.push({ role: 'assistant', content: j.text }); save(); addMsg('a', j.text);
      if (CFG.tasks) fillInsights();
      if (speakOn || voice) speak(j.text, () => { if (talkMode) listen(true); });
    } catch (e) {
      $('.bai-wait', node) && $('.bai-wait', node).remove(); history.pop(); save(); addMsg('e', e.message);
      if (talkMode) { talkMode = false; $('.bai-talk', node).classList.remove('on'); }
    } finally { busy = false; $('.bai-send', node).disabled = false; }
  }
  function send(text, voice) {
    const inp = $('.bai-in', node); const t = (text != null ? text : inp.value).trim(); if (!t) return;
    inp.value = ''; inp.style.height = 'auto'; ask(t, null, voice);
  }
  function analyse() {
    const q = CFG.analysePrompt || ('Analyse the data on screen for ' + CFG.report + '. Give: 1) a 2-line summary, 2) the main issues or risks with numbers, 3) what is going well, 4) 3–5 specific actions with owners where obvious. Be concise.');
    ask(q, '✨ Analyse this ' + (CFG.viewName ? CFG.viewName() : 'report'), false, true);
  }

  /* ───────── voice ───────── */
  let rec = null;
  function listen(voice) {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition; if (!SR) return;
    if (rec) { rec.stop(); return; }
    speechSynthesis && speechSynthesis.cancel();
    rec = new SR(); rec.lang = lang; rec.interimResults = true; rec.continuous = false;
    const inp = $('.bai-in', node), mic = $('.bai-mic', node); let final = '';
    mic.classList.add('rec'); inp.placeholder = lang === 'hi-IN' ? 'बोलिए…' : 'Listening…';
    rec.onresult = e => { let t = ''; for (const r of e.results) t += r[0].transcript; inp.value = t; if (e.results[e.results.length - 1].isFinal) final = t; };
    rec.onerror = e => { if (e.error === 'not-allowed') addMsg('e', 'Microphone permission is blocked. Allow the microphone for this site in the browser.'); };
    rec.onend = () => { mic.classList.remove('rec'); inp.placeholder = 'Ask anything… (English / हिन्दी)'; rec = null;
      const t = (final || inp.value).trim();
      if (t) send(t, voice || talkMode); else if (talkMode) { talkMode = false; $('.bai-talk', node).classList.remove('on'); } };
    rec.start();
  }
  function plain(t) { return String(t).replace(/\|/g, ' ').replace(/[#*_`>]/g, '').replace(/^\s*[-•]\s+/gm, '').replace(/\n+/g, '. ').slice(0, 1500); }
  function speak(text, done) {
    if (!window.speechSynthesis) { done && done(); return; }
    speechSynthesis.cancel();
    const hi = /[ऀ-ॿ]/.test(text), want = hi ? 'hi' : 'en';
    const u = new SpeechSynthesisUtterance(plain(text)); u.lang = hi ? 'hi-IN' : 'en-IN'; u.rate = 1.02;
    const vs = speechSynthesis.getVoices();
    u.voice = vs.find(v => v.lang === u.lang) || vs.find(v => v.lang.startsWith(want)) || null;
    u.onend = () => done && done(); u.onerror = () => done && done();
    speechSynthesis.speak(u);
  }
  function stopVoice() { talkMode = false; if (rec) { rec.onend = null; rec.stop(); rec = null; } $('.bai-mic', node).classList.remove('rec'); $('.bai-talk', node).classList.remove('on'); window.speechSynthesis && speechSynthesis.cancel(); }

  /* ───────── placement: drawer or a report tab ───────── */
  function ensureDrawer() {
    if (drawer) return;
    drawer = document.createElement('div');
    drawer.innerHTML = '<div class="bai-ov"></div><div class="bai-drawer" data-win></div>';
    document.body.appendChild(drawer);
    $('.bai-ov', drawer).onclick = close;
  }
  function open() {
    snapshot(); ensureDrawer(); $('.bai-drawer', drawer).appendChild(node); $('.bai-x', node).style.display = '';
    drawer.classList.add('bai-open'); renderBody(); setTimeout(() => $('.bai-in', node).focus(), 50);
  }
  function close() { if (drawer) { drawer.classList.remove('bai-open'); WIN.reset($('.bai-drawer', drawer)); } stopVoice(); }
  function mountTab(el) {
    if (!node) return; close(); inlineHost = el; el.innerHTML = '<div class="bai-inline"></div>';
    $('.bai-inline', el).appendChild(node); $('.bai-x', node).style.display = 'none'; renderBody();
  }

  function register(cfg) {
    CFG = cfg; try { history = JSON.parse(sessionStorage.getItem(histKey()) || '[]'); } catch (e) { history = []; }
    build();
    if (!cfg.noFab) {
      const b = document.createElement('button'); b.className = 'bai-fab'; b.innerHTML = '<span class="st">✨</span><span class="lb">Ask AI</span>';
      b.onclick = open; document.body.appendChild(b); BCLAI.fab = b;
    }
  }
  // a person's access is kept from the sign-in; ask the relay for it on every opening, so a tab or report given (or taken away) in Admin
  // shows without signing in again (Sumit, 2027-01-02). Every page loads this file. No answer or an old sign-in = nothing changes
  (function freshAccess() {
    let u = null; try { u = JSON.parse(sessionStorage.getItem('bcl_user') || 'null'); } catch (e) { }
    if (!u || !token()) return;
    fetch(AI_RELAY, { method: 'POST', body: JSON.stringify({ action: 'me', token: token() }) }).then(r => r.json()).then(j => {
      const n = j && j.status === 'ok' && j.user; if (!n || !token()) return;
      const f = { name: n.name, username: n.username, dept: n.dept, level: n.level, tools: n.tools || '', isAdmin: n.level === 'L1', owner: !!n.owner };
      if (String(u.username).toLowerCase() !== String(f.username).toLowerCase() || !Object.keys(f).some(k => (u[k] || '') !== (f[k] || ''))) return;
      sessionStorage.setItem('bcl_user', JSON.stringify(f)); location.reload();
    }).catch(() => { });
  })();
  window.BCLAI = { register, open, close, mountTab, snapshot, autoInsights: () => domInsights(), screenText: () => defaultContext(), relay, refreshInsights: () => node && fillInsights(), relayUrl: AI_RELAY, md };
})();
