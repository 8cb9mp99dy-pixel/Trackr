/* Trackr mockups (Phase 2, 19 Dec 2026): the shared kit. Invented data only (nothing from the real
   app), the charts with a tooltip on tap and drag, and one sheet for every tap: any element with
   data-open="kind:id" opens what is behind it (the transactions, the details, an edit form).
   Edit a transaction's amount or date and every chart redraws from that date (Phase 1). */
(function () {
  const K = window.K = {};
  const TODAY = K.today = '2026-12-19';

  /* ---------- dates and money ---------- */
  const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const day = s => new Date(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10));
  const addDays = (s, n) => { const d = day(s); d.setDate(d.getDate() + n); return ymd(d); };
  K.ymd = ymd; K.day = day; K.addDays = addDays;
  K.short = s => day(s).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  K.long = s => day(s).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
  K.monthName = ym => day(ym + '-01').toLocaleDateString('en-GB', { month: 'long' });
  K.hidden = false;
  const fmt = new Intl.NumberFormat('en-IE', { style: 'currency', currency: 'EUR', minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const fmt0 = new Intl.NumberFormat('en-IE', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
  K.eur = (v, whole) => (K.hidden ? '€ •••' : (whole ? fmt0 : fmt).format(v || 0).replace('-', '−'));
  K.signed = v => (K.hidden ? '•••' : (v >= 0 ? '+' : '−') + K.eur(Math.abs(v)));
  K.pct = v => `${(Math.round(v * 10) / 10).toFixed(1)}%`;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  K.esc = esc;

  /* ---------- icons (line, like the app) ---------- */
  const P = {
    home: 'M4 11l8-7 8 7v9a1 1 0 0 1-1 1h-5v-6h-4v6H5a1 1 0 0 1-1-1z', budget: 'M3 7h18v12H3zM3 7l3-3h12l3 3M16 13h2', wealth: 'M4 19V11M10 19V5M16 19v-6M3 19h18', plan: 'M12 21a9 9 0 1 1 0-18 9 9 0 0 1 0 18zM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8z',
    more: 'M5 12h.01M12 12h.01M19 12h.01', plus: 'M12 5v14M5 12h14', eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z', eyeOff: 'M3 3l18 18M10.6 6.1A9 9 0 0 1 12 6c6 0 10 6 10 6a17 17 0 0 1-3.3 3.8M6.6 6.6C3.9 8.4 2 12 2 12s4 6 10 6a9 9 0 0 0 4-.9',
    search: 'M11 18a7 7 0 1 1 0-14 7 7 0 0 1 0 14zM20 20l-4-4', file: 'M14 3H6v18h12V7zM14 3v4h4', moon: 'M20 14A8 8 0 1 1 10 4a6 6 0 0 0 10 10z', settings: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM4 12h2M18 12h2M12 4v2M12 18v2M6.3 6.3l1.4 1.4M16.3 16.3l1.4 1.4M6.3 17.7l1.4-1.4M16.3 7.7l1.4-1.4',
    chev: 'M9 6l6 6-6 6', back: 'M15 6l-6 6 6 6', down: 'M6 9l6 6 6-6', close: 'M6 6l12 12M18 6L6 18', grip: 'M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01', bell: 'M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4', edit: 'M4 20h4L19 9l-4-4L4 16zM14 6l4 4', check: 'M5 12l5 5 9-10', minus: 'M5 12h14', sliders: 'M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M18 18h2',
  };
  K.ic = (n, s) => `<svg viewBox="0 0 24 24" width="${s || 22}" height="${s || 22}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${P[n]}"/></svg>`;

  /* ---------- invented data ---------- */
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const CATS = [
    ['housing', 'Housing', 'var(--c1)'], ['groceries', 'Groceries', 'var(--c2)'], ['eating', 'Eating out', 'var(--c3)'], ['transport', 'Transport', 'var(--c4)'],
    ['subs', 'Subscriptions', 'var(--c5)'], ['insurance', 'Insurance', 'var(--c6)'], ['shopping', 'Shopping', 'var(--c7)'], ['health', 'Health', 'var(--c8)'], ['salary', 'Salary', 'var(--co)'],
  ].map(([id, name, color]) => ({ id, name, color }));
  K.cats = CATS; K.cat = id => CATS.find(c => c.id === id) || { name: 'Other', color: 'var(--co)' };
  const acc = K.accounts = [
    { id: 'bank', name: 'Demo Bank', main: 'Personal', start: 600, pockets: [{ id: 'trip', name: 'Japan trip', start: 0, goal: 3000 }, { id: 'emerg', name: 'Emergency', start: 2900 }] },
    { id: 'save', name: 'Demo Savings', start: 6000, pockets: [] },
    { id: 'wallet', name: 'Cash wallet', start: 120, pockets: [] },
  ];
  K.brokers = [
    { id: 'ba', name: 'Demo Broker A', cash: 140, holds: [['world', 'World ETF', 'ETFs', 60, 92.10, 104.30], ['sp', 'S&P 500 ETF', 'ETFs', 6, 520, 575]] },
    { id: 'bb', name: 'Demo Broker B', cash: 0, holds: [['gold', 'Gold ETC', 'Gold', 12, 101.30, 108.20], ['tech', 'Demo Tech', 'Stocks', 9, 180, 211], ['pe', 'Private Equity', 'Private Equity', 1, 1000, 1050]] },
    { id: 'ex', name: 'Demo Exchange', cash: 0, holds: [['btc', 'Bitcoin', 'Crypto', 0.06, 38000, 61000], ['eth', 'Ethereum', 'Crypto', 0.9, 2100, 2900]] },
  ].map(b => Object.assign(b, { holds: b.holds.map(([id, name, type, qty, avg, price]) => ({ id, name, type, qty, avg, price, broker: b.id, invested: qty * avg, worth: qty * price })) }));
  K.holds = K.brokers.flatMap(b => b.holds);
  K.thing = { id: 'laptop', name: 'Laptop', price: 1400, bought: '2025-09-01', rate: 0.25 };
  K.debt = { id: 'student', name: 'Student loan', start: 4800, monthly: 120 };
  K.goals = [{ id: 'trip', name: 'Japan trip', target: 3000, pocket: 'trip', by: '2027-07-01' }, { id: 'laptop', name: 'New laptop', target: 1800, saved: 600, by: '2027-03-01' }];
  // A year of transactions: salary, rent, bills, groceries… and one added today but dated 15 Dec.
  const T = K.tx = [];
  let n = 0;
  const add = (date, type, amount, name, cat, extra) => T.push(Object.assign({ id: 't' + (++n), date, type, amount: Math.round(amount * 100) / 100, name, cat, acc: 'bank' }, extra || {}));
  for (let d = addDays(TODAY, -364); d <= TODAY; d = addDays(d, 1)) {
    const dd = +d.slice(8, 10), wd = day(d).getDay();
    if (dd === 25) add(d, 'income', 2450, 'Demo Employer', 'salary');
    if (dd === 1) add(d, 'expense', 780, 'Room rent', 'housing');
    if (dd === 3) add(d, 'expense', 96, 'Health insurance', 'insurance');
    if (dd === 12) add(d, 'expense', 11.99, 'StreamBox', 'subs');
    if (dd === 26) { add(d, 'transfer', 400, 'To Demo Broker A', null, { to: 'invest' }); add(d, 'transfer', 150, 'To Japan trip', null, { to: 'pk:trip' }); add(d, 'transfer', 60, 'To Emergency', null, { to: 'pk:emerg' }); }
    if (wd === 1) add(d, 'expense', 27.5, 'Rail pass', 'transport');
    if (rnd() < 0.26) add(d, 'expense', 32 + rnd() * 48, rnd() < 0.6 ? 'Fresh Market' : 'Corner Grocer', 'groceries');
    if (rnd() < 0.22) add(d, 'expense', 3 + rnd() * 6, 'Bean There Café', 'eating', { acc: rnd() < 0.3 ? 'wallet' : 'bank' });
    if (rnd() < 0.09) add(d, 'expense', 18 + rnd() * 30, 'Corner Bistro', 'eating');
    if (rnd() < 0.05) add(d, 'expense', 25 + rnd() * 90, 'Demo Store', 'shopping');
  }
  add('2026-12-15', 'expense', 23.40, 'City Pharmacy', 'health', { added: TODAY });
  K.txById = id => T.find(t => t.id === id);

  /* ---------- balances, worked out from the transactions (Phase 1) ---------- */
  function cashOn(d) {
    const v = { bank: acc[0].start, trip: 0, emerg: acc[0].pockets[1].start, save: acc[1].start, wallet: acc[2].start };
    T.forEach(t => {
      if (t.date > d) return;
      const a = t.acc === 'wallet' ? 'wallet' : 'bank';
      if (t.type === 'income') v[a] += t.amount;
      else if (t.type === 'expense') v[a] -= t.amount;
      else { v.bank -= t.amount; if (t.to === 'pk:trip') v.trip += t.amount; if (t.to === 'pk:emerg') v.emerg += t.amount; }
    });
    return v;
  }
  K.cashOn = cashOn;
  const investedNow = K.holds.reduce((s, h) => s + h.invested, 0), worthNow = K.holds.reduce((s, h) => s + h.worth, 0) + K.brokers.reduce((s, b) => s + b.cash, 0);
  const mult = {}; // the market, a calm random walk that ends at today's prices
  { let m = worthNow / (investedNow + 140); for (let d = TODAY; d >= addDays(TODAY, -364); d = addDays(d, -1)) { mult[d] = m; m *= 1 - (rnd() - 0.47) * 0.012; } }
  const investedOn = d => investedNow + 140 - 400 * T.filter(t => t.to === 'invest' && t.date > d).length;
  const thingOn = d => d < K.thing.bought ? 0 : K.thing.price * Math.pow(1 - K.thing.rate, (day(d) - day(K.thing.bought)) / 3.156e10);
  const debtOn = d => K.debt.start - K.debt.monthly * Math.max(0, Math.round((day(d) - day('2025-12-01')) / 2.63e9));
  K.parts = d => {
    const c = cashOn(d), cash = c.bank + c.trip + c.emerg + c.save + c.wallet;
    return { cash, c, invest: investedOn(d) * (mult[d] || 1), things: thingOn(d), debt: debtOn(d) };
  };
  K.nwOn = d => { const p = K.parts(d); return p.cash + p.invest + p.things - p.debt; };
  K.series = days => { const out = []; for (let d = days ? addDays(TODAY, -days) : addDays(TODAY, -364); d <= TODAY; d = addDays(d, 1)) out.push({ d, v: K.nwOn(d) }); return out; };
  K.monthTx = ym => T.filter(t => t.date.slice(0, 7) === ym);
  K.monthSum = ym => { const x = K.monthTx(ym); const inn = x.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0), out = x.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0); return { inn, out, kept: inn - out, invested: x.filter(t => t.to === 'invest').reduce((s, t) => s + t.amount, 0) }; };
  K.byCat = (ym, from) => { const m = {}; T.filter(t => t.type === 'expense' && (ym ? t.date.slice(0, 7) === ym : t.date >= from)).forEach(t => { m[t.cat] = (m[t.cat] || 0) + t.amount; }); return Object.entries(m).map(([id, v]) => Object.assign({ v }, K.cat(id), { id })).sort((a, b) => b.v - a.v); };
  K.months = n => { const out = []; const d = day(TODAY); for (let i = n - 1; i >= 0; i--) { const x = new Date(d.getFullYear(), d.getMonth() - i, 1); out.push(ymd(x).slice(0, 7)); } return out; };
  K.byType = () => { const m = {}; K.holds.forEach(h => { m[h.type] = m[h.type] || { invested: 0, worth: 0 }; m[h.type].invested += h.invested; m[h.type].worth += h.worth; }); return m; };
  const TYPE_COLORS = { ETFs: 'var(--c1)', Crypto: 'var(--c2)', Gold: 'var(--c4)', Stocks: 'var(--c3)', 'Private Equity': 'var(--c6)', Cash: 'var(--c8)', Savings: 'var(--c5)', Things: 'var(--c7)' };
  K.typeColor = t => TYPE_COLORS[t] || 'var(--co)';
  K.essentials = () => { const ms = K.months(4).slice(0, 3); const tot = ms.reduce((s, ym) => s + K.monthTx(ym).filter(t => t.type === 'expense' && ['housing', 'groceries', 'transport', 'insurance', 'health'].includes(t.cat)).reduce((a, t) => a + t.amount, 0), 0); return tot / 3; };

  /* ---------- charts ---------- */
  // Line: tap or drag reads a day (tooltip + crosshair); "See this day" opens what moved it.
  K.line = function (host, pts, opt) {
    opt = opt || {};
    host.classList.add('chart');
    host.innerHTML = `<svg></svg><div class="tip"></div>`;
    const svg = host.querySelector('svg'), tip = host.querySelector('.tip');
    let W = 0, H = opt.h || 150, xs = [], ys = [], sel = -1, down = false;
    const min = Math.min(...pts.map(p => p.v)), max = Math.max(...pts.map(p => p.v)), pad = (max - min) * 0.12 || 1;
    function draw() {
      W = host.clientWidth || 320;
      xs = pts.map((p, i) => i / Math.max(1, pts.length - 1) * W);
      ys = pts.map(p => H - 6 - (p.v - min + pad) / (max - min + 2 * pad) * (H - 12));
      const d = xs.map((x, i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${ys[i].toFixed(1)}`).join('');
      const up = pts[pts.length - 1].v >= pts[0].v;
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('height', H);
      svg.innerHTML = `<defs><linearGradient id="lg${host.id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--ink)" stop-opacity=".14"/><stop offset="1" stop-color="var(--ink)" stop-opacity="0"/></linearGradient></defs>
        <path d="${d}L${W} ${H}L0 ${H}Z" fill="url(#lg${host.id})"/><path d="${d}" fill="none" stroke="${opt.color || 'var(--ink)'}" stroke-width="2" stroke-linejoin="round"/>
        <g class="cross"><line y1="0" y2="${H}" stroke="var(--line2)" stroke-dasharray="3 3"/><circle r="5" fill="var(--bg)" stroke="${up ? 'var(--pos)' : 'var(--neg)'}" stroke-width="2.5"/></g>`;
      if (sel >= 0) show(sel);
    }
    function show(i) {
      sel = i;
      const g = svg.querySelector('.cross'); if (!g) return;
      g.classList.add('on');
      g.querySelector('line').setAttribute('x1', xs[i]); g.querySelector('line').setAttribute('x2', xs[i]);
      g.querySelector('circle').setAttribute('cx', xs[i]); g.querySelector('circle').setAttribute('cy', ys[i]);
      const p = pts[i], prev = i ? p.v - pts[i - 1].v : 0;
      tip.innerHTML = `<b>${K.eur(p.v)}</b>${K.short(p.d)}${Math.abs(prev) > 0.5 ? ` · <span>${K.signed(prev)}</span>` : ''}`;
      const tw = tip.offsetWidth, x = Math.min(Math.max(0, xs[i] - tw / 2), W - tw);
      tip.style.transform = `translate(${x}px, ${Math.max(-34, ys[i] - 46)}px)`;
      tip.classList.add('on');
      if (opt.onPick) opt.onPick(p);
    }
    const at = e => { const r = host.getBoundingClientRect(); const x = e.clientX - r.left; let i = Math.round(x / W * (pts.length - 1)); return Math.max(0, Math.min(pts.length - 1, i)); };
    host.addEventListener('pointerdown', e => { down = true; show(at(e)); });
    host.addEventListener('pointermove', e => { if (down || e.pointerType === 'mouse') { const i = at(e); if (i !== sel) show(i); } }, { passive: true });
    addEventListener('pointerup', () => { down = false; }, { passive: true });
    host.addEventListener('click', () => { if (sel >= 0 && opt.openDay) K.open('day:' + pts[sel].d); });
    const ro = new ResizeObserver(draw); ro.observe(host);
    draw();
  };
  // Bars: tap one for its value (tooltip), tap again to open it.
  K.bars = function (host, items, opt) {
    opt = opt || {};
    const max = Math.max(...items.map(x => Math.max(x.a || 0, x.b || 0, x.v || 0))) || 1;
    host.classList.add('chart');
    host.innerHTML = `<div class="bars">${items.map((x, i) => `<button data-i="${i}" aria-label="${esc(x.label)}">${x.b != null
      ? `<span style="display:flex;gap:2px;align-items:flex-end;height:100%;background:none"><span style="flex:1;height:${(x.a / max * 100).toFixed(1)}%;background:var(--c1);border-radius:4px 4px 0 0"></span><span style="flex:1;height:${(x.b / max * 100).toFixed(1)}%;background:var(--c2);border-radius:4px 4px 0 0"></span></span>`
      : `<span style="height:${(x.v / max * 100).toFixed(1)}%;background:${x.color || 'var(--ink)'}"></span>`}</button>`).join('')}</div>
      <div class="bar-labels">${items.map(x => `<span>${esc(x.short || x.label)}</span>`).join('')}</div><div class="tip"></div>`;
    const tip = host.querySelector('.tip');
    host.querySelectorAll('.bars button').forEach(b => b.addEventListener('click', () => {
      const i = +b.dataset.i, x = items[i];
      if (b.classList.contains('on') && x.open) return K.open(x.open);
      host.querySelectorAll('.bars button').forEach(o => o.classList.toggle('on', o === b));
      tip.innerHTML = `<b>${esc(x.label)}</b>${x.b != null ? `In ${K.eur(x.a, 1)} · Out ${K.eur(x.b, 1)}` : K.eur(x.v)}${x.open ? '<br>Tap again to open' : ''}`;
      const r = b.getBoundingClientRect(), h = host.getBoundingClientRect(), tw = tip.offsetWidth;
      tip.style.transform = `translate(${Math.min(Math.max(0, r.left - h.left + r.width / 2 - tw / 2), h.width - tw)}px, -40px)`;
      tip.classList.add('on');
    }));
  };
  // Donut: tap a slice (or a legend row) to read it in the centre; tap again to open it.
  K.donut = function (host, segs, opt) {
    opt = opt || {};
    const total = segs.reduce((s, x) => s + x.v, 0) || 1, r = 64, c = 84, C = 2 * Math.PI * r;
    let a = 0, sel = -1;
    const arcs = segs.map(x => { const len = x.v / total * C; const o = { len, off: a }; a += len; return o; });
    host.innerHTML = `<div style="display:flex;gap:14px;align-items:center;flex-wrap:wrap">
      <div class="donut-wrap"><svg viewBox="0 0 168 168" width="168" height="168" style="transform:rotate(-90deg)">${segs.map((x, i) => `<circle data-i="${i}" cx="${c}" cy="${c}" r="${r}" fill="none" stroke="${x.color}" stroke-width="22" stroke-dasharray="${Math.max(0, arcs[i].len - 2).toFixed(2)} ${C.toFixed(2)}" stroke-dashoffset="${(-arcs[i].off).toFixed(2)}" style="cursor:pointer;transition:opacity .15s"/>`).join('')}</svg>
        <div class="center"></div></div>
      <div class="legend">${segs.map((x, i) => `<button class="row tap" data-i="${i}" style="padding:7px 0"><span class="dot" style="background:${x.color}"></span><span class="grow">${esc(x.label)}${x.sub ? `<span class="sub">${x.sub}</span>` : ''}</span><span class="amt"><b>${K.pct(x.v / total * 100)}</b></span></button>`).join('')}</div></div>`;
    const center = host.querySelector('.center');
    const paint = () => {
      host.querySelectorAll('circle').forEach((el, i) => { el.style.opacity = sel < 0 || sel === i ? 1 : 0.3; });
      const x = segs[sel];
      center.innerHTML = x ? `<b>${K.eur(x.v, 1)}</b><span>${esc(x.label)} · ${K.pct(x.v / total * 100)}</span>${x.note ? `<span>${x.note}</span>` : ''}` : `<b>${K.eur(total, 1)}</b><span>${esc(opt.label || 'Total')}</span>`;
    };
    host.querySelectorAll('[data-i]').forEach(el => el.addEventListener('click', () => {
      const i = +el.dataset.i;
      if (sel === i && segs[i].open) return K.open(segs[i].open);
      sel = sel === i ? -1 : i; paint();
    }));
    paint();
  };

  /* ---------- sheets: what's behind every tap ---------- */
  let wrap, toastEl;
  K.mount = function (device) {
    K.device = device;
    device.insertAdjacentHTML('beforeend', `<div class="sheet-wrap"><div class="scrim"></div><section class="sheet" role="dialog" aria-modal="true"><div class="grab"></div><header><b></b><button class="icon-btn" aria-label="Close">${K.ic('close')}</button></header><div class="body"></div></section></div><div class="toast"></div>`);
    wrap = device.querySelector('.sheet-wrap'); toastEl = device.querySelector('.toast');
    wrap.querySelector('.scrim').addEventListener('click', K.close);
    wrap.querySelector('header button').addEventListener('click', K.close);
    let y0 = null; const sh = wrap.querySelector('.sheet');
    sh.addEventListener('touchstart', e => { if (sh.querySelector('.body').scrollTop <= 0) y0 = e.touches[0].clientY; }, { passive: true });
    sh.addEventListener('touchend', e => { if (y0 != null && e.changedTouches[0].clientY - y0 > 70) K.close(); y0 = null; }, { passive: true });
    device.addEventListener('click', e => { const el = e.target.closest('[data-open]'); if (el && device.contains(el)) { e.preventDefault(); K.open(el.dataset.open); } });
    addEventListener('keydown', e => { if (e.key === 'Escape') K.close(); });
    try { if (localStorage.getItem('trackr-mock-theme') === 'light') device.classList.add('light'); } catch (e) {}
  };
  K.sheet = function (title, html, after) {
    wrap.querySelector('header b').textContent = title;
    wrap.querySelector('.body').innerHTML = html;
    wrap.querySelector('.body').scrollTop = 0;
    wrap.classList.add('on');
    if (after) after(wrap.querySelector('.body'));
  };
  K.close = () => wrap && wrap.classList.remove('on');
  K.toast = msg => { toastEl.textContent = msg; toastEl.classList.add('on'); clearTimeout(K._tt); K._tt = setTimeout(() => toastEl.classList.remove('on'), 2600); };
  K.toggleTheme = () => { const on = K.device.classList.toggle('light'); try { localStorage.setItem('trackr-mock-theme', on ? 'light' : 'dark'); } catch (e) {} };
  K.toggleEye = () => { K.hidden = !K.hidden; K.refresh && K.refresh(); K.toast(K.hidden ? 'Every amount is hidden' : 'Amounts shown'); };

  const txRow = t => { const c = K.cat(t.cat); return `<button class="row tap" data-open="tx:${t.id}"><span class="dot" style="background:${t.type === 'transfer' ? 'var(--co)' : c.color}"></span><span class="grow"><span>${esc(t.name)}</span><span class="sub">${K.short(t.date)} · ${t.type === 'transfer' ? 'Transfer' : esc(c.name)}${t.added ? ' · added ' + K.short(t.added) : ''}</span></span><span class="amt"><b class="${t.type === 'income' ? 'pos' : ''}">${t.type === 'income' ? '+' : t.type === 'expense' ? '−' : ''}${K.eur(t.amount)}</b></span>${K.ic('chev', 16).replace('<svg', '<svg class="chev"')}</button>`; };
  K.txRow = txRow;
  const list = (rows, empty) => `<div class="card" style="padding:2px 14px">${rows.length ? rows.join('') : `<div class="row dim">${empty || 'Nothing here.'}</div>`}</div>`;
  const stat = (label, v, open) => `<button class="card tap" style="text-align:left" ${open ? `data-open="${open}"` : ''}><div class="eyebrow">${label}</div><div class="mid">${v}</div></button>`;
  K.stat = stat;
  const grid2 = s => `<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">${s}</div>`;
  K.cashRows = d => {
    const c = cashOn(d || TODAY);
    return [['acc:bank', 'Demo Bank · Personal', c.bank, 'Main balance'], ['pk:trip', 'Japan trip', c.trip, 'Pocket · Demo Bank'], ['pk:emerg', 'Emergency', c.emerg, 'Pocket · Demo Bank'], ['acc:save', 'Demo Savings', c.save, 'Savings account'], ['acc:wallet', 'Cash wallet', c.wallet, 'Cash']];
  };
  const placeMoves = (ref, from) => {
    const k = ref.split(':')[1];
    return T.filter(t => t.date >= from && (k === 'wallet' ? t.acc === 'wallet' : k === 'bank' ? t.acc === 'bank' : k === 'trip' ? t.to === 'pk:trip' : k === 'emerg' ? t.to === 'pk:emerg' : false)).sort((a, b) => (a.date < b.date ? 1 : -1));
  };
  K.open = function (spec) {
    const [kind, id] = [spec.split(':')[0], spec.slice(spec.indexOf(':') + 1)];
    const ym = TODAY.slice(0, 7);
    if (kind === 'nw' || kind === 'day') {
      const d = kind === 'day' ? id : TODAY, p = K.parts(d), moved = T.filter(t => t.date === d);
      return K.sheet(kind === 'day' ? K.long(d) : 'Net worth today', `
        <div><div class="eyebrow">Net worth${kind === 'day' ? ' that day' : ''}</div><div class="big">${K.eur(K.nwOn(d))}</div></div>
        ${list([['Cash and pockets', p.cash, 'cash:'], ['Investments (worth then)', p.invest, 'inv:'], ['Things you own', p.things, 'thing:laptop'], ['Debts', -p.debt, 'debt:student']].map(([n, v, o]) => `<button class="row tap" data-open="${o}"><span class="grow">${n}</span><b>${K.eur(v)}</b>${K.ic('chev', 16).replace('<svg', '<svg class="chev"')}</button>`))}
        ${kind === 'day' ? `<div class="eyebrow">What moved that day</div>${list(moved.map(txRow), 'No transaction that day.')}<p class="note">Built from each transaction's own date: one added later but dated this day counts here, and every day after it moves too.</p>` : ''}`);
    }
    if (kind === 'tx') {
      const t = K.txById(id), c = K.cat(t.cat);
      return K.sheet(t.name, `
        <div><div class="big ${t.type === 'income' ? 'pos' : ''}">${t.type === 'income' ? '+' : t.type === 'expense' ? '−' : ''}${K.eur(t.amount)}</div><div class="dim">${K.long(t.date)} · ${t.type === 'transfer' ? 'Transfer' : esc(c.name)}</div>${t.added ? `<p class="note">Added on ${K.short(t.added)}, dated ${K.short(t.date)}: every chart counts it from ${K.short(t.date)}.</p>` : ''}</div>
        <form class="stack" style="display:grid;gap:10px" id="txf">
          <label class="field">Amount<input id="f-amt" inputmode="decimal" value="${t.amount}"></label>
          <label class="field">Name<input id="f-name" value="${esc(t.name)}"></label>
          <label class="field">Date (when it happened)<input id="f-date" type="date" value="${t.date}" max="${TODAY}"></label>
          ${t.type === 'expense' ? `<label class="field">Category<select id="f-cat">${CATS.filter(x => x.id !== 'salary').map(x => `<option value="${x.id}" ${x.id === t.cat ? 'selected' : ''}>${x.name}</option>`).join('')}</select></label>` : ''}
          <div style="display:flex;gap:8px"><button type="button" class="btn" style="flex:1" id="f-del">Delete</button><button class="btn primary" style="flex:2">Save</button></div>
        </form>`, body => {
        body.querySelector('#txf').addEventListener('submit', e => {
          e.preventDefault();
          const was = t.date;
          t.amount = Math.max(0, parseFloat(String(body.querySelector('#f-amt').value).replace(',', '.')) || 0);
          t.name = body.querySelector('#f-name').value || t.name;
          t.date = body.querySelector('#f-date').value || t.date;
          if (body.querySelector('#f-cat')) t.cat = body.querySelector('#f-cat').value;
          K.close(); K.refresh && K.refresh();
          K.toast(`Saved. Every chart redraws from ${K.short(t.date < was ? t.date : was)}.`);
        });
        body.querySelector('#f-del').addEventListener('click', () => { T.splice(T.indexOf(t), 1); K.close(); K.refresh && K.refresh(); K.toast('Deleted (10 s to undo in the app).'); });
      });
    }
    if (kind === 'acc' || kind === 'pk') {
      const rows = K.cashRows().find(r => r[0] === spec), moves = placeMoves(spec, K.addDays(TODAY, -60));
      return K.sheet(rows[1], `<div><div class="eyebrow">${rows[3]}</div><div class="big">${K.eur(rows[2])}</div></div>
        ${grid2(stat('In this month', K.eur(moves.filter(t => t.date.slice(0, 7) === ym && (t.type === 'income' || t.to === spec)).reduce((s, t) => s + t.amount, 0)), '') + stat('Out this month', K.eur(moves.filter(t => t.date.slice(0, 7) === ym && t.type === 'expense').reduce((s, t) => s + t.amount, 0)), ''))}
        <div class="eyebrow">Every move, newest first</div>${list(moves.slice(0, 25).map(txRow), 'No move in the last 60 days.')}
        <button class="btn" data-open="edit:${spec}">${K.ic('edit', 16)} Fix the balance in Budget</button>`);
    }
    if (kind === 'cash') return K.sheet('Cash and pockets', list(K.cashRows().map(([o, n, v, s]) => `<button class="row tap" data-open="${o}"><span class="grow"><span>${n}</span><span class="sub">${s}</span></span><b>${K.eur(v)}</b>${K.ic('chev', 16).replace('<svg', '<svg class="chev"')}</button>`)));
    if (kind === 'inv' || kind === 'broker' || kind === 'type') {
      const hs = kind === 'broker' ? K.holds.filter(h => h.broker === id) : kind === 'type' ? K.holds.filter(h => h.type === id) : K.holds;
      const inv = hs.reduce((s, h) => s + h.invested, 0), w = hs.reduce((s, h) => s + h.worth, 0), b = K.brokers.find(x => x.id === id);
      return K.sheet(b ? b.name : kind === 'type' ? id : 'Investments', `${grid2(stat('Invested', K.eur(inv)) + stat('Worth now', `${K.eur(w)} <span class="${w >= inv ? 'pos' : 'neg'}" style="font-size:13px">${K.signed(w - inv)}</span>`))}
        ${b && b.cash ? `<div class="dim">Cash at the broker: ${K.eur(b.cash)}</div>` : ''}
        ${list(hs.map(h => `<button class="row tap" data-open="hold:${h.id}"><span class="dot" style="background:${K.typeColor(h.type)}"></span><span class="grow"><span>${esc(h.name)}</span><span class="sub">${h.qty} × avg ${K.eur(h.avg)}</span></span><span class="amt"><b>${K.eur(h.invested)}</b><span class="sub ${h.worth >= h.invested ? 'pos' : 'neg'}">worth ${K.eur(h.worth, 1)}</span></span>${K.ic('chev', 16).replace('<svg', '<svg class="chev"')}</button>`))}
        <p class="note">Shares and allocation follow what was invested (quantity × average buy price), not today's price.</p>`);
    }
    if (kind === 'hold') {
      const h = K.holds.find(x => x.id === id), b = K.brokers.find(x => x.id === h.broker);
      return K.sheet(h.name, `<div class="dim">${esc(b.name)} · ${esc(h.type)}</div>${grid2(stat('Invested', K.eur(h.invested)) + stat('Worth now', K.eur(h.worth)) + stat('Quantity', h.qty) + stat('Average buy price', K.eur(h.avg)))}
        <div class="card"><div class="eyebrow">Gain</div><div class="mid ${h.worth >= h.invested ? 'pos' : 'neg'}">${K.signed(h.worth - h.invested)} · ${K.pct((h.worth / h.invested - 1) * 100)}</div></div>
        <form style="display:grid;gap:10px" id="hf"><label class="field">Quantity<input id="h-q" inputmode="decimal" value="${h.qty}"></label><label class="field">Average buy price<input id="h-a" inputmode="decimal" value="${h.avg}"></label><button class="btn primary">Save</button></form>`, body => {
        body.querySelector('#hf').addEventListener('submit', e => { e.preventDefault(); h.qty = +body.querySelector('#h-q').value || h.qty; h.avg = +body.querySelector('#h-a').value || h.avg; h.invested = h.qty * h.avg; h.worth = h.qty * h.price; K.close(); K.refresh && K.refresh(); K.toast('Saved. Allocation follows the new amount invested.'); });
      });
    }
    if (kind === 'cat') {
      const c = K.cat(id), rows = T.filter(t => t.cat === id && t.date.slice(0, 7) === ym).sort((a, b) => (a.date < b.date ? 1 : -1));
      const months = K.months(6).map(m => ({ label: K.monthName(m), short: K.monthName(m).slice(0, 3), v: T.filter(t => t.cat === id && t.date.slice(0, 7) === m).reduce((s, t) => s + t.amount, 0), color: c.color }));
      return K.sheet(c.name, `<div><div class="eyebrow">This month</div><div class="big">${K.eur(rows.reduce((s, t) => s + t.amount, 0))}</div></div><div class="card"><div class="eyebrow" style="margin-bottom:8px">Last 6 months</div><div id="catbars"></div></div>${list(rows.map(txRow), 'Nothing this month.')}`, body => K.bars(body.querySelector('#catbars'), months));
    }
    if (kind === 'month') {
      const rows = K.monthTx(id === 'now' ? ym : id).filter(t => t.type !== 'transfer').sort((a, b) => (a.date < b.date ? 1 : -1)), s = K.monthSum(id === 'now' ? ym : id);
      return K.sheet(`${K.monthName(id === 'now' ? ym : id)}`, `${grid2(stat('Came in', K.eur(s.inn)) + stat('Went out', K.eur(s.out)) + stat('Kept', K.eur(s.kept)) + stat('Invested', K.eur(s.invested)))}${list(rows.map(txRow))}`);
    }
    if (kind === 'goal') {
      const g = K.goals.find(x => x.id === id), saved = g.pocket ? cashOn(TODAY)[g.pocket] : g.saved;
      return K.sheet(g.name, `<div><div class="eyebrow">Saved</div><div class="big">${K.eur(saved)}</div><div class="dim">of ${K.eur(g.target, 1)} · by ${K.short(g.by)} ${g.by.slice(0, 4)}</div></div>
        <div class="split"><span style="width:${Math.min(100, saved / g.target * 100)}%;background:var(--ink)"></span><span style="flex:1;background:var(--line)"></span></div>
        <form style="display:grid;gap:10px" id="gf"><label class="field">Target<input id="g-t" inputmode="decimal" value="${g.target}"></label><label class="field">By<input id="g-b" type="date" value="${g.by}"></label><button class="btn primary">Save</button></form>
        ${g.pocket ? `<button class="btn" data-open="pk:${g.pocket}">See the pocket's moves</button>` : ''}`, body => {
        body.querySelector('#gf').addEventListener('submit', e => { e.preventDefault(); g.target = +body.querySelector('#g-t').value || g.target; g.by = body.querySelector('#g-b').value || g.by; K.close(); K.refresh && K.refresh(); K.toast('Goal saved.'); });
      });
    }
    if (kind === 'emergency') {
      const e = K.essentials(), have = cashOn(TODAY).emerg;
      return K.sheet('Emergency savings', `<div><div class="eyebrow">Covers</div><div class="big">${(have / e).toFixed(1)} months</div><div class="dim">${K.eur(have)} set aside · essentials ${K.eur(e, 1)} a month</div></div>
        <div class="eyebrow">The essentials behind the average (last 3 months)</div>${list(K.byCat(null, K.addDays(TODAY, -92)).filter(c => ['housing', 'groceries', 'transport', 'insurance', 'health'].includes(c.id)).map(c => `<button class="row tap" data-open="cat:${c.id}"><span class="dot" style="background:${c.color}"></span><span class="grow">${c.name}</span><b>${K.eur(c.v / 3)}/mo</b>${K.ic('chev', 16).replace('<svg', '<svg class="chev"')}</button>`))}
        <button class="btn" data-open="pk:emerg">See the Emergency pocket</button>`);
    }
    if (kind === 'thing') return K.sheet('Laptop', `<div><div class="eyebrow">Worth today</div><div class="big">${K.eur(thingOn(TODAY))}</div><div class="dim">Paid ${K.eur(K.thing.price, 1)} · loses 25% a year</div></div>`);
    if (kind === 'debt') return K.sheet('Student loan', `<div><div class="eyebrow">Left to pay</div><div class="big">${K.eur(debtOn(TODAY))}</div><div class="dim">${K.eur(K.debt.monthly, 1)} a month</div></div>`);
    if (kind === 'edit') return K.sheet('Fix the balance', `<p class="dim">In the app this opens the Budget form with a "Balance correction" filled in: only Budget moves a balance.</p><button class="btn primary" onclick="K.close()">OK</button>`);
    if (kind === 'action') return K.sheet('Needs you', list([['Close November', 'Compare each balance with the bank'], ['2 to review', 'From the Inbox']].map(([a, b]) => `<button class="row tap"><span class="grow"><span>${a}</span><span class="sub">${b}</span></span>${K.ic('chev', 16).replace('<svg', '<svg class="chev"')}</button>`)));
    if (kind === 'add') return K.sheet('Add', list([['Expense', 'tx-new'], ['Income', 'tx-new'], ['Transfer', 'tx-new'], ['Scan a receipt', 'tx-new'], ['Positions screenshot', 'tx-new']].map(([a]) => `<button class="row tap" onclick="K.close();K.toast('In the app: the ${a.toLowerCase()} form opens here.')"><span class="grow">${a}</span>${K.ic('chev', 16).replace('<svg', '<svg class="chev"')}</button>`)));
    K.sheet('Details', `<p class="dim">${esc(spec)}</p>`);
  };
})();
