/* Debts worked out (4 Dec 2026): with a monthly payment, what you owe today follows interest and
   payments, with the day it's paid off; without one, it stays what you typed. */
const { test, expect } = require('@playwright/test');
const { openApp } = require('./helpers');

test('a debt with a monthly payment follows itself; one without stays as typed', async ({ page }) => {
  const errors = await openApp(page);
  await page.evaluate(() => { goWealthSection('liabilities'); openLiabilityForm(); });
  const m = page.locator('.modal');
  await m.locator('#lb-name').fill('Demo Card Debt');
  await m.locator('#lb-amount').fill('1000');
  await m.locator('#lb-asof').fill('2026-07-18');
  await m.locator('#lb-rate').fill('12');
  await m.locator('#lb-monthly').fill('100');
  await m.locator('#lb-payday').fill('1');
  await expect(m.locator('#lb-preview')).toContainText('Owed today');
  await expect(m.locator('#lb-preview')).toContainText('interest still to pay');
  await m.getByRole('button', { name: 'Save' }).click();
  const owed = await page.evaluate(() => debtNow(data.liabilities.find(l => l.name === 'Demo Card Debt')));
  expect(owed).toBeCloseTo(((1000 * 1.01 - 100) * 1.01 - 100) * 1.01 - 100, 2); // Aug, Sep, Oct payments
  await expect(page.locator('body')).toContainText('paid off');
  const nw = await page.evaluate(() => netWorthTotal());
  await page.evaluate(() => { data.liabilities.push({ id: 'debt_plain', name: 'Demo Plain', amount: 50, currency: 'EUR', rate: 10 }); render(); });
  expect(await page.evaluate(() => netWorthTotal())).toBeCloseTo(nw - 50, 2);
  expect(errors).toEqual([]);
});
