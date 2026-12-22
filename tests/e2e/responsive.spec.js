/* Every block fits the screen (22 Dec 2026, "chaque bloc doit s'adapter à la taille de l'écran"):
   no page scrolls sideways, from a small phone to a wide screen; Home and the Budget tiles use the room. */
const { test, expect } = require('@playwright/test');
const { openApp } = require('./helpers');

const VIEWS = ["goPage('dashboard')", "goPage('wealth')", "goPage('goals')", "goPage('analysis')", "goPage('budget')", "goPage('budget');setBudgetTab('totals')",
  "goPage('budget');setBudgetTab('recurring')", "goPage('budget');setBudgetTab('forecast')", "goPage('investments')", "goPage('accounts')", "goPage('settings')",
  "goPage('income')", "goPage('inbox')", "goPage('pockets')", "goPage('things')", "goPage('watchlist')"];

test('no page is wider than the screen', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'sizes are set here');
  test.setTimeout(240000);
  const errors = await openApp(page);
  const wide = [];
  for (const w of [320, 390, 768, 1024, 1440, 1920]) {
    await page.setViewportSize({ width: w, height: 900 });
    for (const js of VIEWS) {
      const over = await page.evaluate(j => { if (ui.modal) closeModal(); eval(j); scrollTo(0, 0); return document.documentElement.scrollWidth - document.documentElement.clientWidth; }, js);
      if (over > 0) wide.push(`${w}px ${js}: ${over}px too wide`);
    }
  }
  expect(wide).toEqual([]);
  expect(errors).toEqual([]);
});

test('Home uses a wide screen, Budget tiles sit in even rows', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'sizes are set here');
  await openApp(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  const home = await page.evaluate(() => { goPage('dashboard'); const m = document.querySelector('.ov2-main').getBoundingClientRect(), main = document.querySelector('.main .page').getBoundingClientRect(); return { cols: getComputedStyle(document.querySelector('.ov2-main')).gridTemplateColumns.split(' ').length, fill: m.width / main.width }; });
  expect(home.cols).toBe(2);
  expect(home.fill).toBeGreaterThan(0.9); // the page keeps its padding
  const tiles = await page.evaluate(() => { goPage('budget'); return getComputedStyle(document.querySelector('.bh')).gridTemplateColumns.split(' ').length; });
  expect(tiles).toBe(4);
  await page.setViewportSize({ width: 900, height: 900 });
  expect(await page.evaluate(() => { goPage('dashboard'); return getComputedStyle(document.querySelector('.ov2-main')).display; })).toBe('flex');
});
