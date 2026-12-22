/* ===================== Month report for an AI (10 Dec 2026) =====================
 * Asked for on 10 Dec 2026: once a month is closed, a file lands in Downloads that an AI outside
 * Trackr can read to find trends in all the user's data (spending, shops, categories, months).
 *
 * One Markdown file (`Trackr-<month>-for-AI.md`): plain text any AI reads without tools.
 *   - first, what the file is, how to read it and what to look for (the questions to answer);
 *   - the month against the month before and the usual of the last 3 and 12 months;
 *   - the close (each balance against the bank), spending by category over 12 months, shops,
 *     new names, the biggest expenses, recurring items, what you own, goals, every month so far;
 *   - the month's transactions, then every transaction ever as CSV.
 * Downloaded by itself when a month is closed (monthclose.js), and again from the closed month,
 * Budget → Accounts & close, or the palette. Real amounts, so it asks first when the eye hides them.
 * The invested loan is left out (not the user's money).
 *
 * Pure: `monthReportMd(R)` turns plain rows into the text (Node-tested). The app gathers them.
 */
function monthReportMd(R) {
  const ymAddL = (ym, n) => { const y = +ym.slice(0, 4), m = +ym.slice(5, 7) - 1 + n; const d = new Date(y, m, 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; };
  const n2 = v => (v == null || !isFinite(+v) ? '' : (Math.round(+v * 100) / 100).toFixed(2));
  const p1 = v => (v == null || !isFinite(+v) ? '' : `${(Math.round(+v * 10) / 10).toFixed(1)}%`);
  const cell = v => String(v == null ? '' : v).replace(/\|/g, '/').replace(/[\r\n]+/g, ' ').trim();
  const table = (head, rows) => (rows.length
    ? [`| ${head.map(cell).join(' | ')} |`, `|${head.map(() => '---').join('|')}|`].concat(rows.map(r => `| ${r.map(cell).join(' | ')} |`)).join('\n')
    : '_Nothing._');
  const csvCell = v => { const s = String(v == null ? '' : v); return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const tYm = t => t.ym || t.date.slice(0, 7); // an early payment counts for the month it was planned for
  const chg = (now, before) => (before > 0.005 ? p1((now - before) / before * 100) : now > 0.005 ? 'new' : '');

  const ym = R.ym, prev = ymAddL(ym, -1), txs = (R.txs || []).filter(t => t.date).slice().sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  const firstYm = txs.length ? txs[0].date.slice(0, 7) : ym;
  // Months: income, spending, invested, per month; spending per category per month.
  const by = {}, cat = {}, catIn = {};
  const M = m => (by[m] = by[m] || { inc: 0, out: 0, inv: 0, n: 0 });
  txs.forEach(t => {
    const m = tYm(t), o = M(m), eur = +t.eur || 0;
    o.n++;
    if (t.type === 'income') { o.inc += eur; const c = t.cat || 'No category'; (catIn[c] = catIn[c] || {})[m] = (catIn[c][m] || 0) + eur; }
    if (t.type === 'expense') { o.out += eur; const c = t.cat || 'No category'; (cat[c] = cat[c] || {})[m] = (cat[c][m] || 0) + eur; }
    if (t.invest) o.inv += t.invest * eur;
  });
  // The months before this one that are tracked (never before the first transaction).
  const before = k => { const out = []; for (let i = 1; i <= k; i++) { const m = ymAddL(ym, -i); if (m >= firstYm) out.push(m); } return out; };
  const b3 = before(3), b12 = before(12);
  const avg = (list, f) => (list.length ? list.reduce((s, m) => s + f(m), 0) / list.length : null);
  const cur = by[ym] || { inc: 0, out: 0, inv: 0, n: 0 }, pv = by[prev] || { inc: 0, out: 0, inv: 0, n: 0 };
  const rate = o => (o.inc > 0 ? (o.inc - o.out) / o.inc * 100 : null);
  const f = k => m => (by[m] || {})[k] || 0;

  const L = [];
  L.push(`# Trackr: ${R.label} — monthly report for an AI`, '');
  L.push(`Made on ${R.made}. Month: ${ym}. Base currency: ${R.ccy || 'EUR'}. Transactions in the whole file: ${txs.length} (from ${txs.length ? txs[0].date : '—'} to ${txs.length ? txs[txs.length - 1].date : '—'}).`, '');
  L.push('## For the AI reading this', '');
  L.push('This file comes from Trackr, a personal finance app used by one person living in the EU. It is exported once a month, right after the month is closed (every balance checked against the bank). Please analyse it and tell the person, simply and briefly:', '');
  L.push('1. How this month went compared with the month before and with their usual (savings rate, spending, income, investing).');
  L.push('2. The trends: which categories and shops grow or shrink over the last months, and anything that keeps rising.');
  L.push('3. Anything unusual: one-off big expenses, new names (a new subscription?), something paid twice, a category far above its usual.');
  L.push('4. Recurring costs worth questioning, with what cutting them would save per year.');
  L.push('5. Two or three concrete things to do next month.', '');
  L.push('The person reads French: answer in French unless they ask otherwise. Do not give personalised investment advice; spending, saving and habits are the point.', '');
  L.push('How to read the numbers:', '');
  L.push('- Amounts are in EUR (a payment in another currency is converted at the rate of its own day; the original amount is in the CSV). Dot as decimal separator.');
  L.push('- Income and spending are positive numbers. Transfers move money between the person\'s own accounts, pockets, brokers and exchanges: they are neither income nor spending.');
  L.push('- "Invested" counts only the transactions the person marked as investing (a transfer back out of a broker counts as minus).');
  L.push('- "Usual (3 months)" and "Usual (12 months)" are monthly averages of the months before this one (only months Trackr has data for).');
  L.push('- A bank loan whose money is invested apart is not the person\'s money: it is left out everywhere in this file.', '');

  L.push(`## ${R.label} at a glance`, '');
  L.push(table(['', R.label, prev, 'Usual (3 months)', 'Usual (12 months)'], [
    ['Income', n2(cur.inc), n2(pv.inc), n2(avg(b3, f('inc'))), n2(avg(b12, f('inc')))],
    ['Spending', n2(cur.out), n2(pv.out), n2(avg(b3, f('out'))), n2(avg(b12, f('out')))],
    ['Kept (income − spending)', n2(cur.inc - cur.out), n2(pv.inc - pv.out), n2(avg(b3, m => f('inc')(m) - f('out')(m))), n2(avg(b12, m => f('inc')(m) - f('out')(m)))],
    ['Savings rate', p1(rate(cur)), p1(rate(pv)), p1(avg(b3.filter(m => f('inc')(m) > 0), m => rate(by[m]))), p1(avg(b12.filter(m => f('inc')(m) > 0), m => rate(by[m])))],
    ['Invested', n2(cur.inv), n2(pv.inv), n2(avg(b3, f('inv'))), n2(avg(b12, f('inv')))],
    ['Transactions', cur.n, pv.n, '', ''],
  ]), '');
  if (R.netWorth != null) L.push(`Net worth today (without the loan): ${n2(R.netWorth)} EUR.`, '');

  const C = R.close || {};
  L.push('## The month close', '');
  if (C.status === 'closed') {
    L.push(`Closed on ${C.closedAt || '—'}. For each place: its balance in Trackr on the 1st and on the last day, what the bank showed on the last day, and what was decided ("matches", "gap kept as not explained" = a correction was recorded, "ignored this month").`, '');
    L.push(table(['Group', 'Place', 'Currency', 'On the 1st', 'Came in', 'Went out', 'Trackr on last day', 'Bank on last day', 'Decision'],
      (C.places || []).map(p => [p.group, p.name, p.ccy, n2(p.start), n2(p.in), n2(p.out), n2(p.end), p.bank == null ? '' : n2(p.bank),
        p.how === 'match' ? 'matches' : p.how === 'accept' ? `gap of ${n2(Math.abs(p.gap))} kept as not explained` : p.how === 'skip' ? 'ignored this month' : '']) ), '');
  } else L.push('This month is not closed yet: balances were not checked against the bank.', '');
  if (C.note) L.push(`The person's note on the month: "${cell(C.note)}"`, '');

  // Spending by category: this month, the month before, the usuals, then the last 12 months.
  const last12 = []; for (let i = 11; i >= 0; i--) { const m = ymAddL(ym, -i); if (m >= firstYm) last12.push(m); }
  const catRows = Object.keys(cat).map(c => {
    const g = m => cat[c][m] || 0, a3 = avg(b3, g), a12 = avg(b12, g);
    return { c, now: g(ym), prev: g(prev), a3, a12, tot12: last12.reduce((s, m) => s + g(m), 0) };
  }).filter(r => r.tot12 > 0.005 || r.now > 0.005).sort((a, b) => b.now - a.now || b.tot12 - a.tot12);
  L.push('## Spending by category', '');
  L.push(table(['Category', R.label, prev, 'Usual (3 months)', 'Usual (12 months)', 'vs usual (12 months)', 'Share of the month'],
    catRows.map(r => [r.c, n2(r.now), n2(r.prev), n2(r.a3), n2(r.a12), r.a12 != null ? chg(r.now, r.a12) : '', cur.out > 0 ? p1(r.now / cur.out * 100) : ''])), '');
  L.push('### Spending by category, month by month (last 12 months)', '');
  L.push(table(['Category'].concat(last12), catRows.filter(r => r.tot12 > 0.005).map(r => [r.c].concat(last12.map(m => n2(cat[r.c][m] || 0))))), '');
  const inRows = Object.keys(catIn).map(c => ({ c, now: catIn[c][ym] || 0, a12: avg(b12, m => catIn[c][m] || 0) })).filter(r => r.now > 0.005 || (r.a12 || 0) > 0.005).sort((a, b) => b.now - a.now);
  L.push('## Income by category', '');
  L.push(table(['Category', R.label, 'Usual (12 months)'], inRows.map(r => [r.c, n2(r.now), n2(r.a12)])), '');

  // Shops: expenses grouped by name (as the app groups them).
  const shops = {}, seenBefore = new Set();
  txs.forEach(t => {
    if (t.type !== 'expense') return;
    const k = t.key || String(t.name || '').toLowerCase().trim(); if (!k) return;
    const m = tYm(t);
    if (m < ym) seenBefore.add(k);
    const s = shops[k] = shops[k] || { names: {}, now: 0, nNow: 0, y: 0, nY: 0, cat: t.cat || '' };
    s.names[t.name] = (s.names[t.name] || 0) + 1;
    if (m === ym) { s.now += +t.eur || 0; s.nNow++; }
    if (last12.includes(m)) { s.y += +t.eur || 0; s.nY++; }
  });
  const shopName = s => Object.entries(s.names).sort((a, b) => b[1] - a[1])[0][0];
  const shopList = Object.entries(shops).map(([k, s]) => Object.assign({ k, name: shopName(s) }, s));
  L.push(`## Where the money went in ${R.label} (by name)`, '');
  L.push(table(['Name', 'Category', 'Spent', 'Times', 'Last 12 months', 'Times in 12 months'], shopList.filter(s => s.nNow).sort((a, b) => b.now - a.now).slice(0, 25).map(s => [s.name, s.cat, n2(s.now), s.nNow, n2(s.y), s.nY])), '');
  L.push('## Top names over the last 12 months', '');
  L.push(table(['Name', 'Category', 'Spent', 'Times', 'Per month on average'], shopList.filter(s => s.nY).sort((a, b) => b.y - a.y).slice(0, 25).map(s => [s.name, s.cat, n2(s.y), s.nY, n2(s.y / Math.max(1, last12.length))])), '');
  const fresh = shopList.filter(s => s.nNow && !seenBefore.has(s.k)).sort((a, b) => b.now - a.now);
  L.push(`## New names in ${R.label} (never seen before)`, '');
  L.push(table(['Name', 'Category', 'Spent', 'Times'], fresh.map(s => [s.name, s.cat, n2(s.now), s.nNow])), '');
  const monthTx = txs.filter(t => tYm(t) === ym);
  L.push(`## The 10 biggest expenses of ${R.label}`, '');
  L.push(table(['Date', 'Name', 'Category', 'EUR'], monthTx.filter(t => t.type === 'expense').sort((a, b) => b.eur - a.eur).slice(0, 10).map(t => [t.date, t.name, [t.cat, t.sub].filter(Boolean).join(' › '), n2(t.eur)])), '');

  L.push('## Recurring items (bills, subscriptions, salary, standing transfers)', '');
  L.push(table(['Name', 'Type', 'Category', 'Amount EUR', 'Repeats', 'EUR per month', 'EUR per year'], (R.recurring || []).map(x => [x.name, x.type, x.cat, n2(x.eur), x.rhythm, n2(x.perMonth), n2(x.perMonth * 12)])), '');
  L.push('## What the person owns today (without the loan)', '');
  L.push(table(['Type', 'Value EUR', 'Share'], (R.wealth || []).map(w => [w.type, n2(w.value), p1(w.share)])), '');
  L.push('## Goals', '');
  L.push(table(['Goal', 'Target EUR', 'Saved EUR', 'Progress', 'Aim date', 'Status'], (R.goals || []).map(g => [g.name, n2(g.target), n2(g.saved), p1(g.pct), g.date || '', g.status || ''])), '');

  L.push('## Every month so far', '');
  const allMonths = Object.keys(by).filter(m => m <= ym).sort();
  L.push(table(['Month', 'Income', 'Spending', 'Kept', 'Savings rate', 'Invested', 'Net worth at month end', 'Transactions'],
    allMonths.map(m => { const o = by[m]; return [m, n2(o.inc), n2(o.out), n2(o.inc - o.out), p1(rate(o)), n2(o.inv), n2((R.netWorthByMonth || {})[m]), o.n]; })), '');

  L.push(`## Every transaction of ${R.label}`, '');
  L.push(table(['Date', 'Type', 'Category', 'Name', 'EUR', 'Paid', 'Account / from → to', 'Recurring', 'Invested'],
    monthTx.map(t => [t.date, t.type, [t.cat, t.sub].filter(Boolean).join(' › '), t.name, n2(t.eur), t.ccy && t.ccy !== 'EUR' ? `${n2(t.amount)} ${t.ccy}` : '',
      t.type === 'transfer' ? `${t.from} → ${t.to}` : [t.account, t.pocket].filter(Boolean).join(' · '), t.recurring ? (tYm(t) !== t.date.slice(0, 7) ? `yes, came early (on ${t.date})` : 'yes') : '', t.invest ? 'yes' : ''])), '');

  L.push('## All transactions (CSV)', '');
  L.push('Every transaction Trackr holds, oldest first. Columns: date, type (income / expense / transfer), category, sub_category, name, amount_eur, amount, currency, account, pocket, from, to, recurring (1 = yes), invested (1, or -1 for money taken back out of investing), budget_month (the month it counts for: a recurring payment that came a few days early counts for the month it was planned for).', '');
  L.push('```csv');
  L.push('date,type,category,sub_category,name,amount_eur,amount,currency,account,pocket,from,to,recurring,invested,budget_month');
  txs.forEach(t => L.push([t.date, t.type, t.cat, t.sub, t.name, n2(t.eur), n2(t.amount), t.ccy, t.account, t.pocket, t.from, t.to, t.recurring ? 1 : 0, t.invest || 0, tYm(t)].map(csvCell).join(',')));
  L.push('```', '');
  L.push('_Private: this file holds the person\'s financial data. Only share it with tools they trust._', '');
  return L.join('\n');
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { monthReportMd };
} else {
  (function () {
    const safe = (fn, fb) => { try { return fn(); } catch (e) { return fb; } };
    const ymDate = ym => new Date(+ym.slice(0, 4), +ym.slice(5, 7) - 1, 1);
    const label = ym => ymDate(ym).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
    const placeLabel = ref => { if (!ref) return ''; const e = safe(() => transferEndpoint(ref), null); return e ? e.label : ''; };
    const GROUP = { bank: 'Bank account', cash: 'Cash', brk: 'Broker cash', cx: 'Exchange cash' };

    /* Everything the report needs, as plain rows. */
    window.monthReportInput = function (ym) {
      const today = todayYmd();
      const txs = (data.budgetTransactions || []).filter(t => t.date && t.date <= today).map(t => {
        const c = t.type !== 'transfer' ? categoryById(t.type, t.categoryId) : null;
        const s = c && t.subCategoryId ? (c.subcategories || []).find(x => x.id === t.subCategoryId) : null;
        return {
          date: String(t.date).slice(0, 10), ym: typeof txMonthKey === 'function' ? txMonthKey(t) : String(t.date).slice(0, 7), type: t.type, cat: c ? c.name : '', sub: s ? s.name : '', name: String(t.comment || ''), key: txNameKey(t.comment),
          eur: txEUR(t), amount: +t.amount || 0, ccy: t.currency || 'EUR',
          account: t.accountId ? (accountById(t.accountId) || {}).name || '' : '', pocket: (safe(() => txPocket(t), null) || {}).name || '',
          from: placeLabel(t.from), to: placeLabel(t.to), recurring: !!(t.recurringId || t.nature === 'Fixed'), invest: txInvestSign(t),
        };
      });
      // The close: each place, its month and what was decided.
      const x = (data.monthClose || {})[ym] || {}, close = { status: x.locked ? 'closed' : 'open', closedAt: x.closedAt ? String(x.closedAt).slice(0, 10) : '', note: x.note || '', places: [] };
      if (x.locked && typeof balancePlaces === 'function' && balancesFromTx()) {
        const at = balancesAt(monthEnd(ym));
        at.places.forEach((p, ref) => {
          const r = (x.places || {})[ref]; if (!r || !r.how) return;
          const mo = safe(() => balanceMonth(ref, ym), null);
          const acc = p.kind === 'acc' ? p.obj : p.kind === 'pk' ? accountById(p.accountId) : null;
          const group = p.kind === 'brk' ? 'brk' : p.kind === 'cx' ? 'cx' : acc && acc.kind === 'cash' ? 'cash' : 'bank';
          close.places.push({ group: GROUP[group], name: p.kind === 'pk' ? `${acc ? acc.name + ' › ' : ''}${p.obj.name}` : (p.name || (acc && acc.name) || ref),
            ccy: p.ccy, start: mo ? mo.start : null, in: mo ? mo.in : null, out: mo ? mo.out : null, end: at.values[ref], bank: r.bank, how: r.how, gap: r.gap });
        });
      }
      // Net worth at each month's end (the last daily snapshot of the month).
      const nw = {};
      (typeof historyLive === 'function' ? historyLive() : data.history || []).filter(h => h.date && isFinite(+h.netWorth)).sort((a, b) => (a.date < b.date ? -1 : 1)).forEach(h => { nw[h.date.slice(0, 7)] = +h.netWorth; });
      const rows = safe(() => wealthAssetRows(), []).filter(r => !r.loan), byType = {};
      rows.forEach(r => { byType[r.type || 'Other'] = (byType[r.type || 'Other'] || 0) + (+r.value || 0); });
      const tot = Object.values(byType).reduce((s, v) => s + v, 0) || 1;
      return {
        ym, label: label(ym), made: new Date().toISOString().slice(0, 16).replace('T', ' '), ccy: 'EUR', txs, close, netWorthByMonth: nw,
        netWorth: safe(() => netWorthTotal(), null),
        wealth: Object.entries(byType).filter(([, v]) => Math.abs(v) > 0.005).sort((a, b) => b[1] - a[1]).map(([type, value]) => ({ type, value, share: value / tot * 100 })),
        goals: (data.goals || []).map(g => { const s = typeof goalState === 'function' ? safe(() => goalState(g), {}) : {}; return { name: g.name, target: s.target != null ? s.target : g.target, saved: s.current, pct: s.pct, date: g.targetDate || '', status: s.status || '' }; }),
        recurring: safe(() => activeRecurringSeries(), []).map(r => { const t = r.model, c = t.type !== 'transfer' ? categoryById(t.type, t.categoryId) : null;
          return { name: t.comment || '', type: t.type, cat: c ? c.name : '', eur: txEUR(t), rhythm: safe(() => recurLabel(r.st), ''), perMonth: toEUR(+r.perMonth || 0, t.currency) }; }),
      };
    };
    window.monthReportName = ym => `Trackr-${ym}-for-AI.md`;
    /* Downloads the month's report. `auto`: right after the close (says so in the toast). */
    window.downloadMonthReport = function (ym, auto) {
      ym = ym || (monthLockDate() || '').slice(0, 7);
      if (!ym) { alert('Close a month first: its report comes with the close.'); return false; }
      if (typeof privacyOn === 'function' && privacyOn() && !confirm('Amounts are hidden on screen, but the report for your AI will contain the real amounts. Download it anyway?')) return false;
      try {
        const text = monthReportMd(monthReportInput(ym)), name = monthReportName(ym);
        const blob = new Blob([text], { type: 'text/markdown;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 2000);
        if (typeof safetyToast === 'function') safetyToast(`<span>${auto ? 'Month closed. ' : ''}Downloaded ${escHtml(name)}: give it to your AI for this month's trends. Keep it private.</span>`, { ms: 7000 });
        return true;
      } catch (e) {
        console.error('Month report failed', e);
        alert("The report couldn't be made: " + (e.message || e));
        return false;
      }
    };
    window.__palette.push(add => add('Actions', 'Month report for AI', 'Download the last closed month as a file an AI can analyse', () => downloadMonthReport(), 'download'));
  })();
}
