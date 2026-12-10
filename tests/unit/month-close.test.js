/* The month close (10 Dec 2026): balances on a day, one month like a bank statement, what may
   explain a gap, which month is due, what is locked, each place's state. Invented values only. */
const test = require('node:test');
const assert = require('node:assert');
const { balValuesAt, balMonth, balGapHints } = require('../../balances.js');
const { monthEnd, ymAdd, closeDue, closeLockDate, closePlaceState } = require('../../monthclose.js');

const ENV = { today: '2026-12-10', fx: a => a, linkedAccountId: () => null };
const doc = () => ({
  accounts: [{ id: 'acc_a', name: 'Demo Bank', currency: 'EUR', balance: 0, openingBalance: 500, openingDate: '2026-10-15', pockets: [{ id: 'pk_1', name: 'Demo Trip', amountSaved: 0, openingAmount: 20, openingDate: '2026-11-20' }] }],
  brokers: [], cryptoExchangeCash: [], investmentTransactions: [],
  budgetTransactions: [
    { id: 'a', type: 'expense', accountId: 'acc_a', currency: 'EUR', amount: 40, date: '2026-10-20', comment: 'Demo Shop' },
    { id: 'b', type: 'income', accountId: 'acc_a', currency: 'EUR', amount: 100, date: '2026-11-01', comment: 'Demo Pay' },
    { id: 'c', type: 'expense', accountId: 'acc_a', currency: 'EUR', amount: 12.5, date: '2026-11-15', comment: 'Demo Cafe' },
    { id: 'd', type: 'expense', accountId: 'acc_a', currency: 'EUR', amount: 12.5, date: '2026-11-15', comment: 'Demo Cafe' },
    { id: 'e', type: 'transfer', from: 'acc:acc_a', to: 'pk:acc_a:pk_1', currency: 'EUR', amount: 30, date: '2026-11-25', comment: 'To trip' },
    { id: 'f', type: 'expense', accountId: 'acc_a', currency: 'EUR', amount: 5, date: '2026-12-02', comment: 'Demo Bakery' },
  ],
});

test('balances at the end of a day: the start plus the moves up to it; none before the start', () => {
  const at = d => balValuesAt(doc(), ENV, d).values;
  assert.deepEqual([at('2026-10-14')['acc:acc_a'], at('2026-10-31')['acc:acc_a'], at('2026-11-30')['acc:acc_a']], [null, 460, 505]);
  assert.deepEqual([at('2026-11-19')['pk:acc_a:pk_1'], at('2026-11-30')['pk:acc_a:pk_1']], [null, 50]);
});

test('one month like a statement: start, in, out, end, the balance after each move', () => {
  const m = balMonth(doc(), ENV, 'acc:acc_a', '2026-11');
  assert.deepEqual([m.start, m.in, m.out, m.end, m.first, m.last], [460, 100, 55, 505, '2026-11-01', '2026-11-30']);
  assert.deepEqual(m.rows.map(r => [r.tx.id, r.after]), [['b', 560], ['c', 547.5], ['d', 535], ['e', 505]]);
  const oct = balMonth(doc(), ENV, 'acc:acc_a', '2026-10');
  assert.deepEqual([oct.startsHere, oct.startDate, oct.start, oct.end], [true, '2026-10-15', 500, 460]);
  assert.equal(balMonth(doc(), ENV, 'acc:acc_a', '2026-09'), null);
});

test('what may explain a gap: twice the same, or a move of exactly that amount', () => {
  const rows = balMonth(doc(), ENV, 'acc:acc_a', '2026-11').rows;
  const bankHasMore = balGapHints(rows, 12.5).map(h => [h.id, h.why]);
  assert.deepEqual(bankHasMore, [['c', 'twice'], ['d', 'twice']]);
  assert.deepEqual(balGapHints(rows, -100).map(h => [h.id, h.why]), [['b', 'same'], ['c', 'twice'], ['d', 'twice']]);
  assert.deepEqual(balGapHints(rows, 0), []);
});

test('which month is due, what is locked, and each balance\'s state', () => {
  assert.equal(monthEnd('2026-02'), '2026-02-28');
  assert.equal(monthEnd('2026-12'), '2026-12-31');
  assert.equal(ymAdd('2026-12', 1), '2027-01');
  assert.equal(closeDue('2026-12-31', '2026-12', {}), null, 'December is not over');
  assert.equal(closeDue('2027-01-01', '2026-12', {}), '2026-12', 'asked from the 1st');
  assert.equal(closeDue('2027-03-02', '2026-12', { '2026-12': { locked: true } }), '2027-01', 'the oldest first');
  assert.equal(closeDue('2027-01-05', '2026-12', { '2026-12': { locked: true } }), null);
  assert.equal(closeLockDate({ '2026-12': { locked: true }, '2027-01': { locked: false, note: 'x' } }), '2026-12-31');
  assert.equal(closeLockDate({ '2026-10': { at: 'x', note: 'an old check' } }), '', 'an old month-end check locks nothing');
  assert.deepEqual(closePlaceState(100, {}), { state: 'todo', gap: null, done: false });
  assert.deepEqual(closePlaceState(100, { bank: 100 }), { state: 'match', gap: 0, done: true });
  assert.deepEqual(closePlaceState(100, { bank: 87.6 }), { state: 'gap', gap: -12.4, done: false });
  assert.deepEqual(closePlaceState(100, { bank: 87.6, accept: -12.4 }), { state: 'accept', gap: -12.4, done: true });
  assert.deepEqual(closePlaceState(90, { bank: 87.6, accept: -12.4 }).state, 'gap', 'Trackr moved since: decide again');
  assert.deepEqual(closePlaceState(100, { skip: true }).state, 'skip');
});
