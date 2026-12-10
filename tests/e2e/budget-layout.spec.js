/* Budget: a dashboard of tiles leads to each view (6 Dec 2026); old tab ids still work. */
const { test, expect } = require('@playwright/test');
const { openApp } = require('./helpers');

test('budget dashboard tiles, views with a way back, and the charts fold', async ({ page }) => {
  const errors = await openApp(page, { classicBudget: true });
  await page.evaluate(() => goPage('budget'));
  // A dashboard instead of the old tab menu (6 Dec 2026).
  await expect(page.locator('.budget-tabs')).toHaveCount(0);
  await expect(page.locator('.bh .bh-l')).toHaveText(['Totals', 'Recurring', 'Forecast', 'Budgets', 'Where you shop', 'Accounts & close', 'Categories & rules', 'Imports']);
  // One summary line and one row of buttons; the charts are folded away.
  await expect(page.locator('.bt-summary')).toContainText('Invested');
  await expect(page.locator('.bt-charts-body')).toHaveCount(0);
  await page.locator('.bt-charts-head').click();
  await expect(page.locator('.bt-charts-body')).toContainText('Spending trend');
  // A tile opens its view; Planning keeps its neighbours; ‹ Budget comes back.
  await page.locator('.bh-tile', { hasText: 'Forecast' }).click();
  await expect(page.locator('.bh-title')).toHaveText('Forecast');
  await expect(page.locator('.budget-subtabs .seg.on')).toHaveText('Forecast');
  await page.locator('.budget-subtabs .seg', { hasText: 'Recurring' }).click();
  await expect(page.locator('.bh-title')).toHaveText('Recurring');
  await page.locator('.bh-back').click();
  await expect(page.locator('.bh')).toBeVisible();
  await page.locator('.bh-tile', { hasText: 'Categories' }).click();
  await expect(page.locator('.budget-subtabs .seg.on')).toHaveText('Categories & rules');
  // An old tab id still works, and setBudgetGroup remembers the last view of a group.
  await page.evaluate(() => setBudgetGroup('planning'));
  await expect(page.locator('.bh-title')).toHaveText('Recurring');
  // Import from the Transactions buttons lands in Imports.
  await page.locator('.bh-back').click();
  await page.locator('.bt-actions').getByRole('button', { name: 'Import' }).click();
  await expect(page.locator('.budget-subtabs .seg.on')).toHaveText('Imports');
  await expect(page.locator('.bh-title')).toHaveText('Imports');
  expect(errors).toEqual([]);
});
