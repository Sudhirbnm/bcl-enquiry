/* Ganak: Secondary Sale › Remarks (Sumit, 2026-12-28, phase one: only the portal owner's login sees it).
   · Event diary: what happened at a store, a party or a whole brand (atrium, offer, renovation…). It comes back beside the same week next year.
   · Weekly remark: open text, no list of reasons (Sumit: "I don't want to give them a perception from myself"). One line = store + brand +
     dept, with SLG split into Belts / Wallets / Other SLG as in the WPR. Compulsory when the week is 20% or more up or down on last year;
     lines with a very small sale are left out.
   · Who fills: from the Location Master line, the Team Leader, or the ASM where there is no Team Leader.
   · Check mark: the relay's AI only lists what a remark claims; every figure is looked up here, in the stock and sale files.
   Uses the page's own data, week calendar and filters (secondary-sale.html). Events and remarks live behind the AI relay (actions notes,
   saveEvent, saveRemark, remarkClaims, saveNoteRules), so the storage can move without a change here. */
const REM = (function () {
  const ON = () => OWNER;                     // who sees remarks and note marks; open it here and in the relay's notesUser() when the team starts
  const DAY = 864e5;
  const TYPES = ['Atrium / promotion area', 'Offer', 'Extra space', 'Bulk order', 'Store renovation', 'Staff gap', 'Mall issue', 'Other'];
  const MARK = { match: ['✓', 'Matches', 'rm-ok'], no: ['✗', 'Doesn’t match', 'rm-no'], cant: ['?', 'Can’t be checked', 'rm-q'] };
  let D = null, loading = null, err = '';                                    // D: {events, remarks, rules}
  let TAB = 'weeks', W1 = null, NW = 4, WHO = '', SHOW = 'all', LIM = 100;   // tab, latest week shown, how many weeks, person, rows
  let IDX = null, STORES = new Set(), AGG = {}, AGK = '', FACT = null, LOCF = null, EDIT = null, OPENRULES = false, HIST = null;
  const DRAFT = new Map(), BUSY = new Set(), FAILED = new Map();

  const css = document.createElement('style');
  css.textContent = `
.rm-seg{display:flex;gap:6px;flex-wrap:wrap;align-items:center}
.rm-bar{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin:4px 0 12px;font-size:12px;color:var(--muted)}
.rm-bar select,.rm-bar input,.rm-form input,.rm-form select,.rm-form textarea{font:inherit;font-size:13px;color:var(--text);padding:5px 8px;border:1px solid var(--bd2);border-radius:7px;background:#fff}
.rm-w{white-space:normal!important;min-width:190px;max-width:300px;text-align:left!important;vertical-align:top;font-weight:400}
.rm-w .rm-g{font-weight:600}.rm-w .rm-f{color:var(--muted);font-size:11px;margin-left:5px}
.rm-t{white-space:pre-wrap;overflow-wrap:anywhere;margin-top:3px;font-size:12.5px;line-height:1.4}
.rm-m{display:inline-block;font-size:11px;font-weight:600;border-radius:9px;padding:1px 7px;margin-top:3px;border:1px solid transparent}
.rm-ok{background:#d3efda;color:#14602a;border-color:#8fcf9f}.rm-no{background:#fbd5d5;color:#9c0f0f;border-color:#ee9a9a}.rm-q{background:#e2e3e8;color:#3a3a3c;border-color:#b9bac2}.rm-due{background:#ffe3b0;color:#7a4300;border-color:#e5b45e}
.rm-ev{font-size:11.5px;margin-top:3px;color:#1d4f91;white-space:normal}
.rm-c{margin:4px 0 0;padding:0;list-style:none;font-size:12px;line-height:1.45}.rm-c li{margin-top:3px}
.rm-ta{width:100%;min-width:230px;min-height:56px;font:inherit;font-size:13px;padding:6px 8px;border:1px solid var(--bd2);border-radius:7px;resize:vertical;color:var(--text);background:#fff}
.rm-form{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px;align-items:end}
.rm-form label{display:flex;flex-direction:column;gap:3px;font-size:11px;font-weight:600;color:var(--muted)}.rm-form .wide{grid-column:1/-1}
.rm-note{border:0;background:none;cursor:pointer;font-size:13px;padding:0 3px;margin-left:4px;line-height:1;vertical-align:baseline}
#rmTip{position:fixed;z-index:400;display:none;pointer-events:none;width:min(420px,calc(100vw - 16px));max-height:calc(100vh - 16px);overflow:hidden;background:#fff;color:var(--text);border:1px solid var(--bd2);border-radius:10px;box-shadow:0 8px 28px rgba(0,0,0,.28);padding:10px 12px;font-size:12.5px;line-height:1.4;text-align:left}
.rm-th{font-weight:600;margin-bottom:2px}.rm-tw{border-top:1px solid var(--bd2);padding-top:6px;margin-top:6px}.rm-tr{margin-top:4px}
.rm-err{color:var(--red);font-size:12px}
#remTbl td,#remFill td{vertical-align:top}#remTbl .rm-s{white-space:normal;min-width:170px;max-width:260px;text-align:left}
@media(max-width:760px){#remFill,#remFill tbody,#remFill tr,#remFill td{display:block;width:auto!important;max-width:none!important;position:static!important;text-align:left!important}#remFill thead{display:none}
  #remFill tr{border-bottom:2px solid var(--bd2);padding:8px 0}#remFill td{border:0;padding:3px 4px}#remFill td[data-l]::before{content:attr(data-l) ': ';color:var(--muted);font-size:12px}#remFill .rm-w{min-width:0}}`;
  document.head.appendChild(css);

  /* ───────── storage: the only place that talks to the relay ───────── */
  const call = body => BCLAI.relay(body);
  const rKey = r => [r.fy, r.week, r.party, r.loc, r.brand, r.dept, r.cat].join('\t');
  function index() {
    IDX = new Map(); STORES = new Set();
    D.remarks.forEach(r => { if (typeof r.check === 'string') { try { r.check = JSON.parse(r.check || '[]'); } catch (e) { r.check = []; } } IDX.set(rKey(r), r); STORES.add(r.party + '\t' + r.loc); });
    D.events.forEach(e => { if (e.loc) STORES.add(e.party + '\t' + e.loc); });
  }
  function load(again) {
    if (!ON() || (D && !again) || loading || (err && !again)) return;
    err = '';
    loading = call({ action: 'notes' }).then(j => { D = { events: j.events, remarks: j.remarks, rules: j.rules }; index(); })
      .catch(e => { err = e.message || 'The remarks could not be loaded'; })
      .then(() => {
        loading = null; if (TIPAT) tipShow(TIPAT); if (PAGE !== 'card' || HOME) return;
        const open = document.getElementById('md').classList.contains('on');
        if (open && STORELIST) lsRedraw(); else if (!open) render();
      });
  }

  /* ───────── lines, weeks and figures ───────── */
  const grp = m => m[1] !== 'SLG' ? '' : /BELT/i.test(m[5]) ? 'Belts' : /WALLET/i.test(m[5]) ? 'Wallets' : 'Other SLG';
  const lKey = (party, loc, m) => [party, loc || '', m[0] || '—', m[1] || '—', grp(m)].join('\t');
  const lineOf = k => { const [party, loc, brand, dept, cat] = k.split('\t'); return { k, party, loc, brand, dept, cat }; };
  const lName = l => l.dept + (l.cat ? ' · ' + l.cat : '');
  const master = l => { if (!LOCF || LOCF.lm !== LOCM) LOCF = { lm: LOCM, f: ENGINE.locLineFn(LOCM) }; return LOCF.f(l.party, l.loc, l.brand, l.dept, l.cat); };
  const K = () => wkCal(FY);
  const lastWeek = () => { const k = K(), i = k.idxOf(UPTO[FY]), w = k.wkOf(i); return k.end(w) <= i ? w : w - 1 || 1; };   // the latest full week
  function week(w) {
    const key = JSON.stringify([FY, BRAND, EBO, UPTO[FY], SUM[FY].length, (SUM[lyFY()] || []).length, ...['fParty', 'fBrand', 'fDept', 'fCat', 'fDisc', 'fBase', 'fMonth', 'fLines', 'fStype', 'fLoc'].map(id => MS[id] ? [...MS[id].sel] : 0)]);
    if (key !== AGK) { AGG = {}; AGK = key; }
    if (AGG[w]) return AGG[w];
    const P = wkPeriods(w), M = new Map(), at = k => { let o = M.get(k); if (!o) { o = { n: 0, l: 0, nd: null, ld: null }; M.set(k, o); } return o; };
    [['cy', 'n', 'nd'], ['ly', 'l', 'ld']].forEach(([p, f, d]) => {
      const x = P[p]; if (!x || !SUM[x.fy]) return;
      wkAgg(x, x.a, x.b, (m, r) => [m ? lKey(r[0], r[5], m) : '', '']).forEach(s => { if (!s.code) return; const o = at(s.code); o[f] = s.nsv; o[d] = ENGINE.disc(s); });
    });
    return AGG[w] = { P, M };
  }
  const gr = o => o && o.l > 0 ? o.n / o.l - 1 : null;
  // compulsory: LY had a sale, the bigger of the two weeks is not very small, and the change is pct % or more either way
  const due = (o, w) => { const g = gr(o), r = D.rules; return g != null && w <= lastWeek() && Math.max(o.n, o.l) * 1e5 >= r.min && Math.abs(g) * 100 >= r.pct - 1e-6; };
  // an old email remark can be one for belts and wallets together: it shows on both lines until one of them gets its own
  const BOTH = 'Belts + Wallets';
  const remarkOf = (l, w, fy) => { const k = [fy || FY, w, l.party, l.loc, l.brand, l.dept].join('\t') + '\t'; return IDX.get(k + l.cat) || (l.cat === 'Belts' || l.cat === 'Wallets' ? IDX.get(k + BOTH) : undefined); };
  function lines(ws) {
    const S = new Map();
    ws.forEach(w => week(w).M.forEach((o, k) => { let l = S.get(k); if (!l) { l = lineOf(k); l.m = master(l); l.w = {}; S.set(k, l); } l.w[w] = o; }));
    return [...S.values()];
  }

  /* ───────── events ───────── */
  const dt = s => Date.parse(s), fd = s => ENGINE.fmtD(dt(s)), dates = e => e.from === e.to ? fd(e.from) : fd(e.from) + ' to ' + fd(e.to);
  const hits = (e, l) => (!e.party || e.party === l.party) && (!e.loc || e.loc === l.loc) && (!e.brand || !l.brand || e.brand === l.brand) && (!e.dept || !l.dept || e.dept === l.dept);
  const evIn = (l, p) => !p ? [] : D.events.filter(e => hits(e, l) && dt(e.from) <= p.K.date(p.b).getTime() && dt(e.to) >= p.K.date(p.a).getTime());
  // the full week in both years, also when the week on screen is still running
  const full = (fy, w) => { const k = wkCal(fy); return k && w <= k.weeks ? { K: k, a: k.start(w), b: k.end(w) } : null; };
  const evHtml = (l, w) => evIn(l, full(FY, w)).map(e => `<div class="rm-ev" title="${esc(dates(e))}">📌 ${esc(e.type)}${e.note ? ': ' + esc(e.note) : ''}</div>`).join('')
    + evIn(l, full(lyFY(), w)).map(e => `<div class="rm-ev" title="${esc(dates(e))}">📌 <b>Last year:</b> ${esc(e.type)}${e.note ? ': ' + esc(e.note) : ''} (${esc(dates(e))})</div>`).join('');

  /* ───────── the figures a remark is checked against ───────── */
  // colour of an item = the first colour in its Item Master name ("BLACK+BROWN" = black); shades go to their family
  const FAM = [['black', /BLACK|\bBLK\b|\bJET\b|RAVEN/], ['navy', /NAVY/], ['tan', /\bTAN\b|COGNAC|CAMEL/], ['brown', /BROWN|CHOCO|COFFEE|MOCHA|JAVA/], ['wine', /WINE|MAROON|BURGUNDY/],
    ['pink', /PINK|BLOSSOM|BLUSH/], ['olive', /OLIVE/], ['green', /GREEN|SAGE|CACTUS|\bLIME\b/], ['red', /\bRED\b|CHERRY/], ['blue', /BLUE|\bSKY\b|TEAL|DENIM/], ['grey', /GR[EA]Y|CHARCOAL|SLATE|PEWTER/],
    ['beige', /BEIGE|CREAM|ECRU|\bSAND\b|TAUPE|NUDE|IVORY|KHAKI|STONE/], ['white', /WHITE/], ['yellow', /YELLOW|MUSTARD/], ['orange', /ORANGE|PEACH/], ['purple', /PURPLE|LILAC|LAVENDER/], ['gold', /GOLD/], ['silver', /SILVER|NICK/]];
  const FM = new Map();
  function fam(name) {
    const s = String(name || '').toUpperCase(); if (FM.has(s)) return FM.get(s);
    const a = s.split(/[+\/&,]/)[0].replace(/\d+/g, ' ').trim(), f = FAM.find(x => x[1].test(a)), v = f ? f[0] : a.toLowerCase(); FM.set(s, v); return v;
  }
  // the season now selling: Sep to Feb = FW / AW / PF of that autumn, Mar to Aug = SS of that year
  function newSeasons(t) { const d = new Date(t), m = d.getUTCMonth(), y = d.getUTCFullYear(), yy = n => String(n).slice(-2); return m >= 2 && m <= 7 ? ['SS' + yy(y)] : ['FW', 'AW', 'PF'].map(x => x + yy(m < 2 ? y - 1 : y)); }
  function facts() {
    const ly = SUM[lyFY()] || [];
    if (FACT && FACT.s === STOCK && FACT.c === SUM[FY] && FACT.l === ly.length) return FACT;
    const mp = MASTER.map, end = UPTO[FY], a = end - 55 * DAY, sea = newSeasons(end), M = new Map();
    const at = k => { let o = M.get(k); if (!o) { o = { stk: 0, s: 0, l: 0, col: {}, fresh: new Set() }; M.set(k, o); } return o; };
    const add = (o, m, f, q) => { o[f] += q; const c = fam(m[7]), x = o.col[c] || (o.col[c] = { stk: 0, s: 0, l: 0 }); x[f] += q; };
    const scan = (rows, fy) => {
      const k = wkCal(fy), t0 = k.date(0).getTime();
      rows.forEach(r => {
        const m = mp[r[1]]; if (!m) return; const t = t0 + (k.mStart[r[2]] + (r[6] || 1) - 1) * DAY;
        if (t >= a && t <= end) add(at(lKey(r[0], r[5], m)), m, 's', r[3]);
        else if (t >= a - 364 * DAY && t <= end - 364 * DAY) add(at(lKey(r[0], r[5], m)), m, 'l', r[3]);
      });
    };
    scan(SUM[FY], FY); if (ly.length) scan(ly, lyFY());
    const bp = stkPos() ? STOCK.byPos : {};
    for (const pk in bp) {
      const [party, loc] = pk.split('\t');
      for (const e in bp[pk]) { const m = mp[e], q = bp[pk][e]; if (!m) continue; const o = at(lKey(party, loc, m)); add(o, m, 'stk', q); if (q > 0 && sea.includes(String(m[8]).toUpperCase())) o.fresh.add(m[4] || m[3]); }
    }
    // this season's styles in the average store of the same grade, per brand + dept + category (stores holding stock of it)
    const G = new Map();
    M.forEach((o, k) => { if (o.stk <= 0) return; const l = lineOf(k), g = master(l).grade; if (!g) return; const x = [l.brand, l.dept, l.cat, g].join('\t'), v = G.get(x) || [0, 0]; v[0] += o.fresh.size; v[1]++; G.set(x, v); });
    return FACT = { s: STOCK, c: SUM[FY], l: ly.length, M, G, sea, end };
  }
  // average weekly sale: last 8 weeks, or the same 8 weeks last year if that is higher (a store that ran out sells little now)
  const avg = x => Math.max(x.s, x.l, 0) / 8;
  const n1 = v => v.toLocaleString('en-IN', { maximumFractionDigits: 1 }), pcs = v => fQ(Math.round(v)) === '–' ? '0' : fQ(Math.round(v));
  function cover(x) { const a = avg(x); return a > 0 ? x.stk / a : null; }
  const coverTxt = x => { const c = cover(x); return `${pcs(x.stk)} pcs in the store, average sale ${n1(avg(x))} a week` + (c != null && x.stk > 0 ? `, ${n1(c)} weeks of stock` : ''); };
  function check(l, w, claims) {
    const F = facts(), o = F.M.get(l.k) || { stk: 0, s: 0, l: 0, col: {}, fresh: new Set() }, R = D.rules, m = l.m || master(l), fig = week(w).M.get(l.k) || { n: 0, l: 0 };
    const short = x => x.stk <= 0 ? 'match' : cover(x) == null ? 'cant' : cover(x) < R.weeks ? 'match' : 'no';
    const one = c => {
      if (/_short$|^new_/.test(c.kind) && !stkPos()) return ['cant', 'The stock file is not loaded.'];
      if (c.kind === 'stock_short') {
        let v = short(o), t = coverTxt(o);
        if (m.mbq) { t += `, MBQ ${pcs(m.mbq)} (${Math.round(o.stk / m.mbq * 100)}%)`; if (o.stk < m.mbq * R.mbq / 100) v = 'match'; else if (v === 'cant') v = 'no'; }
        return [v, t + '.'];
      }
      if (c.kind === 'colour_short') { const f = fam(c.colour), x = o.col[f] || { stk: 0, s: 0, l: 0 }; if (!c.colour) return ['cant', 'No colour named.'];
        if (!o.col[f] && !Object.keys(F.fams || (F.fams = [...F.M.values()].reduce((a, y) => Object.assign(a, y.col), {}))).includes(f)) return ['cant', `“${c.colour}” is not a colour in the Item Master.`];
        return [short(x), f[0].toUpperCase() + f.slice(1) + ': ' + coverTxt(x) + '.']; }
      if (c.kind === 'new_styles_missing') {
        const g = F.G.get([l.brand, l.dept, l.cat, m.grade].join('\t')), a = g ? g[0] / g[1] : 0, n = o.fresh.size, s = F.sea.join(' / ');
        if (!m.grade) return ['cant', `${n} styles of ${s} in the store; it has no grade in the Location Master to compare with.`];
        if (!a) return ['cant', `No grade ${m.grade} store has ${s} styles of this in stock.`];
        return [n < a * 0.8 ? 'match' : 'no', `${n} styles of ${s} in the store; grade ${m.grade} stores have ${n1(a)} on average.`];
      }
      if (c.kind === 'last_year_offer') {
        const e = evIn(l, full(lyFY(), w)).find(x => x.type === 'Offer'); if (e) return ['match', `Event diary: ${e.type}, ${dates(e)}${e.note ? ' (' + e.note + ')' : ''}.`];
        if (fig.ld == null) return ['cant', 'No sale in this week last year to work out a discount.'];
        const t = `Discount in the sale: last year ${fP(fig.ld)}, this year ${fP(fig.nd)}.`;
        return fig.nd == null ? ['cant', t] : [fig.ld - fig.nd >= 0.05 ? 'match' : 'no', t];
      }
      if (c.kind === 'last_year_event') { const e = evIn(l, full(lyFY(), w)).find(x => x.type !== 'Offer'); return e ? ['match', `Event diary: ${e.type}, ${dates(e)}${e.note ? ' (' + e.note + ')' : ''}.`] : ['cant', 'Not in the event diary for last year. Add it there if it is right.']; }
      return ['cant', 'Our files can’t show this.'];
    };
    const out = claims.map(c => { const [mk, t] = one(c); return { q: c.quote, m: mk, t }; });
    return { list: out, mark: out.some(x => x.m === 'no') ? 'no' : out.some(x => x.m === 'match') ? 'match' : out.length ? 'cant' : '' };
  }
  function snapshot(l) {
    const F = facts(), o = F.M.get(l.k), m = l.m || master(l); if (!o) return { salesUpTo: ENGINE.fmtD(F.end), stock: 0 };
    const c = {}; Object.keys(o.col).forEach(k => { const x = o.col[k]; if (x.stk || x.s) c[k] = [x.stk, x.s]; });
    return { salesUpTo: ENGINE.fmtD(F.end), stock: o.stk, sale8wk: o.s, sale8wkLY: o.l, mbq: m.mbq || '', grade: m.grade || '', newStyles: o.fresh.size, colours_stock_sale8wk: c };
  }
  // remarks loaded from the old weekly emails have no check: the stock of those days is not kept
  const old = r => /^Email/.test(r.source || '');
  const markHtml = r => old(r) ? '<span class="rm-m rm-q">From email</span>' : MARK[r.mark] ? `<span class="rm-m ${MARK[r.mark][2]}">${MARK[r.mark][0]} ${MARK[r.mark][1]}</span>` : '<span class="rm-m rm-q">Not checked yet</span>';
  const checkHtml = r => markHtml(r) + (r.check && r.check.length ? `<ul class="rm-c">${r.check.map(c => `<li><b class="${{ match: 'up', no: 'down' }[c.m] || ''}">${(MARK[c.m] || MARK.cant)[0]}</b> “${esc(c.q)}”: ${esc(c.t)}</li>`).join('')}</ul>` : '');
  const by = r => `<div class="card-s">${esc(r.by)}, ${esc(fd(r.at.slice(0, 10)))}</div>`;

  /* ───────── the Remarks tab ───────── */
  const msg = (t, s) => `<div class="card"><div class="state" style="padding:40px 20px"><div class="t">${t}</div><div>${s || ''}</div></div></div>`;
  function html(c, path) {
    if (!D) { load(); return err ? msg('The remarks could not be loaded', esc(err) + '<br><br><button class="btn btn-primary" onclick="REM.reload()">Try again</button>') : `<div class="card"><div class="state"><div class="spinner"></div><div class="t">Loading remarks…</div></div></div>`; }
    if (!LOCM) return msg('No Location Master', 'Who fills each store comes from the Location Master, which is not loaded. Press Refresh to try again.');
    const ly = lyFY(); if (!SUM[ly]) { if (LYLOAD[ly] === 'failed' || !FILES.some(f => f.type === 'secondary' && f.fy === ly)) return msg('No last year file', 'Remarks compare each week with the same week last year.'); ensureLY(); return `<div class="card"><div class="state"><div class="spinner"></div><div class="t">Loading FY ${esc(ly)}…</div></div></div>`; }
    if (W1 == null || W1 > K().weeks) W1 = lastWeek();
    const tab = (v, n) => `<button class="btn btn-sm${TAB === v ? ' btn-primary' : ''}" onclick="REM.tab('${v}')">${n}</button>`;
    const head = `<div class="card"><div class="card-h"><div><div class="card-t">Store remarks${c.ltl && TAB !== 'events' ? ' · ' + esc(c.ltl) + ' stores' : ''}</div></div><div class="rm-seg">${tab('weeks', 'Week by week')}${tab('fill', 'Fill remarks')}${tab('left', 'Who has not filled')}${tab('events', 'Event diary')}</div></div>`;
    return head + ({ weeks: weeksHtml, fill: fillHtml, left: leftHtml, events: eventsHtml }[TAB])(path) + '</div>';
  }
  const weekSel = () => { const k = K(), last = k.wkOf(k.idxOf(UPTO[FY])); let h = ''; for (let w = last; w >= 1; w--) h += `<option value="${w}"${w === W1 ? ' selected' : ''}>Week ${w} · ${wkLbl(k, k.start(w), k.end(w))}${w > lastWeek() ? ' · running' : ''}</option>`; return `<label>Week <select onchange="REM.set('W1',+this.value)">${h}</select></label>`; };
  const NONE = 'No name in the Location Master';
  const whoOf = l => l.m.filler || NONE;
  function whoSel(ls) { const P = new Map(); ls.forEach(l => P.set(whoOf(l), l.m.role)); const v = [...P.keys()].sort(); if (WHO && !P.has(WHO)) v.unshift(WHO);
    return `<label>Sales person <select onchange="REM.set('WHO',this.value)"><option value="">All</option>${v.map(n => `<option${n === WHO ? ' selected' : ''} value="${esc(n)}">${esc(n)}${P.get(n) ? ' (' + P.get(n) + ')' : ''}</option>`).join('')}</select></label>`; }
  const storeTd = l => `<td class="rm-s lbl"><a class="poslink" href="javascript:void 0" data-p="${esc(l.party)}" data-l="${esc(l.loc)}" onclick="REM.open(this.dataset.p,this.dataset.l)" title="All weeks of this store">${esc(l.loc || '—')}</a><div class="card-s">${esc(l.party)}${BRAND ? '' : ' · ' + esc(l.brand)} · ${esc(lName(l))}</div><div class="card-s">${esc(whoOf(l))}</div></td>`;
  const figs = o => { if (!o) return '<span class="card-s">No sale in either year</span>'; const g = gr(o); return `<span class="rm-g ${gCls(g)}">${g == null ? (o.n > 0 ? 'new' : '–') : fG(g)}</span><span class="rm-f">₹${n0(o.n * 1e5)} vs ₹${n0(o.l * 1e5)} LY</span>`; };
  const worst = w => (a, b) => { const d = l => { const o = l.w[w]; return o ? o.n - o.l : 0; }; return d(a) - d(b) || a.loc.localeCompare(b.loc); };
  const more = (n, all) => n < all ? `<p class="note" style="margin-top:8px">Showing ${n} of ${all.toLocaleString('en-IN')}. <a class="poslink" href="javascript:void 0" onclick="REM.set('LIM',${LIM + 200})">Show more</a></p>` : '';
  const intro = () => `Compulsory = ${D.rules.pct}% or more up or down on last year, where the week’s sale (the higher of the two years) is ₹${n0(D.rules.min)} or more.`;

  // ---- week by week ----
  const weekList = () => { const a = []; for (let w = W1; w >= 1 && a.length < NW; w--) a.push(w); return a; };
  function weekRows() {
    const ws = weekList(); let ls = lines(ws); const all = ls;
    if (WHO) ls = ls.filter(l => whoOf(l) === WHO);
    if (SHOW === 'rem') ls = ls.filter(l => ws.some(w => remarkOf(l, w))); else if (SHOW === 'due') ls = ls.filter(l => ws.some(w => due(l.w[w], w))); else if (SHOW === 'no') ls = ls.filter(l => ws.some(w => (remarkOf(l, w) || {}).mark === 'no'));
    return { ws, all, ls: ls.sort(worst(W1)) };
  }
  function weeksHtml() {
    const { ws, all, ls } = weekRows(), k = K(), opt = (v, t, cur) => `<option value="${v}"${v === cur ? ' selected' : ''}>${t}</option>`;
    let h = `<div class="rm-bar">${weekSel()}<label>Show <select onchange="REM.set('NW',+this.value)">${[2, 4, 8, 13].map(n => opt(n, n + ' weeks', NW)).join('')}</select></label>${whoSel(all)}
      <label>Rows <select onchange="REM.set('SHOW',this.value)">${opt('all', 'All stores', SHOW)}${opt('rem', 'With a remark', SHOW)}${opt('due', 'Remark compulsory', SHOW)}${opt('no', 'Doesn’t match', SHOW)}</select></label><button class="btn btn-sm" onclick="REM.excel()">⬇ Excel</button></div>
      <div class="tw" data-nosort><table class="rep dt" id="remTbl"><thead><tr><th class="lbl">Store</th>${ws.map(w => `<th class="lbl">Week ${w}<span class="sub">${wkLbl(k, k.start(w), k.end(w))}</span></th>`).join('')}</tr></thead><tbody>`;
    ls.slice(0, LIM).forEach(l => { h += `<tr>${storeTd(l)}${ws.map(w => { const o = l.w[w], r = remarkOf(l, w); return `<td class="rm-w">${figs(o)}${r ? `<div class="rm-t">${esc(r.text)}</div>${checkHtml(r)}` : due(o, w) ? '<div><span class="rm-m rm-due">Remark not filled</span></div>' : ''}${evHtml(l, w)}</td>`; }).join('')}</tr>`; });
    return h + `</tbody></table></div>${ls.length ? '' : '<div class="state" style="padding:30px">No stores for these filters.</div>'}${more(Math.min(LIM, ls.length), ls.length)}<p class="note" style="margin-top:8px">Biggest fall in Week ${W1} first. ${intro()} Click a store for all its weeks.</p>`;
  }

  // ---- fill ----
  function fillLines() { let ls = lines([W1]).filter(l => l.w[W1]); const all = ls; if (WHO) ls = ls.filter(l => whoOf(l) === WHO);
    if (SHOW !== 'all') ls = ls.filter(l => due(l.w[W1], W1) || remarkOf(l, W1)); return { all, ls: ls.sort((a, b) => !!remarkOf(a, W1) - !!remarkOf(b, W1) || due(b.w[W1], W1) - due(a.w[W1], W1) || worst(W1)(a, b)) }; }
  let FILL = new Map();
  const leftTxt = ls => { const d = ls.filter(l => due(l.w[W1], W1)); return `${d.filter(l => !remarkOf(l, W1)).length} of ${d.length} still to fill`; };
  function fillRow(l) {
    const id = l.k, o = l.w[W1], r = remarkOf(l, W1), dk = W1 + '\t' + id, dr = DRAFT.get(dk), x = facts().M.get(id), txt = dr != null ? dr : r ? r.text : '', b = BUSY.has(dk), f = FAILED.get(dk);
    return `<tr data-k="${esc(id)}">${storeTd(l)}<td class="rm-w">${figs(o)}${due(o, W1) && !r ? '<div><span class="rm-m rm-due">Compulsory</span></div>' : ''}${evHtml(l, W1)}</td>
      <td class="rm-w" data-l="Stock now">${x && stkPos() ? esc(coverTxt(x)) + (l.m.mbq ? '<div class="card-s">MBQ ' + pcs(l.m.mbq) + '</div>' : '') : '–'}</td>
      <td class="rm-w" style="max-width:none;width:44%"><textarea class="rm-ta" maxlength="1500" placeholder="Write the reason in your own words" oninput="REM.draft(this)"${b ? ' disabled' : ''}>${esc(txt)}</textarea>
      <div class="rm-seg" style="margin-top:4px"><button class="btn btn-sm btn-primary" onclick="REM.save(this)"${b ? ' disabled' : ''}>${b ? 'Saving and checking…' : r ? 'Save again' : 'Save'}</button>${f ? `<span class="rm-err">${esc(f)}</span>` : ''}</div>
      ${r ? checkHtml(r) + by(r) : ''}</td></tr>`;
  }
  function fillHtml() {
    const { all, ls } = fillLines(); FILL = new Map(ls.map(l => [l.k, l]));
    return `<div class="rm-bar">${weekSel()}${whoSel(all)}<label>Rows <select onchange="REM.set('SHOW',this.value)"><option value="due"${SHOW !== 'all' ? ' selected' : ''}>Remark compulsory</option><option value="all"${SHOW === 'all' ? ' selected' : ''}>All stores</option></select></label><b id="rmLeft" style="color:var(--text)">${leftTxt(ls)}</b></div>
      <div class="tw" data-nosort><table class="rep dt" id="remFill"><thead><tr><th class="lbl">Store</th><th class="lbl">Week ${W1} sale</th><th class="lbl">Stock now</th><th class="lbl">Remark</th></tr></thead><tbody>${ls.slice(0, LIM).map(fillRow).join('')}</tbody></table></div>
      ${ls.length ? '' : '<div class="state" style="padding:30px">Nothing to fill for these filters.</div>'}${more(Math.min(LIM, ls.length), ls.length)}
      <p class="note" style="margin-top:8px">${intro()} Pick a sales person to see the page as they will: only their own stores.</p>`;
  }
  const rowOf = el => { const tr = el.closest('tr[data-k]'); return { tr, k: tr.dataset.k }; };
  function draft(el) { DRAFT.set(W1 + '\t' + rowOf(el).k, el.value); }
  async function save(el) {
    const { k } = rowOf(el), w = W1, fy = FY, l = FILL.get(k), dk = w + '\t' + k, o = l.w[w];
    const text = (DRAFT.has(dk) ? DRAFT.get(dk) : (remarkOf(l, w) || {}).text || '').trim();
    const redraw = () => { const tr = [...document.querySelectorAll('#remFill tr[data-k]')].find(t => t.dataset.k === k); if (tr && W1 === w && FY === fy && FILL.has(k)) tr.outerHTML = fillRow(FILL.get(k)); const n = document.getElementById('rmLeft'); if (n && W1 === w) n.textContent = leftTxt([...FILL.values()]); };
    FAILED.delete(dk); if (text.length < 3) { FAILED.set(dk, 'Please write the remark first'); return redraw(); }
    BUSY.add(dk); redraw();
    try {
      let ck = { list: [], mark: '' };   // when the check fails the remark is still saved, as "Not checked yet"; saving again checks it
      try { ck = check(l, w, (await call({ action: 'remarkClaims', text })).claims); } catch (e) { console.warn('remark check', e); }
      const j = await call({ action: 'saveRemark', remark: { fy, week: w, party: l.party, loc: l.loc, brand: l.brand, dept: l.dept, cat: l.cat, filler: l.m.filler || '', nsv: +o.n.toFixed(5), ly: +o.l.toFixed(5), text, mark: ck.mark, check: ck.list, stock: snapshot(l) } });
      D.remarks = D.remarks.filter(r => rKey(r) !== rKey(j.remark)).concat(j.remark); index(); if (DRAFT.get(dk) === undefined || DRAFT.get(dk).trim() === text) DRAFT.delete(dk);
    } catch (e) { FAILED.set(dk, 'Not saved: ' + (e.message || 'please try again')); }
    BUSY.delete(dk); redraw();
  }

  // ---- who has not filled ----
  function leftRows() {
    const P = new Map();
    lines([W1]).forEach(l => { const o = l.w[W1]; if (!due(o, W1)) return; const n = whoOf(l); let p = P.get(n); if (!p) { p = { n, role: l.m.role || '', due: 0, done: 0, match: 0, no: 0, cant: 0 }; P.set(n, p); } p.due++; const r = remarkOf(l, W1); if (r) { p.done++; if (r.mark) p[r.mark]++; } });
    return [...P.values()].sort((a, b) => (b.due - b.done) - (a.due - a.done) || a.n.localeCompare(b.n));
  }
  function leftHtml() {
    const R = leftRows(), T = R.reduce((t, p) => { ['due', 'done', 'match', 'no', 'cant'].forEach(k => t[k] += p[k]); return t; }, { due: 0, done: 0, match: 0, no: 0, cant: 0 });
    const td = p => `<td class="n">${p.due}</td><td class="n">${p.done}</td><td class="n"><b class="${p.due > p.done ? 'down' : 'up'}">${p.due - p.done}</b></td><td class="n">${p.match}</td><td class="n">${p.no}</td><td class="n">${p.cant}</td>`;
    const r = D.rules, box = (k, t) => `<label>${t}<input type="number" min="0" id="rmR_${k}" value="${r[k]}"></label>`;
    return `<div class="rm-bar">${weekSel()}<button class="btn btn-sm" onclick="REM.rulesBox()">⚙ Limits</button></div>
      ${OPENRULES ? `<div class="rm-form" style="margin-bottom:12px">${box('pct', 'Compulsory from % up or down')}${box('min', 'Leave out sale below ₹ a week')}${box('weeks', 'Stock is short below weeks')}${box('mbq', 'Stock is short below % of MBQ')}<div><button class="btn btn-sm btn-primary" onclick="REM.saveRules()">Save limits</button> <span class="rm-err" id="rmRErr"></span></div></div>` : ''}
      <div class="tw"><table class="rep dt"><thead><tr><th class="lbl">Sales person</th><th class="lbl">Role</th><th class="n">Compulsory</th><th class="n">Filled</th><th class="n">Not filled</th><th class="n">Matches</th><th class="n">Doesn’t match</th><th class="n">Can’t be checked</th></tr></thead><tbody>
      ${R.map(p => `<tr><td class="lbl"><a class="poslink" href="javascript:void 0" data-n="${esc(p.n)}" onclick="REM.person(this.dataset.n)" title="See these stores">${esc(p.n)}</a></td><td class="lbl">${esc(p.role)}</td>${td(p)}</tr>`).join('')}
      <tr class="tot"><td class="lbl">Total</td><td class="lbl"></td>${td(T)}</tr></tbody></table></div>
      <p class="note" style="margin-top:8px">${intro()} Sales person = Team Leader of the store’s line in the Location Master, or the ASM where there is no Team Leader.</p>`;
  }

  // ---- event diary ----
  function storeList() { const S = new Set(); [SUM[FY], SUM[lyFY()] || []].forEach(a => a.forEach(r => { if (r[5]) S.add(r[5] + ' · ' + r[0]); })); return [...S].sort(); }
  const where = e => (e.loc ? e.loc + ' · ' + e.party : e.party ? 'All ' + e.party + ' stores' : 'All stores') + ' · ' + (e.brand || 'All brands') + (e.dept ? ' · ' + e.dept : '');
  const evOn = e => (!BRAND || !e.brand || e.brand === BRAND) && (!EBO || !e.party || e.party === EBO_PARTY);
  function eventsHtml() {
    const mp = MASTER.map, x = EDIT || { brand: BRAND, party: EBO ? EBO_PARTY : '' }, parties = [...new Set(SUM[FY].map(r => r[0]))].sort();
    const depts = [...new Set(SUM[FY].map(r => (mp[r[1]] || [])[1]).filter(Boolean))].sort(), sel = (a, cur, all) => (all ? `<option value="">${all}</option>` : '') + a.map(v => `<option${v === cur ? ' selected' : ''}>${esc(v)}</option>`).join('');
    const E = D.events.filter(evOn).sort((a, b) => b.from.localeCompare(a.from));
    return `<div class="rm-form" style="margin:6px 0 14px">
      <label>Store (blank = all stores)<input id="rmStore" list="rmStores" placeholder="Type the store name" value="${esc(x.loc ? x.loc + ' · ' + x.party : '')}"><datalist id="rmStores">${storeList().map(s => `<option value="${esc(s)}">`).join('')}</datalist></label>
      <label>Party (when no store is picked)<select id="rmParty">${sel(parties, x.loc ? '' : x.party, 'All parties')}</select></label>
      <label>Brand<select id="rmBrand">${sel(BRANDS.filter(b => b !== ENGINE.UNMAPPED), x.brand, 'All brands')}</select></label><label>Dept<select id="rmDept">${sel(depts, x.dept, 'All depts')}</select></label>
      <label>From<input type="date" id="rmFrom" value="${esc(x.from || '')}"></label><label>To<input type="date" id="rmTo" value="${esc(x.to || '')}"></label><label>Type<select id="rmType">${sel(TYPES, x.type)}</select></label>
      <label class="wide">Note<textarea id="rmNote" class="rm-ta" maxlength="1500" placeholder="What happened, e.g. atrium of 200 sq ft for 10 days">${esc(x.note || '')}</textarea></label>
      <div class="rm-seg wide"><button class="btn btn-sm btn-primary" id="rmSave" onclick="REM.saveEvent()">${x.id ? 'Save change' : 'Add event'}</button>${x.id ? '<button class="btn btn-sm" onclick="REM.edit()">Cancel</button>' : ''}<span class="rm-err" id="rmErr"></span></div></div>
      ${E.length ? `<div class="tw"><table class="rep dt"><thead><tr><th class="lbl">Dates</th><th class="lbl">Where</th><th class="lbl">Type</th><th class="lbl">Note</th><th class="lbl">Added by</th><th class="lbl"></th></tr></thead><tbody>${E.map(e => `<tr><td class="lbl">${esc(dates(e))}</td><td class="lbl" style="white-space:normal">${esc(where(e))}</td><td class="lbl">${esc(e.type)}</td><td class="rm-w" style="max-width:420px">${esc(e.note)}</td><td class="lbl">${esc(e.by)}</td><td class="lbl"><button class="btn btn-sm" onclick="REM.edit('${esc(e.id)}')">Edit</button> <button class="btn btn-sm" onclick="REM.removeEvent('${esc(e.id)}',this)">Remove</button></td></tr>`).join('')}</tbody></table></div>` : '<p class="note">No events yet.</p>'}
      <p class="note" style="margin-top:8px">An event shows beside the store in its own weeks, and again in the same weeks next year.</p>`;
  }
  const val = id => document.getElementById(id).value.trim(), oops = (id, t) => { const e = document.getElementById(id); if (e) e.textContent = t; };
  async function saveEvent() {
    const s = val('rmStore').toUpperCase().replace(/\s+/g, ' '), hit = s ? storeList().find(x => x === s) : '';
    if (s && !hit) return oops('rmErr', 'Pick the store from the list');
    const i = hit ? hit.lastIndexOf(' · ') : -1, e = { id: EDIT && EDIT.id || '', party: hit ? hit.slice(i + 3) : val('rmParty'), loc: hit ? hit.slice(0, i) : '', brand: val('rmBrand'), dept: val('rmDept'), from: val('rmFrom'), to: val('rmTo') || val('rmFrom'), type: val('rmType'), note: val('rmNote') };
    EDIT = e; await putEvent(e, document.getElementById('rmSave'));
  }
  async function putEvent(e, btn) {
    btn.disabled = true; oops('rmErr', '');
    try { const j = await call({ action: 'saveEvent', event: e }); D.events = D.events.filter(x => x.id !== j.event.id).concat(j.event.removed ? [] : j.event); index(); EDIT = null; render(); toast(j.event.removed ? 'Event removed' : '✓ Event saved'); }
    catch (x) { btn.disabled = false; oops('rmErr', x.message || 'Not saved, please try again'); }
  }
  // Remove asks once more on the button itself
  function removeEvent(id, btn) { if (!btn.dataset.sure) { btn.dataset.sure = 1; btn.textContent = 'Sure? Remove'; return; } putEvent({ ...D.events.find(e => e.id === id), removed: true }, btn); }

  /* ───────── one store, every week (also opened from the note mark in the reports) ───────── */
  function open(party, loc) {
    const k = K(), ly = lyFY(), kl = wkCal(ly), last = k.wkOf(k.idxOf(UPTO[FY])), mp = MASTER.map, T = {};
    const run = (fy, kx, f) => (SUM[fy] || []).forEach(r => { if (r[0] !== party || (r[5] || '') !== loc) return; const m = mp[r[1]]; if (!m || (BRAND ? m[0] !== BRAND : !brandOK(m[0]))) return; const i = kx.mStart[r[2]] + (r[6] || 1) - 1, w = kx.wkOf(i); if (f === 'l' && w === last) { const p = wkPeriods(w).ly; if (!p || i > p.b) return; } const o = T[w] || (T[w] = { n: 0, l: 0 }); o[f] += r[4]; });
    run(FY, k, 'n'); if (kl) run(ly, kl, 'l');
    const L = { party, loc, brand: BRAND, dept: '' }, rem = (fy, w) => D.remarks.filter(r => r.fy === fy && +r.week === w && r.party === party && r.loc === loc && (!BRAND || r.brand === BRAND));
    const ev = p => evIn(L, p).map(e => `<div class="rm-ev">📌 ${esc(e.type)}${e.note ? ': ' + esc(e.note) : ''} (${esc(dates(e))}${!BRAND && e.brand ? ', ' + esc(e.brand) : ''})</div>`).join('');
    const rh = r => `<div style="margin-top:4px"><b>${esc(BRAND ? '' : r.brand + ' · ')}${esc(lName(r))}</b> ${markHtml(r)}<div class="rm-t">${esc(r.text)}</div>${r.check && r.check.length ? checkHtml(r).replace(/^<span.*?<\/span>/, '') : ''}${by(r)}</div>`;
    let h = `<div class="md-h" data-winbar><div><div class="card-t">${WIN.bar('closeStores()')}${esc(loc)} · ${esc(party)}${BRAND ? ' · ' + esc(BRAND) : ''}</div><div class="card-s">Every week of FY ${esc(FY)}, newest first</div></div>
      <div class="rm-seg">${STORELIST && document.getElementById('md').classList.contains('on') ? '<button class="btn btn-sm" onclick="lsRedraw()">‹ Back to the list</button>' : ''}<button class="btn btn-sm" onclick="REM.eventFor()">+ Add event</button> <button class="btn btn-sm" onclick="closeStores()">Close</button></div></div>
      <div class="tw md-b" data-nosort><table class="rep dt"><thead><tr><th class="lbl">Week</th><th class="n">NSV ₹</th><th class="n">LY NSV ₹</th><th class="n">GOLY</th><th class="lbl">This year</th><th class="lbl">Same week last year</th></tr></thead><tbody>`;
    for (let w = last; w >= 1; w--) { const o = T[w] || { n: 0, l: 0 }, g = gr(o);
      h += `<tr style="vertical-align:top"><td class="lbl"><b>Week ${w}</b><div class="card-s">${wkLbl(k, k.start(w), k.end(w))}</div></td><td class="n">${n0(o.n * 1e5)}</td><td class="n">${n0(o.l * 1e5)}</td><td class="n ${gCls(g)}">${g == null ? '–' : fG(g)}</td><td class="rm-w" style="max-width:460px">${ev(full(FY, w))}${rem(FY, w).map(rh).join('')}</td><td class="rm-w" style="max-width:380px">${ev(full(ly, w))}${rem(ly, w).map(rh).join('')}</td></tr>`; }
    HIST = { party, loc }; const b = document.getElementById('mdBox'); b.innerHTML = h + '</tbody></table></div>'; b.classList.add('wide'); document.getElementById('md').classList.add('on');
  }
  // Beside every store name in the reports: the 📝 of a store that has an event or a remark, and the hover box with its last 3 weeks.
  // party is null where the row shows the location alone, or as "LOCATION · PARTY"
  let LOCS = null;
  function partiesOf(party, loc) {
    if (party != null) return [[party, loc]];
    if (!LOCS || LOCS.a !== SUM[FY] || LOCS.b !== SUM[lyFY()]) { const m = new Map(); [SUM[FY], SUM[lyFY()] || []].forEach(a => a.forEach(r => { const l = r[5] || ''; let x = m.get(l); if (!x) m.set(l, x = new Set()); x.add(r[0]); })); LOCS = { a: SUM[FY], b: SUM[lyFY()], m }; }
    const i = loc.lastIndexOf(' · '), l = i > 0 ? loc.slice(0, i) : '', q = i > 0 ? loc.slice(i + 3) : '';
    if (LOCS.m.has(l) && LOCS.m.get(l).has(q)) return [[q, l]];
    return [...(LOCS.m.get(loc) || [])].map(x => [x, loc]);
  }
  function mark(party, loc) {
    if (!ON() || !loc || loc === '—') return ''; if (!D) load();
    const S = partiesOf(party, loc); if (!S.length) return '';
    const ok = x => S.some(([a, b]) => x.party === a && x.loc === b) && (!BRAND || !x.brand || x.brand === BRAND), hot = D && S.some(x => STORES.has(x.join('\t'))) && (D.remarks.find(ok) || D.events.find(ok));
    return `<span class="rm-h" data-s="${esc(JSON.stringify(S))}"></span>` + (hot ? `<button type="button" class="rm-note" title="All weeks of this store" data-p="${esc(hot.party)}" data-l="${esc(hot.loc)}" onclick="event.stopPropagation();REM.open(this.dataset.p,this.dataset.l)">📝</button>` : '');
  }

  /* ───────── hover on a store name: its remarks of the last 3 weeks (Sumit, 2026-12-28) ───────── */
  // up to the period on screen: the Weekly review's week, else the last week or month ticked in the filters; a running week has no remark yet
  function upToWeek() {
    const k = K(), last = lastWeek(); let w = last;
    if (VIEW === 'wk' && WKX && WKX.P && WKX.P.cy && WKX.P.cy.fy === FY) w = k.wkOf(WKX.P.cy.b);
    else if (VIEW === 'rem' && W1) w = W1;
    else { const p = wkPicked(), m = monthSel(true).to; if (p) w = p[p.length - 1]; else if (m < 11) w = k.wkOf(k.mStart[m + 1] - 1); }
    return Math.max(1, Math.min(w, last));
  }
  function last3() { const a = []; let fy = FY, w = upToWeek(); while (a.length < 3) { if (w < 1) { fy = prevFY(fy); const k = wkCal(fy); if (!k) break; w = k.weeks; } a.push([fy, w--]); } return a; }
  const prevFY = fy => { const y = +fy.slice(0, 2), z = n => String(n).padStart(2, '0'); return z(y - 1) + '-' + z(y); };
  function tipHtml(S) {
    if (!D) return `<div class="card-s">${err ? 'The remarks could not be loaded: ' + esc(err) : 'Loading remarks…'}</div>`;
    const pick = id => { const m = MS[id]; return m && m.sel.size && m.sel.size < m.vals.length ? m.sel : null; }, B = BRAND ? new Set([BRAND]) : pick('fBrand'), dp = pick('fDept');
    const okB = b => B ? B.has(b) : brandOK(b), W = last3(), many = S.length > 1;
    return `<div class="rm-th">${esc(S[0][1])}${many ? '' : ' · ' + esc(S[0][0])}</div>` + W.map(([fy, w]) => {
      const k = wkCal(fy), R = D.remarks.filter(x => x.fy === fy && +x.week === w && okB(x.brand) && (!dp || dp.has(x.dept)) && S.some(([a, b]) => a === x.party && b === x.loc));
      const evs = f => { const p = full(f, w); return p ? [...new Set(S.flatMap(([a, b]) => evIn({ party: a, loc: b, brand: BRAND, dept: dp && dp.size === 1 ? [...dp][0] : '' }, p)))].filter(e => (!e.brand || okB(e.brand)) && (!e.dept || !dp || dp.has(e.dept))) : []; };
      const ev = (f, t) => evs(f).map(e => `<div class="rm-ev">📌 ${t}${esc(e.type)}${e.note ? ': ' + esc(e.note) : ''}</div>`).join('');
      return `<div class="rm-tw"><b>Week ${w}</b> <span class="card-s">${wkLbl(k, k.start(w), k.end(w))}</span>` + (R.length ? R.map(x => { const g = +x.ly > 0 ? x.nsv / x.ly - 1 : null;
        return `<div class="rm-tr"><b>${esc((BRAND ? '' : x.brand + ' · ') + (many ? x.party + ' · ' : '') + lName(x))}</b>${g == null ? '' : ` <span class="${gCls(g)}">${fG(g)}</span>`} ${markHtml(x)}<div class="rm-t">${esc(x.text)}</div><div class="card-s">${esc(x.by)}, ${esc(fd(x.at.slice(0, 10)))}</div></div>`; }).join('') : '<div class="card-s">No remark</div>') + ev(fy, '') + ev(prevFY(fy), '<b>Last year:</b> ') + '</div>';
    }).join('');
  }
  let TIP = null, TIPAT = null, TIPT = 0;
  function tipHide() { clearTimeout(TIPT); TIPAT = null; if (TIP) TIP.style.display = 'none'; }
  function tipShow(td) {
    const h = td.querySelector('.rm-h'); if (!h) return;
    if (!TIP) { TIP = document.createElement('div'); TIP.id = 'rmTip'; document.body.appendChild(TIP); }
    TIP.innerHTML = tipHtml(JSON.parse(h.dataset.s)); TIP.style.display = 'block';
    // beside the end of the name, below the row; above it when there is more room there
    const q = td.getBoundingClientRect(), w = TIP.offsetWidth, t = TIP.offsetHeight, up = innerHeight - q.bottom < t + 12 && q.top > innerHeight - q.bottom;
    TIP.style.left = Math.max(8, Math.min(q.left + 24, innerWidth - w - 8)) + 'px'; TIP.style.top = Math.max(8, up ? q.top - t - 4 : Math.min(q.bottom + 4, innerHeight - t - 8)) + 'px';
  }
  const tipCell = e => { const td = e.target.closest && e.target.closest('td'); return td && td.querySelector('.rm-h') ? td : null; };
  document.addEventListener('mousemove', e => { const td = tipCell(e); if (td === TIPAT) return; tipHide(); if (td) { TIPAT = td; TIPT = setTimeout(() => tipShow(td), 150); } });
  document.addEventListener('mouseleave', tipHide); document.addEventListener('click', tipHide, true); addEventListener('scroll', tipHide, true);

  function excel() {
    const { ws, ls } = weekRows(), k = K(), out = [];
    ls.forEach(l => ws.forEach(w => { const o = l.w[w], r = remarkOf(l, w); if (!o && !r) return; const g = gr(o);
      out.push({ Week: w, Dates: wkLbl(k, k.start(w), k.end(w)), Party: l.party, Location: l.loc, Brand: l.brand, Dept: l.dept, Category: l.cat, 'Sales person': whoOf(l), Role: l.m.role || '', Grade: l.m.grade || '', 'NSV (₹)': o ? Math.round(o.n * 1e5) : '', 'LY NSV (₹)': o ? Math.round(o.l * 1e5) : '', 'GOLY %': g == null ? '' : +(g * 100).toFixed(1),
        Compulsory: due(o, w) ? 'Yes' : '', Remark: r ? r.text : '', Check: r ? old(r) ? 'From email' : (MARK[r.mark] || ['', 'Not checked yet'])[1] : '', 'Check figures': r && r.check ? r.check.map(c => c.q + ': ' + c.t).join('\n') : '', 'Filled by': r ? r.by : '',
        'Events this year': evIn(l, full(FY, w)).map(e => e.type + ' ' + dates(e) + ' ' + e.note).join('\n'), 'Events last year': evIn(l, full(lyFY(), w)).map(e => e.type + ' ' + dates(e) + ' ' + e.note).join('\n') }); }));
    if (!out.length) return toast('Nothing to download for these filters');
    const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(out), 'Remarks');
    XLSX.writeFile(wb, 'BCL_Store_Remarks_' + (EBO ? 'EBO' : BRAND || 'All_brands').replace(/[^A-Za-z0-9]+/g, '_') + '_Week' + ws[ws.length - 1] + '-' + ws[0] + '_FY' + FY + '.xlsx');
  }
  return {
    html, mark, open, draft, save, excel, saveEvent, removeEvent,
    reload() { load(true); render(); }, tab(t) { TAB = t; LIM = 100; if (t === 'fill') SHOW = 'due'; else if (t === 'weeks' && SHOW !== 'all') SHOW = 'all'; render(); },
    set(k, v) { if (k === 'W1') W1 = v; else if (k === 'NW') NW = v; else if (k === 'WHO') WHO = v; else if (k === 'SHOW') SHOW = v; if (k === 'LIM') LIM = v; else LIM = 100; render(); },
    person(n) { WHO = n; TAB = 'fill'; SHOW = 'due'; LIM = 100; render(); },
    edit(id) { EDIT = id ? { ...D.events.find(e => e.id === id) } : null; render(); window.scrollTo({ top: 0, behavior: 'smooth' }); },
    eventFor() { EDIT = { ...HIST, brand: BRAND }; closeStores(); TAB = 'events'; setView('rem'); },
    rulesBox() { OPENRULES = !OPENRULES; render(); },
    async saveRules() { const r = {}; ['pct', 'min', 'weeks', 'mbq'].forEach(k => { r[k] = val('rmR_' + k); }); try { D.rules = (await call({ action: 'saveNoteRules', rules: r })).rules; OPENRULES = false; render(); toast('✓ Limits saved'); } catch (e) { oops('rmRErr', e.message); } }
  };
})();
