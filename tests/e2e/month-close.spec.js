/* The month close (10 Dec 2026): asked once a month is over, each balance on its last day against
   the bank, a decision per gap, then the month is locked until reopened; Budget → Accounts & close
   and a card show any balance month by month, line by line. Invented values only. */
const { test, expect } = require('@playwright/test');
const { openApp } = require('./helpers');

/* Balances from transactions, every place started on 1 Aug at €5,000; September is the first
   month to close (the test clock is 18 Oct 2026). */
async function setUp(page, ask) {
  const errors = await openApp(page);
  page.on('dialog', d => d.accept());
  await page.evaluate(() => {
    data.settings.balanceModel = 'tx'; data.balanceRepair = { switchedAt: 'test', reviewedAt: 'test' };
    balancePlaces().forEach(p => { p.obj[p.openKey] = 5000; p.obj[p.dateKey] = '2026-08-01'; });
    data.settings.monthCloseFrom = '2026-09';
    balancesAfterLoad(); save(); render();
  });
  // The window asked when the app opens is answered first, so it doesn't cover the page later.
  if (!ask) await page.evaluate(() => { monthCloseAsk(); closeModal(); });
  return errors;
}

test('asked once the month is over; Later waits a day; Add a transaction first opens the form', async ({ page }) => {
  const errors = await setUp(page, true);
  expect(await page.evaluate(() => [monthCloseDue(), actionItems().attention.some(x => x.key === 'close:2026-09')])).toEqual(['2026-09', true]);
  await page.evaluate(() => { if (!ui.modal) monthCloseAsk(); });
  await expect(page.locator('.modal .modal-title')).toHaveText('Close September 2026');
  await page.locator('.modal').getByRole('button', { name: 'Later' }).click();
  expect(await page.evaluate(() => [data.monthClose['2026-09'].snoozeUntil, monthCloseAsk(), !!ui.modal])).toEqual(['2026-10-19', false, false]);
  // Still in Action required while it waits.
  expect(await page.evaluate(() => actionItems().attention.some(x => x.key === 'close:2026-09'))).toBe(true);
  await page.evaluate(() => openMonthClose('2026-09'));
  await page.locator('.modal').getByRole('button', { name: 'Add a transaction first' }).click();
  expect(await page.evaluate(() => ui.modal && ui.modal.type)).toBe('tx');
  expect(errors).toEqual([]);
});

test('close: match, a gap looked at and kept, ignored; then the month is locked until reopened', async ({ page }) => {
  const errors = await setUp(page);
  await page.evaluate(() => openMonthClose('2026-09'));
  const modal = page.locator('.modal');
  const row = ref => modal.locator(`.mcl-row[data-ref="${ref}"]`);
  const v = await page.evaluate(() => balancesAt('2026-09-30').values);
  // The main account: the bank shows €12.40 less.
  await row('acc:acc_demo1').locator('input').fill(String(Math.round((v['acc:acc_demo1'] - 12.4) * 100) / 100));
  await row('acc:acc_demo1').locator('input').blur();
  await expect(row('acc:acc_demo1')).toContainText('€12.40 less at the bank');
  await expect(modal.getByRole('button', { name: /Close September \(\d+ left\)/ })).toBeDisabled();
  // Look at September line by line, then back.
  await row('acc:acc_demo1').getByRole('button', { name: 'See September' }).click();
  await expect(modal.locator('.st-month b')).toHaveText('September 2026');
  await expect(modal.locator('.st-miss')).toContainText('€12.40 less at the bank on 30 Sept');
  expect(await modal.locator('.st-list .st-row:not(.st-cols):not(.st-start)').count()).toBeGreaterThan(3);
  await modal.getByRole('button', { name: 'Back to the close' }).click();
  await row('acc:acc_demo1').getByRole('button', { name: 'Keep it as not explained' }).click();
  await expect(row('acc:acc_demo1')).toContainText('kept as not explained');
  // Savings: the same as Trackr. Everything else: ignored this month.
  await row('acc:acc_demo2').getByRole('button', { name: 'Same as Trackr' }).click();
  await expect(row('acc:acc_demo2')).toContainText('Matches');
  await page.evaluate(() => document.querySelectorAll('.mcl-row:not(.done)').forEach(el => closeSkip('2026-09', el.dataset.ref, true)));
  // Closing downloads the month's report for an AI (month-report.js).
  const dl = page.waitForEvent('download');
  await modal.getByRole('button', { name: 'Close September', exact: true }).click();
  const file = await dl;
  expect(file.suggestedFilename()).toBe('Trackr-2026-09-for-AI.md');
  const text = require('fs').readFileSync(await file.path(), 'utf8');
  expect(text).toContain('# Trackr: September 2026');
  expect(text).toContain('Corner Bistro');
  expect(text).toMatch(/gap of 12\.40 kept as not explained/);
  expect(text).toContain('```csv');
  const st = await page.evaluate(() => {
    const x = data.monthClose['2026-09'], c = data.budgetTransactions.find(t => t.id === x.places['acc:acc_demo1'].corrId);
    return { locked: x.locked, how: x.places['acc:acc_demo1'].how, two: x.places['acc:acc_demo2'].how, corr: c && [c.date, c.amount, c.from, c.correction], lock: monthLockDate(), end: balancesAt('2026-09-30').values['acc:acc_demo1'] };
  });
  expect(st).toEqual({ locked: true, how: 'accept', two: 'match', corr: ['2026-09-30', 12.4, 'acc:acc_demo1', true], lock: '2026-09-30', end: Math.round((v['acc:acc_demo1'] - 12.4) * 100) / 100 });
  expect(await page.evaluate(() => [monthCloseDue(), actionItems().attention.some(x => x.key.startsWith('close:'))])).toEqual([null, false]);

  // Locked: a new expense on 15 Sept, or a changed amount, is refused and put back.
  const n0 = await page.evaluate(() => data.budgetTransactions.length);
  await page.evaluate(() => { openTxForm(); Object.assign(ui.modal.payload, { type: 'expense', amount: '9', comment: 'Demo Late', categoryId: data.categories.expense[0].id, accountId: 'acc_demo1', date: '2026-09-15', step: 3 }); render(); });
  await expect(page.locator('.mcl-formnote')).toContainText('September 2026 is closed');
  await page.evaluate(() => saveTxForm());
  expect(await page.evaluate(() => data.budgetTransactions.length)).toBe(n0);
  await page.evaluate(() => closeModal());
  const amt = await page.evaluate(() => { const t = data.budgetTransactions.find(x => x.id === 'tx_8'); t.amount = 99; save(); return data.budgetTransactions.find(x => x.id === 'tx_8').amount; });
  expect(amt).toBe(18);
  // A name or a category still changes.
  expect(await page.evaluate(() => { const t = data.budgetTransactions.find(x => x.id === 'tx_8'); t.comment = 'Corner Bistro (lunch)'; save(); return data.budgetTransactions.find(x => x.id === 'tx_8').comment; })).toBe('Corner Bistro (lunch)');
  // After the lock date: free.
  expect(await page.evaluate(() => { const t = data.budgetTransactions.find(x => x.date >= '2026-10-01' && x.type === 'expense'); t.amount = +t.amount + 1; save(); return data.budgetTransactions.find(x => x.id === t.id).amount === t.amount; })).toBe(true);

  // The closed month: a summary, then Reopen.
  await page.evaluate(() => openMonthClose('2026-09'));
  await expect(modal.locator('.modal-title')).toHaveText('September 2026 · closed');
  const again = page.waitForEvent('download');
  await modal.getByRole('button', { name: 'Report for AI' }).click();
  expect((await again).suggestedFilename()).toBe('Trackr-2026-09-for-AI.md');
  await modal.getByRole('button', { name: 'Reopen September' }).click();
  expect(await page.evaluate(() => [data.monthClose['2026-09'].locked, monthLockDate(), monthCloseDue()])).toEqual([false, '', '2026-09']);
  expect(await page.evaluate(() => { const t = data.budgetTransactions.find(x => x.id === 'tx_8'); t.amount = 20; save(); return data.budgetTransactions.find(x => x.id === 'tx_8').amount; })).toBe(20);
  // What the bank showed stays filled in: closing again is quick.
  await page.evaluate(() => openMonthClose('2026-09'));
  await expect(row('acc:acc_demo2')).toContainText('Matches');
  expect(errors).toEqual([]);
});

