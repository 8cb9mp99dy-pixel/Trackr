/* Your cards (4 Dec 2026): Stack by default (tap: it rises, its details open), Grid and Swipe a
   button away, and a network logo you import as a PNG shows on every card of that network. */
const { test, expect } = require('@playwright/test');
const { openApp } = require('./helpers');

const cards = page => page.evaluate(() => {
  data.cards = [
    { id: 'c1', bank: 'Demo Bank', type: 'Debit', network: 'visa', last4: '1111', finish: 'black', link: 'acc:acc_demo1' },
    { id: 'c2', bank: 'Travel', network: 'mastercard', last4: '2222', finish: 'silver', link: 'acc:acc_demo3' },
  ];
  save(); goPage('accounts');
});
const png = page => page.evaluate(() => new Promise(res => {
  const c = document.createElement('canvas'); c.width = 400; c.height = 120;
  const g = c.getContext('2d'); g.fillStyle = '#1a1f71'; g.fillRect(0, 0, 400, 120);
  c.toBlob(b => b.arrayBuffer().then(buf => res(Array.from(new Uint8Array(buf)))), 'image/png');
})).then(bytes => ({ name: 'visa.png', mimeType: 'image/png', buffer: Buffer.from(bytes) }));

test('stack by default: a tap brings the card up with its moves; grid and swipe a button away', async ({ page }) => {
  const errors = await openApp(page, { classicBudget: true });
  await cards(page);
  await expect(page.locator('.cw-sk')).toHaveCount(2);
  await expect(page.locator('.cw-detail')).toBeHidden();
  await page.locator('.cw-sk').nth(1).click();
  expect(await page.evaluate(() => ui.cardFlip)).toBe('c2');
  await expect(page.locator('.cw-sk.on')).toContainText('Travel');
  await expect(page.locator('.cw-detail')).toBeVisible();
  await page.getByRole('button', { name: 'Close the details' }).click();
  await expect(page.locator('.cw-detail')).toBeHidden();
  await page.locator('.cw-views').getByRole('button', { name: 'Grid' }).click();
  await expect(page.locator('.cw-gcard')).toHaveCount(2);
  expect(await page.evaluate(() => data.settings.cardsView)).toBe('grid');
  await page.locator('.cw-gcard').first().click();
  await expect(page.locator('.cw-detail')).toContainText('Recent');
  await page.locator('.cw-views').getByRole('button', { name: 'Swipe' }).click();
  await expect(page.locator('.cw-track .cw-card')).toHaveCount(2);
  expect(errors).toEqual([]);
});

test('a network logo imported as a PNG shows on every card of that network, small, and can be removed', async ({ page }) => {
  const errors = await openApp(page, { classicBudget: true });
  await cards(page);
  await page.evaluate(() => openCardForm('c1'));
  await page.locator('.cf-netlogo input[type=file]').setInputFiles(await png(page));
  await expect.poll(() => page.evaluate(() => (data.settings.cardNetworkLogos.visa || '').slice(0, 22))).toBe('data:image/png;base64,');
  const size = await page.evaluate(() => new Promise(r => { const i = new Image(); i.onload = () => r([i.width, i.height]); i.src = data.settings.cardNetworkLogos.visa; }));
  expect(size[0]).toBeLessThanOrEqual(240); expect(size[1]).toBeLessThanOrEqual(96);
  await page.evaluate(() => closeModal());
  await expect(page.locator('.cw-sk').first().locator('img.cw-netlogo')).toHaveCount(1);
  await expect(page.locator('.cw-sk').nth(1).locator('img.cw-netlogo')).toHaveCount(0);
  await page.evaluate(() => cardNetLogoRemove('visa'));
  await expect(page.locator('img.cw-netlogo')).toHaveCount(0);
  expect(errors).toEqual([]);
});
