/* Debts worked out: interest each month, then the payment; paid-off day; old debts don't move.
   Invented numbers only. */
const test = require('node:test');
const assert = require('node:assert/strict');
const { debtAt, debtPayoff, debtMonthsBetween } = require('../../debts.js');

test('payment days between two dates', () => {
  assert.equal(debtMonthsBetween('2026-01-10', '2026-01-31', 15), 1);
  assert.equal(debtMonthsBetween('2026-01-20', '2026-02-14', 15), 0);
  assert.equal(debtMonthsBetween('2026-01-20', '2026-02-15', 15), 1);
  assert.equal(debtMonthsBetween('2026-01-01', '2027-01-01', 1), 12);
  assert.equal(debtMonthsBetween('2026-05-01', '2026-04-01', 1), 0);
});

test('without a monthly payment a debt stays what you typed', () => {
  assert.equal(debtAt({ amount: 1000, rate: 12, asOf: '2026-01-01' }, '2026-12-01'), 1000);
});

test('interest each month, then the payment; never below zero', () => {
  const l = { amount: 1000, rate: 12, monthly: 100, payDay: 1, asOf: '2026-01-01' };
  assert.equal(debtAt(l, '2026-01-01'), 1000);
  assert.equal(debtAt(l, '2026-02-01'), 910);       // 1000 × 1.01 − 100
  assert.equal(debtAt(l, '2026-03-01'), 819.1);     // 910 × 1.01 − 100
  assert.equal(debtAt(l, '2030-01-01'), 0);
});

test('paid off: months, the day, the interest left; a payment under the interest never ends', () => {
  const P = debtPayoff({ amount: 1000, rate: 0, monthly: 250, payDay: 5, asOf: '2026-01-01' }, '2026-01-01');
  assert.deepEqual([P.months, P.interest, P.until], [4, 0, '2026-04-05']);
  const Q = debtPayoff({ amount: 1000, rate: 12, monthly: 100, payDay: 1, asOf: '2026-01-01' }, '2026-01-01');
  assert.equal(Q.months, 11);
  assert.ok(Q.interest > 50 && Q.interest < 60);
  assert.equal(debtPayoff({ amount: 1000, rate: 24, monthly: 10, asOf: '2026-01-01' }, '2026-01-01').months, null);
});
