/* A recurring payment that comes a few days early (22 Dec 2026, the user's choice): it counts for
   the month it was planned for, that month isn't expected again, the Forecast and payday move on.
   Invented values only. */
const { test, expect } = require('@playwright/test');
const { openApp } = require('./helpers');

const addTx = (page, p) => page.evaluate(pp => { openTxForm(null, pp); saveTxForm(); if (ui.modal) closeModal(); }, p);
const pay = date => ({ type: 'income', categoryId: 'inc_salary', amount: '9000', comment: 'Demo Big Pay', accountId: 'acc_demo1', date, nature: 'Fixed' });
const SERIES = 'rs_income_demobigpay';

test('an early salary counts for next month, and everything follows', async ({ page }) => {
  const errors = await openApp(page);
  await page.clock.setFixedTime(new Date('2026-10-25T10:00:00'));
  await addTx(page, pay('2026-09-01'));
  await addTx(page, pay('2026-10-01'));
  const bal0 = await page.evaluate(() => accountById('acc_demo1').balance);
  // November's pay comes on 25 Oct, a week before its day.
  await addTx(page, pay('2026-10-25'));
  const r = await page.evaluate(id => {
    const x = activeRecurringSeries().find(s => s.id === id);
    const early = data.budgetTransactions.find(t => t.recurringId === id && t.date === '2026-10-25');
    const F = forecastData(60, null);
    return {
      forMonth: early.forMonth, oct: recurringMonthState(x, '2026-10').state, nov: recurringMonthState(x, '2026-11').state,
      inOct: monthTransactions(new Date(2026, 9, 1)).some(t => t.id === early.id), inNov: monthTransactions(new Date(2026, 10, 1)).some(t => t.id === early.id),
      fc: F.events.filter(e => e.label === 'Demo Big Pay').map(e => e.date), payday: safeSpendNow().payday, bal: accountById('acc_demo1').balance,
    };
  }, SERIES);
  expect(r.forMonth).toBe('2026-11');
  expect([r.oct, r.nov]).toEqual(['paid', 'paid']);
  expect([r.inOct, r.inNov]).toEqual([false, true]);
  expect(r.fc).toEqual(['2026-12-01']); // not 1 Nov again
  expect(r.payday).toBe('2026-12-01');
  expect(r.bal).toBeCloseTo(bal0 + 9000, 2); // the balance moved on the day it came

  // The form says so, and you can put it back in October: November is expected again.
  await page.evaluate(id => { const t = data.budgetTransactions.find(x => x.recurringId === id && x.date === '2026-10-25'); openTxForm(t.id); }, SERIES);
  await page.evaluate(() => { ui.modal.payload.step = 3; render(); });
  await expect(page.locator('#tx-early')).toContainText('it counts for November');
  await page.locator('#tx-early').getByRole('button', { name: 'Count it in October' }).click();
  await expect(page.locator('#tx-early')).toContainText('Counts for October');
  await page.evaluate(() => saveTxForm());
  const back = await page.evaluate(id => {
    const x = activeRecurringSeries().find(s => s.id === id);
    return { forMonth: data.budgetTransactions.find(t => t.recurringId === id && t.date === '2026-10-25').forMonth, nov: recurringMonthState(x, '2026-11').state,
      fc: forecastData(60, null).events.filter(e => e.label === 'Demo Big Pay').map(e => e.date), payday: safeSpendNow().payday };
  }, SERIES);
  expect(back.forMonth).toBe('2026-10');
  expect(back.nov).not.toBe('paid');
  expect(back.fc).toEqual(['2026-11-01', '2026-12-01']);
  expect(back.payday).toBe('2026-11-01');
  expect(errors).toEqual([]);
});

test('deleting an early payment makes next month expected again; a normal one is left alone', async ({ page }) => {
  const errors = await openApp(page);
  await page.clock.setFixedTime(new Date('2026-10-25T10:00:00'));
  await addTx(page, pay('2026-09-01'));
  // Too far from 1 Nov (more than 10 days): an ordinary payment of its own month.
  await addTx(page, pay('2026-10-12'));
  expect(await page.evaluate(id => data.budgetTransactions.find(t => t.recurringId === id && t.date === '2026-10-12').forMonth, SERIES)).toBeUndefined();
  await addTx(page, pay('2026-10-24'));
  const early = await page.evaluate(id => data.budgetTransactions.find(t => t.recurringId === id && t.date === '2026-10-24'), SERIES);
  expect(early.forMonth).toBe('2026-11');
  await page.evaluate(id => { window.confirm = () => true; deleteBudgetTx(id); }, early.id);
  const r = await page.evaluate(id => ({ last: data.recurring[id].lastMonth, fc: forecastData(60, null).events.filter(e => e.label === 'Demo Big Pay').map(e => e.date) }), SERIES);
  expect(r.last).toBe('2026-10');
  expect(r.fc[0]).toBe('2026-11-01');
  expect(errors).toEqual([]);
});
