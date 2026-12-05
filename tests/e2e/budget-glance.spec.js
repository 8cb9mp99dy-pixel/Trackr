/* Budget → Month at a glance (4 Dec 2026): Flow, Envelopes and Calendar; each part opens what is
   behind it; the eye hides the amounts. */
const { test, expect } = require('@playwright/test');
const { openApp, goPage } = require('./helpers');

test('flow, envelopes and calendar; a tap filters or opens the day; hidden with the eye', async ({ page }) => {
  const errors = await openApp(page, { classicBudget: true });
  await goPage(page, 'budget');
  const g = page.locator('.bg3');
  await expect(g.locator('.bg-panel')).toHaveCount(3);
  await expect(g.locator('.bg-flow')).toContainText('Kept');
  await expect(g.locator('button.bg-day')).toHaveCount(31);
  await g.locator('.bg-envrow').first().scrollIntoViewIfNeeded();
  await g.locator('.bg-envrow').first().click();
  expect(await page.evaluate(() => !!ui.txCatFilter)).toBe(true);
  await page.evaluate(() => { ui.txCatFilter = null; render(); });
  await page.evaluate(() => drillCalendarDay('2026-10-15'));
  await expect(page.locator('.modal')).toBeVisible();
  await page.evaluate(() => { closeModal(); togglePrivacy(); render(); });
  expect(await page.locator('.bg3').innerText()).not.toMatch(/€\s?\d/);
  expect(errors).toEqual([]);
});
