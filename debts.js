/* ===================== Debts, worked out =====================
 * Its own file, loaded after wealth.js. A debt you add (Wealth → Debts) can now follow itself
 * (asked for on 4 Dec 2026: "the maths really computed"): give it what you owe on a day, its
 * yearly rate and what you pay each month, and Trackr works out what you owe today (interest added
 * each month, then the payment taken off), when it's paid off and the interest still to pay.
 *
 * data.liabilities[] = { id, name, kind, institution, amount (what you owed on asOf), currency,
 *   rate (% a year), monthly (paid each month, optional), payDay (1–28, default 1), asOf (YYYY-MM-DD) }
 * Without a monthly payment a debt stays the amount you typed, as before (old debts don't move).
 * Payments aren't recorded in Budget by this: it's only the maths of the loan.
 *
 * debtAt, debtPayoff and debtMonthsBetween are pure (Node-tested).
 */
/* Payment days passed from `from` (exclusive) to `to` (inclusive), on day `payDay` of the month. */
function debtMonthsBetween(from, to, payDay) {
  if (!from || !to || to <= from) return 0;
  const d = Math.min(28, Math.max(1, +payDay || 1));
  const [fy, fm, fd] = from.split('-').map(Number), [ty, tm, td] = to.split('-').map(Number);
  let n = (ty - fy) * 12 + (tm - fm);
  if (fd >= d) n -= 1;          // this month's payment day was already behind `from`
  if (td >= d) n += 1;          // and `to` is on or after this month's payment day
  return Math.max(0, n);
}
/* What is owed on `ymd`: each month, interest at rate/12 is added, then the payment taken off;
   never below 0. Without a payment: the amount typed. */
function debtAt(l, ymd) {
  const B0 = Math.max(0, +(l && l.amount) || 0), P = Math.max(0, +(l && l.monthly) || 0);
  if (!(P > 0) || !l.asOf) return Math.round(B0 * 100) / 100;
  const i = Math.max(0, +l.rate || 0) / 100 / 12, n = debtMonthsBetween(l.asOf, ymd, l.payDay);
  let b = B0;
  for (let k = 0; k < n && b > 0; k++) b = Math.max(0, b * (1 + i) - P);
  return Math.round(b * 100) / 100;
}
/* From what is owed on `ymd`: the months left, the day it's paid off, the interest still to pay
   (null months when the payment doesn't even cover the interest). */
function debtPayoff(l, ymd) {
  const P = Math.max(0, +(l && l.monthly) || 0), i = Math.max(0, +(l && l.rate) || 0) / 100 / 12;
  let b = debtAt(l, ymd);
  if (!(b > 0)) return { months: 0, interest: 0, until: ymd, owed: 0 };
  if (!(P > 0) || P <= b * i + 1e-9) return { months: null, interest: null, until: null, owed: b };
  let n = 0, interest = 0;
  while (b > 0 && n < 1200) { const int = b * i; interest += int; b = Math.max(0, b + int - P); n++; }
  const [y, m] = ymd.split('-').map(Number), day = Math.min(28, Math.max(1, +l.payDay || 1));
  const end = new Date(Date.UTC(y, m - 1 + n - (+ymd.slice(8, 10) < day ? 1 : 0), day)).toISOString().slice(0, 10);
  return { months: n, interest: Math.round(interest * 100) / 100, until: end, owed: debtAt(l, ymd) };
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { debtAt, debtPayoff, debtMonthsBetween };
} else {
  window.debtNow = l => debtAt(l, todayYmd());
  /* The line under a debt in the table: what it costs and when it ends. */
  window.debtSubText = function (l) {
    if (!(+l.monthly > 0)) return l.rate ? `${l.rate}% a year` : '';
    const P = debtPayoff(l, todayYmd()), ccy = l.currency || 'EUR';
    if (P.months === 0) return 'Paid off';
    if (P.months == null) return `${fmtMoney(+l.monthly, ccy)} a month doesn't cover the interest`;
    return `${fmtMoney(+l.monthly, ccy)} a month · paid off ${ymdToDate(P.until).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })} · ${fmtMoney(P.interest, ccy)} interest left`;
  };
}
