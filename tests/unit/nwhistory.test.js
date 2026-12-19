/* The history worked out again from the transactions (overhaul, 19 Dec 2026): a transaction dated
   in the past moves every day from its own date on, and none before. Invented values only. */
const test = require('node:test');
const assert = require('node:assert');
const { balValuesOn } = require('../../balances.js');
const { nwHistoryLive, nwSeriesLive } = require('../../nwhistory.js');

const ENV = { today: '2026-12-31', fx: (a, f, t) => (f === t ? a : f === 'GBP' && t === 'EUR' ? a * 1.2 : t === 'GBP' && f === 'EUR' ? a / 1.2 : a), linkedAccountId: () => null };
const doc = extra => ({
  accounts: [
    { id: 'a', name: 'Demo Bank', currency: 'EUR', balance: 0, openingBalance: 1000, openingDate: '2026-12-01', pockets: [{ id: 'p', name: 'Demo Trip', amountSaved: 0, openingAmount: 100, openingDate: '2026-12-01' }] },
    { id: 'g', name: 'Demo Pounds', currency: 'GBP', balance: 0, openingBalance: 50, openingDate: '2026-12-01', visibleInTotals: true },
  ],
  brokers: [], cryptoExchangeCash: [],
  budgetTransactions: [
    { id: 't1', type: 'expense', accountId: 'a', currency: 'EUR', amount: 40, date: '2026-12-05', comment: 'Demo Shop' },
    { id: 't2', type: 'transfer', from: 'acc:a', to: 'pk:a:p', currency: 'EUR', amount: 60, date: '2026-12-20', comment: 'To trip' },
  ].concat(extra || []),
});
const KEYS = [{ pos: 'acc:a', ref: 'acc:a', ccy: 'EUR', counted: true }, { pos: 'pk:a:p', ref: 'pk:a:p', ccy: 'EUR', counted: true }, { pos: 'acc:g', ref: 'acc:g', ccy: 'GBP', counted: true }];
const eur = (v, ccy) => (ccy === 'GBP' ? v * 1.2 : v);
const back = (v, ccy) => (ccy === 'GBP' ? v / 1.2 : v);
// What was saved each day (the investments part: 500 the whole month).
const HIST = [
  { date: '2026-12-10', netWorth: 500 + 960 + 100 + 60, pos: { 'acc:a': 960, 'pk:a:p': 100, 'acc:g': 60, 'e:x': 500 }, cash: { 'acc:a': 960, 'pk:a:p': 100, 'acc:g': 50 } },
  { date: '2026-12-15', netWorth: 520 + 960 + 100 + 60, pos: { 'acc:a': 960, 'pk:a:p': 100, 'acc:g': 60, 'e:x': 520 } },
  { date: '2026-12-25', netWorth: 530 + 900 + 160 + 60, pos: { 'acc:a': 900, 'pk:a:p': 160, 'acc:g': 60, 'e:x': 530 }, cash: { 'acc:a': 900, 'pk:a:p': 160, 'acc:g': 50 } },
  { date: '2026-12-31', netWorth: 9999, pos: {} },
];
const live = (d, extraDates) => {
  const dates = HIST.map(h => h.date).concat(extraDates || []);
  return { today: '2026-12-31', keys: KEYS, eur, back, cashOn: balValuesOn(d, ENV, dates) };
};

test('balValuesOn: every balance at the end of each day, in one pass, null before the start', () => {
  const v = balValuesOn(doc(), ENV, ['2026-11-30', '2026-12-04', '2026-12-05', '2026-12-20']);
  assert.deepStrictEqual(v['2026-11-30'], { 'acc:a': null, 'pk:a:p': null, 'acc:g': null });
  assert.deepStrictEqual(v['2026-12-04'], { 'acc:a': 1000, 'pk:a:p': 100, 'acc:g': 50 });
  assert.deepStrictEqual(v['2026-12-05'], { 'acc:a': 960, 'pk:a:p': 100, 'acc:g': 50 });
  assert.deepStrictEqual(v['2026-12-20'], { 'acc:a': 900, 'pk:a:p': 160, 'acc:g': 50 });
});

test('with nothing changed since, the saved days stay as they were (old ones too, at today\'s rate)', () => {
  const out = nwHistoryLive(HIST, live(doc()));
  assert.deepStrictEqual(out.map(h => h.netWorth), HIST.map(h => h.netWorth));
  assert.deepStrictEqual(out.map(h => h.moved), [0, 0, 0, 0]);
});

test('an expense dated 15 Dec, added on 31 Dec, moves every day from the 15th on and none before', () => {
  const d = doc([{ id: 'late', type: 'expense', accountId: 'a', currency: 'EUR', amount: 25, date: '2026-12-15', comment: 'Demo Late' }]);
  const out = nwHistoryLive(HIST, live(d));
  assert.deepStrictEqual(out.map(h => h.netWorth), [1620, 1640 - 25, 1650 - 25, 9999]);
  assert.strictEqual(out[1].pos['acc:a'], 935);
  assert.strictEqual(out[1].pos['e:x'], 520); // the investments stay as saved
  assert.strictEqual(out[1].netWorthRaw, 1640);
  assert.strictEqual(out[3].netWorth, 9999); // today's is live already
});

test('a change in another currency moves the day by its euro value; a hidden account moves nothing', () => {
  const d = doc([{ id: 'gbp', type: 'expense', accountId: 'g', currency: 'GBP', amount: 10, date: '2026-12-12', comment: 'Demo Tea' }]);
  const o = live(d);
  assert.deepStrictEqual(nwHistoryLive(HIST, o).map(h => h.netWorth), [1620, 1640 - 12, 1650 - 12, 9999]);
  o.keys = KEYS.map(k => (k.ref === 'acc:g' ? Object.assign({}, k, { counted: false }) : k));
  const out = nwHistoryLive(HIST, o);
  assert.deepStrictEqual(out.map(h => h.netWorth), [1620, 1640, 1650, 9999]);
  assert.strictEqual(out[1].pos['acc:g'], 48); // its own line still moves
});

test('deleting a past transaction moves the days after it back up', () => {
  const d = doc(); d.budgetTransactions = d.budgetTransactions.filter(t => t.id !== 't1');
  assert.deepStrictEqual(nwHistoryLive(HIST, live(d)).map(h => h.netWorth), [1660, 1680, 1690, 9999]);
});

test('the line: a day with a move but no snapshot gets its own point; today is live', () => {
  const d = doc([{ id: 'late', type: 'expense', accountId: 'a', currency: 'EUR', amount: 25, date: '2026-12-18', comment: 'Demo Late' }]);
  const o = live(d, ['2026-12-18', '2026-12-20']);
  const entries = nwHistoryLive(HIST, o);
  const pts = nwSeriesLive(entries, Object.assign({}, o, { moveDates: ['2026-12-18', '2026-12-20', '2026-12-10'], liveToday: 1700 }));
  assert.deepStrictEqual(pts.map(p => [p.date, p.v]), [
    ['2026-12-10', 1620], ['2026-12-15', 1640], ['2026-12-18', 1615], ['2026-12-20', 1615], ['2026-12-25', 1625], ['2026-12-31', 1700],
  ]);
  assert.ok(pts.find(p => p.date === '2026-12-18').between);
});
