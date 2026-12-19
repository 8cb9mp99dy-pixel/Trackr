/* Wealth → why your net worth moved: the card left Wealth at the user's request (19 Dec 2026);
   its maths stays for Year in review. */
const { test, expect } = require('@playwright/test');
const { openApp } = require('./helpers');

test('the month is split into saved, markets and other, adding up to the change; the card is gone from Wealth', async ({ page }) => {
  const errors = await openApp(page);
  await page.evaluate(() => { ui.nwMonth = new Date(2026, 8, 1); goPage('wealth'); });
  await expect(page.locator('.page-title')).toContainText('Wealth');
  await expect(page.locator('.nw-moves')).toHaveCount(0);
  const R = await page.evaluate(() => nwMovesFor('2026-09-01', '2026-09-30'));
  expect(R).not.toBeNull();
  expect(Math.round((R.saved + R.markets + R.other) * 100) / 100).toBe(R.change);
  expect(Math.round((R.corrections + R.things + R.rest) * 100) / 100).toBe(R.other);
  expect(errors).toEqual([]);
});
