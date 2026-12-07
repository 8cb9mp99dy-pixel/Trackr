/* Imports can be undone (6 Dec 2026): a bank file into Budget, a positions file, older batches;
   Budget → Where you shop; the security helpers. Invented data only. */
const { test, expect } = require('@playwright/test');
const { openApp } = require('./helpers');

test('a file import into Budget is listed under Imports, can be seen, and undone', async ({ page }) => {
  const errors = await openApp(page);
  const ids = await page.evaluate(() => {
    const acc = data.accounts[0].id, cat = data.categories.expense[0].id, made = [];
    ['Demo Import A', 'Demo Import B', 'Demo Import C'].forEach((comment, i) => {
      const t = { id: uid('tx'), date: '2026-10-1' + i, type: 'expense', categoryId: cat, accountId: acc, currency: 'EUR', amount: 5 + i, comment, nature: 'Variable' };
      data.budgetTransactions.push(t); applyTxToAccountBalance(t, 1); made.push(t.id);
    });
    importLogTx(made, 'File · demo-bank.csv');
    save();
    return made;
  });
  // Budget → the Imports tile → the list, with the file's name.
  await page.evaluate(() => goPage('budget'));
  await page.locator('.bh-tile', { hasText: 'Imports' }).click();
  const row = page.locator('.ib-imp', { hasText: 'demo-bank.csv' });
  await expect(row).toContainText('3 transactions');
  await row.getByRole('button', { name: 'See' }).click();
  await expect(page.locator('.modal')).toContainText('Demo Import B');
  await page.evaluate(() => closeModal());
  page.once('dialog', d => d.accept());
  await row.getByRole('button', { name: 'Undo' }).click();
  expect(await page.evaluate(i => data.budgetTransactions.filter(t => i.includes(t.id)).length, ids)).toBe(0);
  await expect(page.locator('.ib-imp', { hasText: 'demo-bank.csv' })).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('older batches are found by their shared stamp, never the bulk of everything', async ({ page }) => {
  await openApp(page);
  const out = await page.evaluate(() => {
    const t = (id, at) => ({ id, updatedAt: at });
    const txs = [t('a', 'X'), t('b', 'X'), t('c', 'X'), t('d', 'Y'), t('e', 'Y'), t('f', 'Z'), t('g', 'Z'), t('h', 'Z'), t('i', 'W'), t('j', 'W'), t('k', 'W')];
    return {
      found: importBatches(txs, [{ txIds: ['f'] }], '').map(b => [b.at, b.txs.length]),
      tooBig: importBatches([t('a', 'X'), t('b', 'X'), t('c', 'X'), t('d', 'X')], [], '').length,
    };
  });
  // Y has 2 (too few), Z has one already logged (2 left), X and W have 3.
  expect(out.found).toEqual([['X', 3], ['W', 3]]);
  expect(out.tooBig).toBe(0);
});

test('a positions file import is kept like a screenshot and can be undone', async ({ page }) => {
  const errors = await openApp(page);
  const r = await page.evaluate(() => {
    const before = snapCapture('Sample Broker');
    const e = data.assetEntries.find(x => x.id === 'en_1');
    const was = e.quantity;
    e.quantity = 99; e.price = 100;
    const rec = snapRecordImport('Sample Broker', before, { source: 'File · demo-positions.xlsx', made: [] });
    save();
    return { was, kinds: rec.changes.map(c => c.kind), source: rec.source };
  });
  expect(r.kinds).toEqual(['update']);
  await page.evaluate(() => goPage('budget'));
  await page.evaluate(() => setBudgetTab('import'));
  const row = page.locator('.ib-imp', { hasText: 'Positions · Sample Broker' });
  await expect(row).toBeVisible();
  page.once('dialog', d => d.accept());
  await row.getByRole('button', { name: 'Undo' }).click();
  expect(await page.evaluate(() => data.assetEntries.find(x => x.id === 'en_1' || (x.assetId === 'as_world' && x.broker === 'brk_demo1')).quantity)).toBe(r.was);
  expect(errors).toEqual([]);
});

test('Where you shop: the dashboard tile, a category, bills left out', async ({ page }) => {
  const errors = await openApp(page);
  await page.evaluate(() => goPage('budget'));
  await expect(page.locator('.bh-tile', { hasText: 'Where you shop' })).not.toContainText('Student Room Rent'); // rent is a bill, not a shop
  await page.locator('.bh-tile', { hasText: 'Where you shop' }).click();
  await expect(page.locator('.shops-hero')).toContainText('You bought most at');
  await page.locator('.shops-cats .chip', { hasText: 'Food' }).click();
  await expect(page.locator('.shops-hero')).toContainText('Fresh Market');
  await expect(page.locator('.shops-hero .eyebrow')).toContainText('Food');
  await page.locator('.shops-cats .chip', { hasText: 'All' }).click();
  await page.locator('.shops-bills .toggle').click();
  await expect(page.locator('.shops-list')).toContainText('Student Room Rent');
  await page.locator('.shops-list .mer-row').first().click();
  await expect(page.locator('.mer-kpis')).toBeVisible();
  expect(errors).toEqual([]);
});

test('security helpers: no __proto__ from outside, https only, strong secrets, hide on leave', async ({ page }) => {
  await openApp(page);
  const out = await page.evaluate(() => {
    const o = safeJsonParse('{"a":1,"__proto__":{"polluted":true},"b":{"constructor":{"x":1}}}');
    const secret = makeSyncSecret();
    localStorage.setItem('trackr-privacy', '0');
    localStorage.setItem('trackr-privacy-leave', '1');
    privacyHideOnLeave();
    return {
      a: o.a, polluted: ({}).polluted === true || o.polluted === true, ctor: Object.prototype.hasOwnProperty.call(o.b, 'constructor'),
      urls: [syncUrlOk('https://abcd.supabase.co'), syncUrlOk('http://abcd.supabase.co'), syncUrlOk('https://abcd.supabase.co/rest?x'), syncUrlOk('http://127.0.0.1:54321'), syncUrlOk('javascript:alert(1)')],
      secret: [secret.length, /^[A-Za-z0-9]+$/.test(secret), secret !== makeSyncSecret()],
      hidden: privacyOn(),
      csp: !!document.querySelector('meta[http-equiv="Content-Security-Policy"]'),
    };
  });
  expect(out.a).toBe(1);
  expect(out.polluted).toBe(false);
  expect(out.ctor).toBe(false);
  expect(out.urls).toEqual([true, false, false, true, false]);
  expect(out.secret).toEqual([32, true, true]);
  expect(out.hidden).toBe(true);
  expect(out.csp).toBe(true);
});
