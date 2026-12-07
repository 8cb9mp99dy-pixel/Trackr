/* The expense form's name field: past names as bubbles you swipe, the full name included, and no
   "contact" field for the iPhone to fill in (5 Dec 2026). */
const { test, expect } = require('@playwright/test');
const { openApp } = require('./helpers');

test('past names show as you type, the exact name too, and fill the form in', async ({ page }) => {
  const errors = await openApp(page);
  await page.evaluate(() => { openTxForm(); ui.modal.payload.amount = '3.26'; render(); });
  const field = page.locator('#tx-what');
  await expect(field).toBeVisible();
  // Nothing that looks like a person's name to the iPhone.
  expect(await field.evaluate(el => [el.id, el.name, el.getAttribute('autocomplete')].join(' '))).not.toMatch(/name|contact/i);
  // With nothing typed: the names you use lately.
  await expect(page.locator('#tx-suggestions .tx-sugg').first()).toBeVisible();
  // A start of a word, then the whole name: the bubble stays.
  await field.fill('Mark');
  await expect(page.locator('#tx-suggestions .tx-sugg').first()).toHaveAttribute('data-n', 'Fresh Market');
  await field.fill('fresh market');
  const chip = page.locator('#tx-suggestions .tx-sugg[data-n="Fresh Market"]');
  await expect(chip).toBeVisible();
  await chip.click();
  const p = await page.evaluate(() => ({ name: ui.modal.payload.comment, cat: ui.modal.payload.categoryId }));
  expect(p.name).toBe('Fresh Market');
  expect(p.cat).toBeTruthy();
  await expect(page.locator('#tx-suggestions .tx-sugg.on')).toHaveCount(1);
  // One row that scrolls sideways, never wrapping under the field.
  expect(await page.locator('#tx-suggestions').evaluate(el => getComputedStyle(el).flexWrap + ' ' + getComputedStyle(el).overflowX)).toBe('nowrap auto');
  expect(errors).toEqual([]);
});

test('txNameSuggestions ranks the same name, then starts, then words, then anywhere', async ({ page }) => {
  await openApp(page);
  const out = await page.evaluate(() => {
    const tx = [
      { type: 'expense', comment: 'Flink', date: '2026-10-01', categoryId: 'a' },
      { type: 'expense', comment: 'flink', date: '2026-10-10', categoryId: 'a' },
      { type: 'expense', comment: 'Flinkster Bikes', date: '2026-09-01' },
      { type: 'expense', comment: 'Café Flink', date: '2026-09-02' },
      { type: 'expense', comment: 'Unflinkable', date: '2026-09-03' },
      { type: 'income', comment: 'Flink refund', date: '2026-09-03' },
      { type: 'expense', comment: 'Old shop', date: '2025-01-01' },
    ];
    return {
      flink: txNameSuggestions(tx, 'expense', 'Flink', '2026-10-18').map(x => x.name + ':' + x.count),
      empty: txNameSuggestions(tx, 'expense', '', '2026-10-18').map(x => x.name),
    };
  });
  expect(out.flink).toEqual(['flink:2', 'Flinkster Bikes:1', 'Café Flink:1', 'Unflinkable:1']);
  expect(out.empty[0]).toBe('flink');
  expect(out.empty).not.toContain('Old shop');
});
