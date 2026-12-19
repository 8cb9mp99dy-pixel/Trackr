/* ===================== Why did my net worth move? =====================
 * Its own file, loaded after wealth.js (shares the app's globals).
 *
 * Wealth → "Why it moved": for one month (or a year), the change in net worth split into
 *   - Saved: what came in minus what you spent (Budget);
 *   - Markets: how much your investments' value changed beyond the money you put in or took
 *     out (prices and their currencies);
 *   - Other: the rest — balances you corrected by hand, debts, exchange rates on cash, anything
 *     not logged as a transaction.
 * Built from the daily net worth history (the last day saved before the period and the last
 * day inside it) and the transactions, so it only covers days the app was opened. The bank loan
 * is out of net worth, so it's out of this too.
 *
 * netWorthMoves() is pure (Node-tested).
 */
/* history: [{ date, netWorth, portfolioValue }] sorted or not; txs: [{ date, type, eur, flow, corr }]
   where flow = +eur for money sent to a broker / exchange, −eur for money taken back, 0 else, and
   corr = the euros a balance correction added (+) or took away (−).
   from/to: 'YYYY-MM-DD' (inclusive). thingsAt(date) (optional): what the things you own were worth.
   "Other" is split into corrections, things losing value, and the rest (debts, exchange rates on
   cash, anything not logged as a transaction). */