test('Budget → Accounts & close: every balance in the month, each one line by line', async ({ page }) => {
  const errors = await setUp(page);
  await page.evaluate(() => { closeModal(); goPage('budget'); });
  const tile = page.locator('.bh-tile', { hasText: 'Accounts & close' });
  await expect(tile).toContainText('Close September');
  await tile.click();
  await expect(page.locator('.bh-title')).toHaveText('Accounts & close');
  await expect(page.locator('.mcv-month b')).toHaveText('October 2026');
  await page.locator('.mcv-month').getByRole('button', { name: 'Month before' }).click();
  await expect(page.locator('.mcv-status')).toContainText("September 2026 isn't closed yet");
  await page.locator('.mcv-row', { hasText: 'Demo Bank Current' }).first().click();
  const modal = page.locator('.modal');
  await expect(modal.locator('.st-month b')).toHaveText('September 2026');
  const m = await page.evaluate(() => balanceMonth('acc:acc_demo1', '2026-09'));
  await expect(modal.locator('.st-head4')).toContainText('Went out');
  // Newest first, each with the balance after it; the last row is the start of the month.
  await expect(modal.locator('.st-list .st-row:not(.st-cols)').first().locator('.st-bal')).toHaveText('€' + m.end.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
  await expect(modal.locator('.st-row.st-start')).toContainText('Start of the month');
  await modal.getByRole('button', { name: 'Month after' }).click();
  await expect(modal.locator('.st-month b')).toHaveText('October 2026');
  await modal.getByRole('button', { name: 'All time' }).click();
  await expect(modal.locator('.st-check')).toBeVisible();
  expect(errors).toEqual([]);
});

test('a card shows its account month by month', async ({ page }) => {
  const errors = await setUp(page);
  await page.evaluate(() => { closeModal(); data.cards = [{ id: 'card_demo', bank: 'Demo Bank', name: 'Debit', network: 'visa', finish: 'black', link: 'acc:acc_demo1' }]; ui.cardFlip = 'card_demo'; save(); goPage('accounts'); });
  await page.locator('.cw-detail:not([hidden])').getByRole('button', { name: 'This month' }).first().click();
  await expect(page.locator('.modal .st-month b')).toHaveText('October 2026');
  expect(errors).toEqual([]);
});

test('Private Equity typed by hand is asked for once every 3 months', async ({ page }) => {
  await openApp(page);
  const r = await page.evaluate(() => {
    const a = data.assets.find(x => x.assetType === 'Private Equity'), ago = d => new Date(Date.now() - d * 864e5).toISOString();
    const has = () => actionItems().attention.some(x => x.key === 'a:' + a.id);
    a.manualPrice = 1050;
    a.priceUpdatedAt = ago(40); const at40 = has();
    a.priceUpdatedAt = ago(95); const at95 = has();
    return [assetStats(a.id).quantity > 0, at40, at95];
  });
  expect(r).toEqual([true, false, true]);
});
