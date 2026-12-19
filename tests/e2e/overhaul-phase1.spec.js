/* Overhaul phase 1 (19 Dec 2026): a backdated transaction redraws every chart from its own date on
   (this device, or arriving from the other one); allocation follows what was invested, not today's
   prices; the layout is kept with the data, so every device shows the same. Invented values only
   (the test clock is 18 Oct 2026). */
const { test, expect } = require('@playwright/test');
const { openApp } = require('./helpers');

/* Balances from transactions, every place started on 1 Aug 2026. */
async function setUp(page) {
  const errors = await openApp(page);
  page.on('dialog', d => d.accept());
  await page.evaluate(() => {
    data.settings.balanceModel = 'tx'; data.balanceRepair = { switchedAt: 'test', reviewedAt: 'test' };
    balancePlaces().forEach(p => { p.obj[p.openKey] = 5000; p.obj[p.dateKey] = '2026-08-01'; });
    data.settings.monthCloseFrom = '2026-12';
    balancesAfterLoad(); save(); render();
  });
  return errors;
}
const series = page => page.evaluate(() => Object.fromEntries(netWorthSeries().map(p => [p.date, Math.round(p.v * 100) / 100])));

test('a transaction dated in the past moves every chart from its date on, and none before', async ({ page }) => {
  const errors = await setUp(page);
  const before = await series(page);
  const wealthBefore = await page.evaluate(() => historyPoints(null, 'netWorth').map(p => [p.label, p.value]));
  // On 18 Oct, an expense dated 1 Oct is added (through the Budget form, like the user would).
  await page.evaluate(() => {
    openTxForm();
    Object.assign(ui.modal.payload, { type: 'expense', amount: '123', comment: 'Demo Backdated', categoryId: data.categories.expense[0].id, accountId: 'acc_demo1', date: '2026-10-01', step: 3 });
    render(); saveTxForm();
  });
  expect(await page.evaluate(() => data.budgetTransactions.some(t => t.comment === 'Demo Backdated'))).toBe(true);
  const after = await series(page);
  const dates = Object.keys(before);
  expect(dates.length).toBeGreaterThan(40);
  expect(Object.keys(after)).toEqual(expect.arrayContaining(dates));
  for (const d of dates) {
    const want = d < '2026-10-01' ? before[d] : Math.round((before[d] - 123) * 100) / 100;
    expect([d, after[d]]).toEqual([d, want]);
  }
  // The day itself has a point even if the app wasn't opened that day.
  expect(after['2026-10-01']).toBeDefined();
  // Wealth's chart and the Overview's chart read the same line.
  const wealthAfter = await page.evaluate(() => historyPoints(null, 'netWorth').map(p => [p.label, p.value]));
  expect(wealthAfter.length).toBeGreaterThanOrEqual(wealthBefore.length);
  expect(wealthAfter[wealthAfter.length - 1][1]).toBeCloseTo(wealthBefore[wealthBefore.length - 1][1] - 123, 2);
  // The day's saved snapshot is never rewritten: only what is read moves.
  expect(await page.evaluate(() => data.history.find(h => h.date === '2026-10-05').netWorth)).toBe(await page.evaluate(() => historyLive().find(h => h.date === '2026-10-05').netWorthRaw));
  // Deleted again: back to where it was.
  await page.evaluate(() => { data.budgetTransactions = data.budgetTransactions.filter(t => t.comment !== 'Demo Backdated'); save(); });
  const back = await series(page);
  for (const d of dates) expect([d, back[d]]).toEqual([d, before[d]]);
  // The Overview chart draws without errors.
  await page.evaluate(() => goPage('dashboard'));
  await expect(page.locator('.ov-hero, .ov2').first()).toBeVisible();
  expect(errors).toEqual([]);
});

