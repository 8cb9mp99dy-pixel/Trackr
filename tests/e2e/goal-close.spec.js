/* Plan (4 Dec 2026): once a goal is reached, Trackr offers to close its pocket, on the goal's card
   and in Action required. */
const { test, expect } = require('@playwright/test');
const { openApp } = require('./helpers');

test('a goal reached offers to close its pocket', async ({ page }) => {
  const errors = await openApp(page);
  const g = await page.evaluate(() => {
    const g = data.goals.find(x => /^pk:/.test(x.pocket || '')); const pk = pocketByRef(g.pocket);
    pk.p.amountSaved = goalTarget(g) + 1; render(); return { id: g.id, name: pk.p.name };
  });
  await page.evaluate(() => { goPage('goals'); });
  const btn = page.locator('.gp-close', { hasText: g.name });
  await expect(btn).toBeVisible();
  await expect.poll(() => page.evaluate(id => actionItems().attention.some(x => x.key.startsWith('goal-close:' + id)), g.id)).toBe(true);
  await btn.click();
  await expect(page.locator('.modal')).toContainText('Close ' + g.name);
  expect(errors).toEqual([]);
});