function netWorthMoves(history, txs, from, to, thingsAt) {
  const h = (history || []).filter(x => x && x.date && x.netWorth != null).slice().sort((a, b) => (a.date < b.date ? -1 : 1));
  const before = h.filter(x => x.date < from).pop() || null;
  const inside = h.filter(x => x.date >= from && x.date <= to);
  const start = before || inside[0] || null, end = inside[inside.length - 1] || null;
  if (!start || !end || start === end) return null;
  const r2 = n => Math.round(n * 100) / 100;
  // Only what happened after the start point counts (it may be inside the period).
  const span = (txs || []).filter(t => t.date > start.date && t.date <= end.date);
  let saved = 0, flows = 0, income = 0, spent = 0, corrections = 0;
  span.forEach(t => {
    if (t.type === 'income') { saved += t.eur; income += t.eur; } else if (t.type === 'expense') { saved -= t.eur; spent += t.eur; }
    flows += t.flow || 0; corrections += t.corr || 0;
  });
  const change = end.netWorth - start.netWorth;
  const markets = (+end.portfolioValue || 0) - (+start.portfolioValue || 0) - flows;
  const other = change - saved - markets;
  const things = typeof thingsAt === 'function' ? thingsAt(end.date) - thingsAt(start.date) : 0;
  return { from: start.date, to: end.date, partial: !before, start: r2(start.netWorth), end: r2(end.netWorth), change: r2(change), saved: r2(saved), markets: r2(markets), other: r2(other),
    income: r2(income), spent: r2(spent), corrections: r2(corrections), things: r2(things), rest: r2(other - corrections - things) };
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { netWorthMoves };
} else {
  const brokerSide = ref => /^(brk|cx):/.test(ref || '');
  window.nwMoveRows = function () {
    return (data.budgetTransactions || []).filter(t => t.date && t.date <= todayYmd()).map(t => {
      const eur = txEUR(t);
      return { date: t.date, type: t.type, eur, flow: t.type === 'transfer' ? (brokerSide(t.to) && !brokerSide(t.from) ? eur : brokerSide(t.from) && !brokerSide(t.to) ? -eur : 0) : 0,
        corr: t.type === 'transfer' ? (t.from === 'adj:correction' ? eur : t.to === 'adj:correction' ? -eur : 0) : 0 };
    });
  };
  window.nwMovesFor = function (from, to) {
    const things = typeof thingValue === 'function' ? d => (data.belongings || []).reduce((t, b) => t + toEUR(thingValue(b, d), b.currency || 'EUR'), 0) : null;
    return netWorthMoves((typeof historyLive === 'function' ? historyLive() : data.history || []), nwMoveRows(), from, to, things);
  };
  window.nwMovesCardHtml = function () {
    const m = ui.nwMonth || appToday();
    const y = m.getFullYear(), mo = m.getMonth(), pad = n => String(n).padStart(2, '0');
    const from = `${y}-${pad(mo + 1)}-01`, to = dateToYmd(new Date(y, mo + 1, 0));
    const R = nwMovesFor(from, to < todayYmd() ? to : todayYmd());
    const label = monthLabel(m);
    const nav = `<div style="display:flex;align-items:center;gap:8px;"><button class="icon-btn-round" aria-label="Previous month" onclick="nwShift(-1)">‹</button><div style="font-weight:700;min-width:120px;text-align:center;">${escHtml(label)}</div><button class="icon-btn-round" aria-label="Next month" onclick="nwShift(1)" ${ymOf(from) >= ymOf(todayYmd()) ? 'disabled' : ''}>›</button></div>`;
    if (!R) return `<div class="card nw-moves"><div class="row-flex" style="flex-wrap:wrap;gap:8px;"><div class="eyebrow" style="margin:0;">Why your net worth moved</div>${nav}</div><div class="dim" style="margin-top:10px;">Not enough history for ${escHtml(label)} yet: Trackr saves your net worth each day you open it.</div></div>`;
    // A bridge (4 Dec 2026, "not understandable" before): where you started, each thing that moved
    // it, where you ended. Each step's bar starts where the one before ended.
    const steps = [
      { k: 'saved', l: 'You saved', v: R.saved, d: `came in ${fmtMoney(R.income)}, went out ${fmtMoney(R.spent)}`, go: `ui.budgetMonth=new Date(${y},${mo},1);goPage('budget')` },
      { k: 'markets', l: 'Markets', v: R.markets, d: 'your investments, beyond the money you put in or took out', go: "goPage('investments')" },
      { k: 'corr', l: 'Balance corrections', v: R.corrections, d: 'euros you marked as not explained (Statement)', go: "goPage('accounts')" },
      { k: 'things', l: 'Things you own', v: R.things, d: 'what they lost in value', go: "goPage('things')" },
      { k: 'rest', l: 'Other', v: R.rest, d: 'debts, exchange rates on cash, anything not logged as a transaction', go: '' },
    ].filter(s => Math.abs(s.v) >= 0.5 || s.k === 'saved' || s.k === 'markets');
    let run = R.start;
    const pts = [R.start];
    steps.forEach(s => { s.a = run; run += s.v; s.b = run; pts.push(run); });
    const lo = Math.min(...pts, R.end), hi = Math.max(...pts, R.end), span = hi - lo || 1;
    const x = v => ((v - lo) / span * 100).toFixed(2);
    const sign = v => (v >= 0 ? '+' : '−') + fmtMoney(Math.abs(v));
    const main = steps.slice().sort((a, b) => Math.abs(b.v) - Math.abs(a.v))[0];
    const story = Math.abs(R.change) < 0.5 ? `Your net worth stayed about the same in ${escHtml(label)}.`
      : `Your net worth went ${R.change >= 0 ? 'up' : 'down'} <b class="${R.change >= 0 ? 'positive' : 'negative'}">${sign(R.change)}</b> in ${escHtml(label)}.${main && Math.abs(main.v) >= 0.5 ? ` Most of it: ${escHtml(main.l.toLowerCase())} (${sign(main.v)}).` : ''}`;
    const row = (cls, l, d, amt, a, b, go) => `<${go ? `button type="button" onclick="${go}"` : 'div'} class="nwb-row ${cls}">
        <span class="nwb-l"><b>${l}</b>${d ? `<small>${d}</small>` : ''}</span>
        <span class="nwb-track"><i style="left:${x(Math.min(a, b))}%;width:${Math.max(0.6, Math.abs(+x(b) - +x(a))).toFixed(2)}%"></i></span>
        <span class="nwb-v">${amt}</span></${go ? 'button' : 'div'}>`;
    return `<div class="card nw-moves">
      <div class="row-flex" style="flex-wrap:wrap;gap:8px;"><div class="eyebrow" style="margin:0;">Why your net worth moved</div>${nav}</div>
      <p class="nwb-story">${story}</p>
      <div class="nwb">
        ${row('start', `${escHtml(shortDay(R.from))}`, 'where you started', fmtMoney(R.start), lo, R.start, '')}
        ${steps.map(s => row(`step ${s.v >= 0 ? 'up' : 'down'}`, escHtml(s.l), escHtml(s.d), `<span class="${s.v >= 0 ? 'positive' : 'negative'}">${sign(s.v)}</span>`, s.a, s.b, s.go)).join('')}
        ${row('end', `${escHtml(shortDay(R.to))}`, 'where you ended', fmtMoney(R.end), lo, R.end, '')}
      </div>
      <div class="dim" style="margin-top:8px;font-size:12px;">From the net worth Trackr saved each day you opened it${R.partial ? ' (history starts in this month)' : ''}. The bank loan isn't counted.</div>
    </div>`;
  };
  window.nwShift = function (n) { const m = ui.nwMonth || appToday(); ui.nwMonth = new Date(m.getFullYear(), m.getMonth() + n, 1); render(); };
}