test('a backdated transaction arriving from the other device moves the charts the same way', async ({ page }) => {
  await setUp(page);
  const before = await series(page);
  // What the other device sends: the same document with an expense dated 20 Sept added.
  await page.evaluate(() => {
    const other = JSON.parse(JSON.stringify(data));
    other.budgetTransactions.push({ id: 'tx_other', type: 'expense', amount: 50, currency: 'EUR', date: '2026-09-20', comment: 'Demo Other Device', accountId: 'acc_demo2', categoryId: other.categories.expense[0].id, updatedAt: new Date().toISOString() });
    other.updatedAt = new Date().toISOString();
    syncAdoptRemote({ data: other, updated_at: new Date().toISOString() });
  });
  const after = await series(page);
  for (const d of Object.keys(before)) expect([d, after[d]]).toEqual([d, d < '2026-09-20' ? before[d] : Math.round((before[d] - 50) * 100) / 100]);
});

test('allocation follows what was invested: a new price moves the value, never the split', async ({ page }) => {
  const errors = await openApp(page);
  await page.evaluate(() => { goPage('wealth'); });
  const read = () => page.evaluate(() => ({
    alloc: [...document.querySelectorAll('.alloc-row .alloc-pct')].map(e => e.textContent),
    broker: brokerBreakdownRows().map(r => [r.name, Math.round(r.value * 100) / 100]),
    worth: brokerBreakdownRows().map(r => Math.round(r.worth)),
  }));
  const a = await read();
  expect(a.alloc.length).toBeGreaterThan(1);
  // The Private Equity price typed by hand goes from 1,050 to 5,000.
  await page.evaluate(() => { const pe = data.assets.find(x => x.id === 'as_pe'); pe.manualPrice = 5000; save(); render(); });
  const b = await read();
  expect(b.alloc).toEqual(a.alloc);
  expect(b.broker).toEqual(a.broker);
  expect(b.worth).not.toEqual(a.worth); // today's value did move, shown as "worth now"
  await expect(page.locator('.eyebrow', { hasText: 'Allocation · by amount invested' })).toBeVisible();
  // The Investments ring too: shares of what was put in.
  await page.evaluate(() => { ui.investmentsTab = 'stocks'; goPage('investments'); });
  const ring = page.locator('.pc-card');
  if (await ring.count()) await expect(ring.locator('.pc-center')).toContainText('Invested');
  expect(errors).toEqual([]);
});

test('the layout is kept with the data: what this device kept alone moves in once, and the other device sees it', async ({ page }) => {
  await openApp(page);
  // What this device used to keep alone.
  await page.evaluate(() => {
    localStorage.removeItem('trackr-layout-moved');
    localStorage.setItem('trackr-cat-fold', '1');
    localStorage.setItem('trackr-ticker-period', '1W');
    localStorage.setItem('trackr-insights-hidden', JSON.stringify({ 'demo-insight': true }));
    layoutMoveDeviceOnly();
  });
  expect(await page.evaluate(() => [data.settings.layout.collapsed['budget:categories'], data.settings.layout.prefs.tickerPeriod, data.settings.layout.hidden.insights['demo-insight'], catFoldOpen(), tickerPeriod()]))
    .toEqual([false, '1W', true, true, '1W']);
  // Only once: a later change on this device is not overwritten by the old value.
  await page.evaluate(() => { layoutSetCollapsed('budget:categories', true); layoutMoveDeviceOnly(); });
  expect(await page.evaluate(() => catFoldOpen())).toBe(false);
  // A fold opened here is in the data that syncs…
  await page.evaluate(() => toggleBudgetCharts());
  expect(await page.evaluate(() => data.settings.layout.collapsed['budget:charts'])).toBe(false);
  // …and a choice made on the other device shows here once its copy arrives.
  await page.evaluate(() => {
    const other = JSON.parse(JSON.stringify(data));
    other.settings.layout.collapsed['budget:charts'] = true;
    other.settings.layout.order.home = ['b', 'a'];
    syncAdoptRemote({ data: other, updated_at: new Date().toISOString() });
  });
  expect(await page.evaluate(() => [budgetChartsOpen(), layoutSectionOrder('home', ['a', 'b', 'c'])])).toEqual([false, ['b', 'a', 'c']]);
});
