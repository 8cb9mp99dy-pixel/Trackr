/* Wealth hub (4 Dec 2026, option C): net worth with the bank beside it and its pie, then one big
   card per island that opens its own page; the loan shows no amount; Things you own has a page. */
const { test, expect } = require('@playwright/test');
const { openApp, goPage } = require('./helpers');

test('hub: islands open their page; the loan has no amount; Things you own has its own page', async ({ page }) => {
  const errors = await openApp(page);
  await goPage(page, 'wealth');
  const hub = page.locator('.wh');
  await expect(hub.locator('.ov-bank')).toContainText('in the bank');
  await expect(hub.locator('.wh-post')).toContainText(['Stocks & ETF', 'Crypto', 'Other assets']);
  const loan = hub.locator('.wh-post.loan');
  if (await loan.count()) await expect(loan).not.toContainText('€');
  await hub.locator('.wh-post', { hasText: 'Crypto' }).click();
  expect(await page.evaluate(() => [ui.page, ui.investmentsTab])).toEqual(['investments', 'crypto']);
  await page.getByRole('button', { name: 'Wealth', exact: true }).first().click();
  await page.evaluate(() => { data.belongings = [{ id: 't1', name: 'Demo Car', kind: 'car', price: 18000, boughtOn: '2024-03-10', rate: 15, currency: 'EUR' }]; goPage('things'); });
  await expect(page.locator('.th-hero')).toContainText('Worth today');
  await expect(page.locator('.th-card')).toHaveCount(1);
  await page.evaluate(() => { togglePrivacy(); render(); });
  expect(await page.locator('.th-hero, .th-grid').allInnerTexts().then(t => t.join(' '))).not.toMatch(/€\s?\d/);
  expect(errors).toEqual([]);
});
