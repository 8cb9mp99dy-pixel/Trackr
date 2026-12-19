/* ===================== The history, worked out again from the transactions =====================
 * Asked for on 19 Dec 2026 (overhaul, phase 1A): "on 31 December I add an expense dated 15
 * December. Every chart must redraw as if that expense had always been there on the 15th, and
 * every balance after the 15th must shift."
 *
 * The daily history (`data.history`, written by recordHistorySnapshot at each save) keeps what
 * net worth was on each day the app was used. Past days were frozen, so a transaction added,
 * changed or deleted later never moved them. Now, every time the history is read:
 *   - each cash place (bank accounts and pockets, broker cash, exchange cash) is worked out again
 *     for that day from the transactions (balances.js balValuesOn, by each transaction's own date);
 *   - the day's net worth = what was saved that day + (the cash worked out now − the cash saved
 *     that day). What was invested (holdings × that day's prices) stays as saved: there is no free
 *     price history to work it out again. So only a transaction moves the past, from its own date on;
 *   - a day with a cash move but no saved snapshot (the app wasn't opened) gets its own point:
 *     the day before's net worth + how the cash moved in between.
 * The saved history is never rewritten (backups keep it as it was); this happens at each read,
 * on every device, so a change synced from the other device moves the charts the same way.
 * Snapshots from 19 Dec 2026 also keep each place's cash in its own currency (`h.cash`), so the
 * difference is exact; older days convert what they saved back at today's rate.
 * Only once balances come from transactions (data.settings.balanceModel === 'tx'); before that the
 * history is read as saved.
 *
 * Pure: nwHistoryLive, nwSeriesLive (tests/unit/nwhistory.test.js).
 */
const nwR2 = n => Math.round(n * 100) / 100;
const nwByDate = (a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0);

/* history: saved days. o: { today, keys: [{ pos, ref, ccy, counted }], cashOn: { day: { ref: value|null } },
   eur(v, ccy), back(eur, ccy) }. Returns every saved day; the past ones (before today) with netWorth
   and the cash lines of pos worked out again (netWorthRaw = as saved, moved = the difference in €). */
function nwHistoryLive(history, o) {
  const days = (history || []).filter(h => h && h.date && Number.isFinite(+h.netWorth)).slice().sort(nwByDate);
  return days.map(h => {
    const live = h.date < o.today ? (o.cashOn || {})[h.date] : null; // today's is live already
    if (!live || !h.pos) return Object.assign({}, h, { netWorthRaw: h.netWorth, moved: 0 });
    const pos = Object.assign({}, h.pos);
    let moved = 0;
    (o.keys || []).forEach(k => {
      const now = live[k.ref];
      if (now == null) return;
      const saved = h.cash && Number.isFinite(+h.cash[k.ref]) ? +h.cash[k.ref] : o.back(+h.pos[k.pos] || 0, k.ccy);
      const diff = now - saved;
      if (Math.abs(diff) < 0.005) return;
      const eur = o.eur(diff, k.ccy);
      pos[k.pos] = nwR2((+h.pos[k.pos] || 0) + eur);
      if (k.counted) moved += eur;
    });
    return Object.assign({}, h, { pos, netWorth: nwR2(+h.netWorth + moved), netWorthRaw: h.netWorth, moved: nwR2(moved) });
  });
}
/* The net worth line: the days above, the days cash moved without a snapshot, then today (live).
   o: { today, liveToday, moveDates, cashOn, keys, eur }. Points { date, v, between? }. */
