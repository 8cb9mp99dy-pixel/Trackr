/* Overhaul phases 3-4 (19 Dec 2026): a tidy top bar (no Share; on a phone, ⋯ holds Search, the PDF
   report and light / dark), opaque bars (no white fade, no blur), Home you fold, hide and order
   (kept with the data), removed sections gone, kept ones there, values readable on tap. */
const { test, expect } = require('@playwright/test');
const { openApp } = require('./helpers');

test('top bar: no Share; the bars are opaque, without blur, in light and dark', async ({ page }, info) => {
  const errors = await openApp(page);
  await expect(page.locator('.topbar [aria-label="Share"]')).toHaveCount(0);
  for (const mode of ['light', 'dark']) {
    await page.evaluate(m => setAppearance(m), mode);
    const st = await page.evaluate(() => { const s = getComputedStyle(document.querySelector('.topbar')); const b = getComputedStyle(document.body); return { bg: s.backgroundColor, blur: s.backdropFilter || s.webkitBackdropFilter || 'none', alpha: s.backgroundColor.startsWith('rgba') ? parseFloat(s.backgroundColor.split(',')[3]) : 1, page: b.backgroundColor }; });
    expect(st.alpha).toBe(1);
    expect(st.blur).toBe('none');
    if (info.project.name === 'phone') {
      const bar = await page.evaluate(() => { const s = getComputedStyle(document.querySelector('.sidebar')); return { blur: s.backdropFilter || s.webkitBackdropFilter || 'none', alpha: s.backgroundColor.startsWith('rgba') ? parseFloat(s.backgroundColor.split(',')[3]) : 1 }; });
      expect(bar).toEqual({ blur: 'none', alpha: 1 });
    }
  }
  expect(errors).toEqual([]);
});

test('phone: ⋯ holds Search, PDF report, light / dark and Settings; the bar keeps the eye and Add', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'phone layout');
  const errors = await openApp(page);
  await expect(page.locator('.topbar [aria-label="Search"]')).toBeHidden();
  await expect(page.locator('.topbar [aria-label="PDF report"]')).toBeHidden();
  await expect(page.locator('.topbar .tb-add')).toBeVisible();
  await page.locator('.topbar [aria-label="More"]').click();
  const menu = page.locator('.tb-menu');
  await expect(menu).toContainText('Search');
  await expect(menu).toContainText('PDF report');
  await expect(menu).toContainText(/Light mode|Dark mode/);
  await menu.getByText('Settings').click();
  expect(await page.evaluate(() => ui.page)).toBe('settings');
  await expect(page.locator('.tb-menu')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('Home: no News; sections fold, hide and move; the choice is kept with the data', async ({ page }) => {
  const errors = await openApp(page);
  await page.evaluate(() => goPage('dashboard'));
  await expect(page.locator('.page .nw, .ov2-side')).toHaveCount(0);
  await expect(page.locator('[data-hs="networth"] .ov-hero')).toHaveCount(1);
  // Fold "This month": its card hides, the choice is in the data.
  await page.locator('[data-hs="month"] .hs-h').click();
  await expect(page.locator('[data-hs="month"]')).toHaveClass(/folded/);
  expect(await page.evaluate(() => data.settings.layout.collapsed['home:month'])).toBe(true);
  // Edit Home: hide Recent, move This month up.
  await page.getByRole('button', { name: 'Edit Home' }).click();
  await page.getByRole('checkbox', { name: 'Show Recent' }).uncheck();
  await expect(page.locator('[data-hs="recent"]')).toHaveCount(0);
  const at = () => page.evaluate(() => layoutSectionOrder('home', HOME_SECTIONS.map(x => x[0])).indexOf('month'));
  const before = await at();
  await page.getByRole('button', { name: 'Move This month up' }).click();
  expect(await at()).toBe(before - 1);
  expect(await page.evaluate(() => data.settings.layout.hidden.home.recent)).toBe(true);
  await page.getByRole('button', { name: 'Start over' }).click();
  await page.getByRole('button', { name: 'Done' }).click();
  await expect(page.locator('[data-hs="recent"]')).toHaveCount(1);
  expect(errors).toEqual([]);
});

test('Wealth: By broker stays, "Why your net worth moved" and "Wealth allocation" are gone; Goals and Emergency savings stay', async ({ page }) => {
  const errors = await openApp(page);
  await page.evaluate(() => goPage('wealth'));
  await expect(page.locator('.eyebrow', { hasText: 'By broker' })).toHaveCount(1);
  await expect(page.locator('.nw-moves')).toHaveCount(0);
  await expect(page.locator('.eyebrow', { hasText: /^Wealth allocation$/ })).toHaveCount(0);
  await page.evaluate(() => goPage('goals'));
  await expect(page.locator('.page')).toContainText(/Goals|goal/);
  expect(await page.evaluate(() => typeof emergencyState === 'function')).toBe(true);
  expect(errors).toEqual([]);
});

test('a value kept only in a title shows in a bubble when tapped on a phone', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'touch');
  await openApp(page);
  await page.evaluate(() => goPage('wealth'));
  const seg = page.locator('.split-bar span[title]').first();
  await expect(seg).toBeVisible();
  const title = await seg.getAttribute('title');
  await seg.tap();
  await expect(page.locator('.taptip.on')).toHaveText(title);
});
