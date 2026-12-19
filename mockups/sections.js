/* Trackr mockups: the sections every option arranges its own way. Each returns
   { id, title, html, mount(el) }. Removed on purpose (the user's choice, 19 Dec 2026): News, Share,
   "Why your net worth moved", the duplicate "Wealth allocation". Kept: By broker, Goals, Emergency
   savings. Every figure, row, bar, slice and chart point opens something (data-open). */
(function () {
  const S = window.S = {};
  const e = K.esc, chev = K.ic('chev', 16).replace('<svg', '<svg class="chev"');
  let uid = 0; const nid = p => p + (++uid);
  const ym = K.today.slice(0, 7);
  S.period = '3M';
  const PERIODS = [['1W', 7], ['1M', 30], ['3M', 91], ['1Y', 365], ['All', 0]];

  S.networth = function (o) {
    o = o || {};
    const id = nid('nw'), days = PERIODS.find(p => p[0] === S.period)[1], pts = K.series(days || 364), now = pts[pts.length - 1].v, ch = now - pts[0].v;
    const p = K.parts(K.today), total = p.cash + p.invest + p.things;
    const parts = [['Cash', p.cash, 'var(--c8)', 'cash:'], ['Invested', p.invest, 'var(--c1)', 'inv:'], ['Things', p.things, 'var(--c7)', 'thing:laptop']];
    return { id: 'networth', title: 'Net worth', html: `
      <div class="card">
        <button class="tap" data-open="nw:" style="text-align:left;display:block"><div class="eyebrow">Net worth</div><div class="big">${K.eur(now)}</div></button>
        <button class="tap" data-open="day:${pts[0].d}" style="font-size:13px"><span class="${ch >= 0 ? 'pos' : 'neg'}">${ch >= 0 ? '▲' : '▼'} ${K.eur(Math.abs(ch))}</span> <span class="dim">since ${K.short(pts[0].d)}</span></button>
        <div id="${id}" style="margin:14px 0 8px"></div>
        <div class="chips">${PERIODS.map(([k]) => `<button class="chip ${k === S.period ? 'on' : ''}" onclick="S.period='${k}';K.refresh()">${k}</button>`).join('')}</div>
        ${o.compact ? '' : `<div class="split" style="margin-top:14px">${parts.map(([n, v, c, op]) => `<button data-open="${op}" aria-label="${n}" style="width:${(v / total * 100).toFixed(1)}%;background:${c}"></button>`).join('')}</div>
        <div style="display:flex;gap:12px;flex-wrap:wrap;margin-top:8px;font-size:12.5px">${parts.map(([n, v, c, op]) => `<button class="tap" data-open="${op}"><span class="dot" style="background:${c};display:inline-block;margin-right:5px"></span>${n} <b>${K.eur(v, 1)}</b></button>`).join('')}</div>`}
        <p class="note" style="margin:10px 0 0">Tap or slide on the line to read a day; tap again to see what moved it.</p>
      </div>`, mount: el => K.line(el.querySelector('#' + id), pts, { openDay: true, h: o.h || 150 }) };
  };
  S.month = function () {
    const id = nid('mb'), s = K.monthSum(ym);
    const bars = K.months(6).map(m => { const x = K.monthSum(m); return { label: K.monthName(m), short: K.monthName(m).slice(0, 3), a: x.inn, b: x.out, open: 'month:' + m }; });
    return { id: 'month', title: 'This month', html: `
      <div class="card">
        <div class="head"><div class="eyebrow">${K.monthName(ym)} so far</div><button class="tap dim" data-open="month:now" style="font-size:13px">All moves ›</button></div>
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:14px">
          ${[['Came in', s.inn, 'pos'], ['Went out', s.out, ''], ['Kept', s.kept, s.kept >= 0 ? '' : 'neg']].map(([l, v, c]) => `<button class="tap" data-open="month:now" style="text-align:left"><div class="eyebrow">${l}</div><b class="${c}" style="font-size:16px">${K.eur(v, 1)}</b></button>`).join('')}
        </div>
        <div id="${id}"></div>
        <div style="display:flex;gap:14px;font-size:12px;margin-top:6px" class="dim"><span><span class="dot" style="display:inline-block;background:var(--c1)"></span> In</span><span><span class="dot" style="display:inline-block;background:var(--c2)"></span> Out</span></div>
      </div>`, mount: el => K.bars(el.querySelector('#' + id), bars) };
  };
  S.where = function () {
    const id = nid('wd'), cats = K.byCat(ym);
    return { id: 'where', title: 'Where it went', html: `<div class="card"><div class="eyebrow" style="margin-bottom:10px">Where it went in ${K.monthName(ym)}</div><div id="${id}"></div></div>`,
      mount: el => K.donut(el.querySelector('#' + id), cats.map(c => ({ label: c.name, v: c.v, color: c.color, open: 'cat:' + c.id })), { label: 'Spent' }) };
  };
  S.goals = function () {
    const c = K.cashOn(K.today), ess = K.essentials();
    const g = K.goals.map(x => { const saved = x.pocket ? c[x.pocket] : x.saved; return `<button class="row tap" data-open="goal:${x.id}"><span class="grow"><span>${e(x.name)}</span><span class="split" style="height:6px;margin:6px 0 2px"><span style="width:${Math.min(100, saved / x.target * 100)}%;background:var(--ink);display:block"></span><span style="flex:1;background:var(--line)"></span></span><span class="sub">${K.eur(saved, 1)} of ${K.eur(x.target, 1)} · by ${K.short(x.by)}</span></span>${chev}</button>`; });
    return { id: 'goals', title: 'Goals', html: `<div class="card" style="padding-bottom:4px"><div class="eyebrow">Goals</div>${g.join('')}
      <button class="row tap" data-open="emergency:"><span class="grow"><span>Emergency savings</span><span class="sub">${(c.emerg / ess).toFixed(1)} months of essentials · ${K.eur(c.emerg, 1)}</span></span>${chev}</button></div>` };
  };
  S.recent = function (n) {
    const rows = K.tx.filter(t => t.type !== 'transfer').slice().sort((a, b) => (a.date === b.date ? (b.added ? 1 : 0) - (a.added ? 1 : 0) : a.date < b.date ? 1 : -1)).slice(0, n || 5);
    return { id: 'recent', title: 'Recent', html: `<div class="card" style="padding:12px 14px 2px"><div class="head"><div class="eyebrow">Recent</div><button class="tap dim" data-open="month:now" style="font-size:13px">All ›</button></div>${rows.map(K.txRow).join('')}</div>` };
  };
  // Allocation by amount invested (Phase 1): holdings at cost, cash at what it holds.
  S.alloc = function () {
    const id = nid('al'), t = K.byType(), cash = K.parts(K.today).cash;
    const segs = Object.entries(t).map(([k, v]) => ({ label: k, v: v.invested, color: K.typeColor(k), sub: `worth now ${K.eur(v.worth, 1)}`, open: 'type:' + k })).concat([{ label: 'Cash', v: cash, color: K.typeColor('Cash'), sub: 'bank, pockets, wallet', open: 'cash:' }]).sort((a, b) => b.v - a.v);
    return { id: 'alloc', title: 'Allocation', html: `<div class="card"><div class="eyebrow">Allocation · by amount invested</div><p class="note" style="margin:2px 0 10px">Holdings at what you paid, cash at what it holds. Today's value is beside each one.</p><div id="${id}"></div></div>`,
      mount: el => K.donut(el.querySelector('#' + id), segs, { label: 'Put in' }) };
  };
  S.brokers = function () {
    const rows = K.brokers.map((b, i) => { const inv = b.holds.reduce((s, h) => s + h.invested, 0) + b.cash, w = b.holds.reduce((s, h) => s + h.worth, 0) + b.cash; return { b, inv, w, color: `var(--c${i + 1})` }; });
    const tot = rows.reduce((s, r) => s + r.inv, 0);
    return { id: 'brokers', title: 'By broker', html: `<div class="card" style="padding-bottom:4px"><div class="head"><div class="eyebrow">By broker · invested</div><b>${K.eur(tot, 1)}</b></div>
      <div class="split">${rows.map(r => `<button data-open="broker:${r.b.id}" aria-label="${e(r.b.name)}" style="width:${(r.inv / tot * 100).toFixed(1)}%;background:${r.color}"></button>`).join('')}</div>
      ${rows.map(r => `<button class="row tap" data-open="broker:${r.b.id}"><span class="dot" style="background:${r.color}"></span><span class="grow"><span>${e(r.b.name)}</span><span class="sub">${r.b.holds.length} positions · worth now ${K.eur(r.w, 1)}</span></span><span class="amt"><b>${K.eur(r.inv, 1)}</b><span class="sub ${r.w >= r.inv ? 'pos' : 'neg'}">${K.signed(r.w - r.inv)}</span></span>${chev}</button>`).join('')}</div>` };
  };
  S.positions = function () {
    const hs = K.holds.slice().sort((a, b) => b.invested - a.invested);
    return { id: 'positions', title: 'Positions', html: `<div class="card" style="padding-bottom:4px"><div class="eyebrow">Positions</div>${hs.map(h => `<button class="row tap" data-open="hold:${h.id}"><span class="dot" style="background:${K.typeColor(h.type)}"></span><span class="grow"><span>${e(h.name)}</span><span class="sub">${e(K.brokers.find(b => b.id === h.broker).name)} · ${h.qty}</span></span><span class="amt"><b>${K.eur(h.invested, 1)}</b><span class="sub ${h.worth >= h.invested ? 'pos' : 'neg'}">worth ${K.eur(h.worth, 1)}</span></span>${chev}</button>`).join('')}</div>` };
  };
  S.cash = function () {
    const rows = K.cashRows(), tot = rows.reduce((s, r) => s + r[2], 0);
    return { id: 'cash', title: 'Cash', html: `<div class="card" style="padding-bottom:4px"><div class="head"><div class="eyebrow">Cash and pockets</div><button class="tap" data-open="cash:"><b>${K.eur(tot, 1)}</b></button></div>${rows.map(([o, n, v, s]) => `<button class="row tap" data-open="${o}"><span class="grow"><span>${n}</span><span class="sub">${s}</span></span><b>${K.eur(v)}</b>${chev}</button>`).join('')}</div>` };
  };
  S.debts = function () {
    return { id: 'debts', title: 'Debts and things', html: `<div class="card" style="padding-bottom:4px"><div class="eyebrow">Debts</div><button class="row tap" data-open="debt:student"><span class="grow"><span>Student loan</span><span class="sub">${K.eur(K.debt.monthly, 1)} a month</span></span><b class="neg">−${K.eur(K.parts(K.today).debt)}</b>${chev}</button>
      <div class="eyebrow" style="margin-top:8px">Things you own</div><button class="row tap" data-open="thing:laptop"><span class="grow"><span>Laptop</span><span class="sub">loses 25% a year</span></span><b>${K.eur(K.parts(K.today).things)}</b>${chev}</button></div>` };
  };
  S.budget = function () {
    const s = K.monthSum(ym), cats = K.byCat(ym), max = cats[0] ? cats[0].v : 1;
    const days = {}; K.monthTx(ym).filter(t => t.type !== 'transfer').sort((a, b) => (a.date < b.date ? 1 : -1)).forEach(t => { (days[t.date] = days[t.date] || []).push(t); });
    return { id: 'budget', title: 'Budget', html: `
      <div class="card"><div class="head"><b style="font-size:18px">${K.monthName(ym)} 2026</b><span class="dim" style="font-size:13px">‹ ›</span></div>
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px">${[['In', s.inn, 'pos'], ['Out', s.out, ''], ['Kept', s.kept, '']].map(([l, v, c]) => `<button class="tap" data-open="month:now" style="text-align:left"><div class="eyebrow">${l}</div><b class="${c}" style="font-size:17px">${K.eur(v, 1)}</b></button>`).join('')}</div></div>
      <div class="card" style="padding-bottom:4px"><div class="eyebrow">Categories</div>${cats.map(c => `<button class="row tap" data-open="cat:${c.id}"><span class="grow"><span>${c.name}</span><span class="split" style="height:5px;margin-top:6px"><span style="width:${(c.v / max * 100).toFixed(1)}%;background:${c.color};display:block"></span><span style="flex:1"></span></span></span><b>${K.eur(c.v, 1)}</b>${chev}</button>`).join('')}</div>
      <div class="card" style="padding-bottom:4px"><div class="eyebrow">Transactions</div>${Object.entries(days).map(([d, ts]) => `<div class="faint" style="font-size:12px;padding-top:10px">${K.long(d)}</div>${ts.map(K.txRow).join('')}`).join('')}</div>` };
  };
  S.plan = function () {
    const c = K.cashOn(K.today), ess = K.essentials();
    return { id: 'plan', title: 'Plan', html: K.goals.map(g => { const saved = g.pocket ? c[g.pocket] : g.saved; return `<button class="card tap" data-open="goal:${g.id}" style="text-align:left;display:block"><div class="eyebrow">${e(g.name)}</div><div class="mid">${K.eur(saved, 1)} <span class="dim" style="font-size:14px;font-weight:500">of ${K.eur(g.target, 1)}</span></div><div class="split" style="height:8px;margin:10px 0 6px"><span style="width:${Math.min(100, saved / g.target * 100)}%;background:var(--ink);display:block"></span><span style="flex:1;background:var(--line)"></span></div><div class="dim" style="font-size:13px">By ${K.short(g.by)} ${g.by.slice(0, 4)}</div></button>`; }).join('')
      + `<button class="card tap" data-open="emergency:" style="text-align:left;display:block"><div class="eyebrow">Emergency savings</div><div class="mid">${(c.emerg / ess).toFixed(1)} months <span class="dim" style="font-size:14px;font-weight:500">of essentials</span></div><div class="dim" style="font-size:13px">${K.eur(c.emerg, 1)} set aside · ${K.eur(ess, 1)} a month</div></button>` };
  };
  // Render a list of sections into a host and mount their charts.
  S.render = function (host, secs) {
    host.innerHTML = secs.map(s => `<section data-sec="${s.id}">${s.html}</section>`).join('');
    secs.forEach(s => { if (s.mount) s.mount(host.querySelector(`[data-sec="${s.id}"]`)); });
  };
})();