function nwSeriesLive(entries, o) {
  const days = (entries || []).filter(h => h.date < o.today).sort(nwByDate);
  const pts = days.map(h => ({ date: h.date, v: +h.netWorth }));
  const have = new Set(pts.map(p => p.date));
  Array.from(new Set(o.moveDates || [])).filter(d => d < o.today && !have.has(d)).forEach(d => {
    let prev = null;
    for (let i = days.length - 1; i >= 0; i--) if (days[i].date < d) { prev = days[i]; break; }
    if (!prev) return;
    const a = (o.cashOn || {})[prev.date], b = (o.cashOn || {})[d];
    if (!a || !b) return;
    let delta = 0;
    (o.keys || []).forEach(k => { if (k.counted && a[k.ref] != null && b[k.ref] != null) delta += o.eur(b[k.ref] - a[k.ref], k.ccy); });
    pts.push({ date: d, v: nwR2(+prev.netWorth + delta), between: true });
  });
  if (o.liveToday != null && Number.isFinite(+o.liveToday)) pts.push({ date: o.today, v: +o.liveToday });
  return pts.sort(nwByDate);
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { nwHistoryLive, nwSeriesLive };
} else {
  (function () {
    const on = () => typeof balancesFromTx === 'function' && balancesFromTx() && typeof balancesOn === 'function';
    /* Each cash line of the daily snapshot (holdingValueMap) and the balance it is, counted in net
       worth like bankTotal() + totalBrokerCash() + totalCryptoExchangeCash(). */
    window.nwCashKeys = function () {
      const out = [];
      (data.accounts || []).forEach(a => {
        const counted = !!a.visibleInTotals, ccy = a.currency || 'EUR';
        out.push({ pos: 'acc:' + a.id, ref: 'acc:' + a.id, ccy, counted });
        (a.pockets || []).forEach(p => out.push({ pos: `pk:${a.id}:${p.id}`, ref: `pk:${a.id}:${p.id}`, ccy, counted }));
      });
      (data.brokers || []).forEach(b => {
        const la = linkedAccountForBroker(b);
        if (la && la.visibleInTotals) return; // its cash is that account's main balance, counted there
        out.push({ pos: 'bc:' + b.id, ref: la ? 'acc:' + la.id : 'brk:' + b.id, ccy: brokerCashCurrency(b), counted: true });
      });
      const seen = new Set();
      (data.cryptoExchangeCash || []).forEach(c => {
        const ref = 'cx:' + String(c.exchange || '').trim().toLowerCase();
        if (seen.has(ref)) return;
        seen.add(ref);
        out.push({ pos: 'cx:' + c.id, ref, ccy: c.currency || 'EUR', counted: true });
      });
      return out;
    };
    /* What each place holds now, in its own currency (kept with today's snapshot). */
    window.nwCashNow = function () {
      if (!on()) return null;
      const out = {};
      balancePlaces().forEach((p, ref) => { out[ref] = nwR2(p.cache); });
      return out;
    };
    const eur = (v, ccy) => toEUR(v, ccy || 'EUR');
    const back = (v, ccy) => (!ccy || ccy === 'EUR' ? v : convertCurrency(v, 'EUR', ccy));
    // Days a transaction may have moved cash (a superset is fine: a day with no move adds a flat point).
    const moveDates = from => (data.budgetTransactions || []).filter(t => t.date && t.date >= from && t.date < todayYmd() && (t.type === 'transfer' || t.accountId)).map(t => String(t.date).slice(0, 10));
    let memo = null;
    function work() {
      const raw = data.history || [], today = todayYmd(), txs = data.budgetTransactions || [];
      const key = [today, data.updatedAt, raw.length, raw.length ? raw[raw.length - 1].date : '', txs.length].join('|');
      if (memo && memo.data === data && memo.key === key) return memo;
      const keys = nwCashKeys(), first = raw.length ? raw.reduce((m, h) => (h.date && h.date < m ? h.date : m), today) : today;
      const moves = moveDates(first);
      const cashOn = balancesOn(raw.map(h => h.date).filter(d => d && d < today).concat(moves));
      const o = { today, keys, cashOn, eur, back, moveDates: moves };
      const entries = nwHistoryLive(raw, o);
      memo = { data, key, entries, o };
      return memo;
    }
    /* The history to read for any chart: past days worked out again from the transactions. */
    window.historyLive = function () {
      if (!on()) return data.history || [];
      try { return work().entries; } catch (e) { console.error('History worked out again failed', e); return data.history || []; }
    };
    /* The net worth line, today included (live). */
    window.netWorthSeries = function () {
      if (!on()) {
        const pts = (data.history || []).filter(h => h.date && typeof h.netWorth === 'number' && h.date < todayYmd()).map(h => ({ date: h.date, v: h.netWorth }));
        pts.push({ date: todayYmd(), v: netWorthTotal() });
        return pts.sort(nwByDate);
      }
      try { const m = work(); return nwSeriesLive(m.entries, Object.assign({}, m.o, { liveToday: netWorthTotal() })); }
      catch (e) { console.error('Net worth line failed', e); return []; }
    };
  })();
}
