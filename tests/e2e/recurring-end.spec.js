/* A recurring item can end: on a date or after a number of times (6 Dec 2026). */
const { test, expect } = require('@playwright/test');
const { openApp } = require('./helpers');

test('the form sets an end, the series stops there, and the list can change it', async ({ page }) => {
  const errors = await openApp(page);
  // A monthly expense of €30 from 18 Oct 2026, 3 times: Oct, Nov, Dec.
  await page.evaluate(() => {
    const cat = data.categories.expense[0].id, acc = data.accounts[0].id;
    openTxForm(null, { type: 'expense', amount: '30', comment: 'Demo Gym', categoryId: cat, accountId: acc, date: '2026-10-18', nature: 'Fixed', step: 3 });
  });
  await page.evaluate(() => { ui.modal.payload.nature = 'Fixed'; ui.modal.payload.step = 3; render(); });
  await expect(page.locator('.rc-end')).toBeVisible();
  await page.locator('.rc-end .seg', { hasText: 'After' }).click();
  await page.locator('.rc-end-times input').fill('3');
  await page.locator('.rc-end-times input').dispatchEvent('change');
  await expect(page.locator('.rc-last')).toContainText('18 Dec 2026');
  await page.evaluate(() => saveTxForm());
  const st = await page.evaluate(() => { const t = data.budgetTransactions.find(x => x.comment === 'Demo Gym'); return data.recurring[t.recurringId]; });
  expect(st.until).toBe('2026-12-18');
  expect(st.times).toBe(3);
  // Nothing after its end, in the dates the app walks.
  const dates = await page.evaluate(() => { const t = data.budgetTransactions.find(x => x.comment === 'Demo Gym'); return recurDates(data.recurring[t.recurringId], '2026-10-19', '2027-06-30'); });
  expect(dates).toEqual(['2026-11-18', '2026-12-18']);
  // The Recurring list says it and can take the end away.
  await page.evaluate(() => { goPage('budget'); setBudgetTab('recurring'); });
  const row = page.locator('.stack-gap-16 > div', { hasText: 'Demo Gym' });
  await expect(row).toContainText('3 times, the last on 18 Dec 2026');
  await row.getByRole('button', { name: 'No end' }).click();
  expect(await page.evaluate(() => { const t = data.budgetTransactions.find(x => x.comment === 'Demo Gym'); return data.recurring[t.recurringId].until || null; })).toBeNull();
  // An end in the past: it moves to Ended.
  await page.evaluate(() => { const t = data.budgetTransactions.find(x => x.comment === 'Demo Gym'); setRecurringEnd(t.recurringId, '2026-10-18'); });
  await expect(page.locator('.rec-ended')).toContainText('1 reached their last date');
  expect(errors).toEqual([]);
});
