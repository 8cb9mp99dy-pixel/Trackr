/* The month report for an AI (10 Dec 2026): the month against before, categories, shops, new
   names, the close, every transaction as CSV. Invented values only. */
const test = require('node:test');
const assert = require('node:assert');
const { monthReportMd } = require('../../month-report.js');

const tx = (date, type, eur, name, cat, extra) => Object.assign({ date, type, eur, amount: eur, ccy: 'EUR', name, key: name.toLowerCase(), cat, sub: '', account: 'Demo Bank', pocket: '', from: '', to: '', recurring: false, invest: 0 }, extra);
const input = () => ({
  ym: '2026-11', label: 'November 2026', made: '2026-12-01 09:00', ccy: 'EUR',
  txs: [
    tx('2026-09-01', 'income', 2000, 'Demo Pay', 'Salary'),
    tx('2026-09-05', 'expense', 100, 'Demo Market', 'Groceries'),
    tx('2026-10-01', 'income', 2000, 'Demo Pay', 'Salary'),
    tx('2026-10-05', 'expense', 200, 'Demo Market', 'Groceries'),
    tx('2026-11-01', 'income', 2000, 'Demo Pay', 'Salary'),
    tx('2026-11-03', 'expense', 300, 'Demo Market', 'Groceries'),
    tx('2026-11-08', 'expense', 15.5, 'Demo Stream, Inc', 'Subscriptions', { recurring: true }),
    tx('2026-11-20', 'transfer', 500, 'To broker', '', { from: 'Demo Bank', to: 'Demo Broker', invest: 1 }),
    tx('2026-11-22', 'expense', 12, 'Demo | Cafe', 'Eating out', { ccy: 'CHF', amount: 11.2 }),
  ],
  close: { status: 'closed', closedAt: '2026-12-01', note: 'Quiet month', places: [
    { group: 'Bank account', name: 'Demo Bank', ccy: 'EUR', start: 1000, in: 2000, out: 827.5, end: 2172.5, bank: 2172.5, how: 'match', gap: 0 },
    { group: 'Cash', name: 'Wallet', ccy: 'EUR', start: 50, in: 0, out: 0, end: 50, bank: 40, how: 'accept', gap: -10 },
  ] },
  netWorthByMonth: { '2026-11': 12345.67 }, netWorth: 12400,
  wealth: [{ type: 'Bank account', value: 9000, share: 72.6 }], goals: [{ name: 'Demo trip', target: 1000, saved: 400, pct: 40, date: '2027-06-01', status: 'on track' }],
  recurring: [{ name: 'Demo Stream', type: 'expense', cat: 'Subscriptions', eur: 15.5, rhythm: 'Every month', perMonth: 15.5 }],
});

test('the month against the month before and the usual', () => {
  const md = monthReportMd(input());
  assert.match(md, /^# Trackr: November 2026/);
  assert.match(md, /answer in French/);
  // Spending: Nov 327.50, Oct 200, usual 3 = (200 + 100) / 2 = 150 (only tracked months).
  assert.match(md, /\| Spending \| 327\.50 \| 200\.00 \| 150\.00 \| 150\.00 \|/);
  assert.match(md, /\| Invested \| 500\.00 \| 0\.00 \|/);
  assert.match(md, /\| Groceries \| 300\.00 \| 200\.00 \| 150\.00 \| 150\.00 \| 100\.0% \|/);
  assert.match(md, /\| Subscriptions \| 15\.50 \| 0\.00 \| 0\.00 \| 0\.00 \| new \|/);
});

test('the close, new names, a pipe in a name, and every transaction as CSV', () => {
  const md = monthReportMd(input());
  assert.match(md, /\| Cash \| Wallet \| EUR \| 50\.00 \| 0\.00 \| 0\.00 \| 50\.00 \| 40\.00 \| gap of 10\.00 kept as not explained \|/);
  assert.match(md, /"Quiet month"/);
  const fresh = md.split('## New names')[1].split('##')[0];
  assert.match(fresh, /Demo Stream, Inc/);
  assert.doesNotMatch(fresh, /Demo Market/);
  assert.match(md, /\| Demo \/ Cafe \|/);
  assert.match(md, /\| 2026-11 \| 2000\.00 \| 327\.50 \| 1672\.50 \| 83\.6% \| 500\.00 \| 12345\.67 \| 5 \|/);
  const csv = md.split('```csv\n')[1].split('\n```')[0].split('\n');
  assert.strictEqual(csv.length, 10);
  assert.ok(csv.includes('2026-11-08,expense,Subscriptions,,"Demo Stream, Inc",15.50,15.50,EUR,Demo Bank,,,,1,0,2026-11'));
  assert.ok(csv.includes('2026-11-22,expense,Eating out,,Demo | Cafe,12.00,11.20,CHF,Demo Bank,,,,0,0,2026-11'));
});

test('an early salary counts for the month it was planned for', () => {
  const R = input();
  // November's pay came on 28 Oct: October has two days of pay on the calendar, but one each month.
  R.txs = R.txs.filter(t => t.date !== '2026-11-01').concat([tx('2026-10-28', 'income', 2000, 'Demo Pay', 'Salary', { recurring: true, ym: '2026-11' })]);
  const md = monthReportMd(R);
  assert.match(md, /\| Income \| 2000\.00 \| 2000\.00 \|/);
  assert.match(md, /yes, came early \(on 2026-10-28\)/);
  assert.ok(md.includes('2026-10-28,income,Salary,,Demo Pay,2000.00,2000.00,EUR,Demo Bank,,,,1,0,2026-11'));
});

test('a month not closed says so, and nothing breaks without data', () => {
  const R = input(); R.close = { status: 'open' }; R.txs = []; R.wealth = []; R.goals = []; R.recurring = [];
  const md = monthReportMd(R);
  assert.match(md, /not closed yet/);
  assert.match(md, /_Nothing\._/);
});
