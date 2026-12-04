/* Income plan, option B (4 Dec 2026): tap a slice, a panel opens (− / + 5 %); the checks say what
   has no place and what a goal still misses; "Add exactly what's missing" sends just that. */
const { test, expect } = require('@playwright/test');
const { openApp, goPage } = require('./helpers');

test('selected slice, checks, and add exactly what is missing for a goal', async ({ page }) => {
  const errors = await openApp(page);
  await goPage(page, 'income');
  await expect(page.locator('.ip-selpanel.empty')).toBeVisible();
  await page.evaluate(() => ipHostSelect(0));
  const panel = page.locator('.ip-selpanel:not(.empty)');
  await expect(panel).toContainText('Selected slice');
  const before = await page.evaluate(() => ui.ipDraft.parts[0].pct);
  await panel.getByRole('button', { name: '5 % more' }).click();
  expect(await page.evaluate(() => ui.ipDraft.parts[0].pct)).toBe(before + 5);
  await panel.getByRole('button', { name: '5 % less' }).click();
  await expect(page.locator('.ip-checks')).toContainText('has no place');
  // The part to the Trip fund pocket: make room, then fill the goal exactly.
  const i = await page.evaluate(() => ui.ipDraft.parts.findIndex(x => /^pk:/.test(x.to)));
  await page.evaluate(k => { ui.ipDraft.parts.forEach((x, j) => { if (j !== k) x.pct = 0; }); render(); }, i);
  await page.locator('.ip-chk.gap').getByRole('button', { name: /Add exactly/ }).click();
  const r = await page.evaluate(k => { const d = ui.ipDraft, { ex } = ipPreview(d), x = d.parts[k], P = ipPlaceInfo(x.to); return { sent: ex.lines.find(l => l.step.id === x.id).amount, missing: Math.round((P.target - P.balance) * 100) / 100 }; }, i);
  expect(r.sent).toBe(r.missing);
  await expect(page.locator('.ip-chk.gap')).toHaveCount(0);
  expect(errors).toEqual([]);
});
