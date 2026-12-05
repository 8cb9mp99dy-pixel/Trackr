/* The clean Budget page (5 Dec 2026, "la page budget, c'est un bordel"): one header with the month
   and kept / in / out, the list with categories and the calendar beside it, the rest under More,
   cards one tap away. Classic (every part in your order) stays one switch away. */
const { test, expect } = require('@playwright/test');
const { openApp } = require('./helpers');

test('Budget opens clean: month header, categories, list; More and Cards on demand; Classic still there', async ({ page }) => {
  const errors = await openApp(page);
  await page.evaluate(() => goPage('budget'));
  const hero = page.locator('.b2-hero');
  await expect(hero).toContainText('October 2026');
  await expect(hero.locator('.b2-kept')).toContainText('Kept');
  await expect(hero.locator('.b2-nums')).toContainText('In');
  // The parts that were piling up are no longer on the page by default.
  await expect(page.locator('.bg3')).toHaveCount(0);           // Month at a glance (its parts are beside the list)
  await expect(page.locator('.bt-summary.card')).toHaveCount(0);
  await expect(page.locator('.page > .cw, .page > section.cw')).toHaveCount(0); // cards left the top
  await expect(page.locator('.b2-cats .bg-envrow').first()).toBeVisible();
  await expect(page.locator('.b2-cal button.bg-day')).toHaveCount(31);
  await expect(page.locator('.b2-list .tx-row').first()).toBeVisible();
  // A category filters the list; the split bar does too.
  const first = page.locator('.b2-cats .bg-envrow').first();
  await first.click();
  await expect(page.locator('.bl-filter')).toBeVisible();
  await first.click();
  await expect(page.locator('.bl-filter')).toHaveCount(0);
  // Kept opens what's behind it.
  await hero.locator('.b2-kept').click();
  await expect(page.locator('.modal')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.evaluate(() => closeModal());
  // More: charts, every month.
  await expect(page.locator('.b2-more .bt-charts')).toHaveCount(0);
  await page.locator('.b2-more .bt-charts-head').click();
  await expect(page.locator('.b2-more .bt-charts')).toHaveCount(1);
  await expect(page.locator('.b2-more .bt-strip')).toHaveCount(1);
  // Cards: one tap away, in a window.
  await hero.getByRole('button', { name: /Cards/ }).click();
  await expect(page.locator('.modal-title')).toHaveText('Your cards');
  await page.evaluate(() => closeModal());
  // Months still change from the header.
  await hero.getByRole('button', { name: 'Previous month' }).click();
  await expect(page.locator('.b2-hero')).toContainText('September 2026');
  // Classic brings every part back, in your order; Clean again after.
  await page.evaluate(() => { budgetSetStyle('classic'); });
  await expect(page.locator('.bg3')).toHaveCount(1);
  await expect(page.locator('.b2-hero')).toHaveCount(0);
  expect(await page.evaluate(() => data.settings.budgetLayout.style)).toBe('classic');
  await page.evaluate(() => { budgetSetStyle('clean'); });
  await expect(page.locator('.b2-hero')).toHaveCount(1);
  expect(errors).toEqual([]);
});

test('on a phone the header fits and categories come before the list', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'phone layout');
  const errors = await openApp(page);
  await page.evaluate(() => goPage('budget'));
  const cats = await page.locator('.b2-cats').boundingBox(), list = await page.locator('.b2-list').boundingBox();
  expect(cats.y).toBeLessThan(list.y);
  const w = await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);
  expect(w).toBe(true);
  expect(errors).toEqual([]);
});
