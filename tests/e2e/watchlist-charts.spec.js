/* Watchlist charts (5 Dec 2026): one chart per coin you follow, from a faked CoinGecko history. */
const { test, expect } = require('@playwright/test');
const { openApp } = require('./helpers');

test('each coin you follow gets its chart for the period; point at it to read a price', async ({ page }) => {
  let asked = [];
  await page.route('https://api.coingecko.com/**', r => {
    const u = r.request().url();
    if (u.includes('/market_chart')) {
      asked.push(u);
      const now = Date.parse('2026-10-18T10:00:00Z');
      const prices = Array.from({ length: 300 }, (_, i) => [now - (300 - i) * 300000, 60000 + i * 10]);
      return r.fulfill({ contentType: 'application/json', body: JSON.stringify({ prices }) });
    }
    if (u.includes('/coins/markets')) return r.fulfill({ contentType: 'application/json', body: JSON.stringify([{ id: 'bitcoin', name: 'Bitcoin', symbol: 'btc', current_price: 63000, image: '', price_change_percentage_24h_in_currency: 1.5 }, { id: 'solana', name: 'Solana', symbol: 'sol', current_price: 150, image: '', price_change_percentage_24h_in_currency: -2 }]) });
    return r.fulfill({ contentType: 'application/json', body: '[]' });
  });
  const errors = await openApp(page);
  await page.evaluate(() => {
    data.watchlist = [
      { id: 'w1', kind: 'crypto', cgId: 'bitcoin', name: 'Bitcoin', ticker: 'BTC', addedAt: '2026-10-01' },
      { id: 'w2', kind: 'crypto', cgId: 'solana', name: 'Solana', ticker: 'SOL', addedAt: '2026-10-01' },
    ];
    localStorage.removeItem('trackr-watch-hist');
    goPage('watchlist');
  });
  await expect(page.locator('.wl-chart')).toHaveCount(2);
  await expect(page.locator('.wl-chart').first().locator('.lc-plot')).toBeVisible();
  await expect(page.locator('.wl-chart').nth(1).locator('.lc-plot')).toBeVisible();
  expect(asked.some(u => u.includes('/coins/bitcoin/market_chart') && u.includes('days=1'))).toBe(true);
  // Point at the chart: a price shows.
  const plot = page.locator('.wl-chart').first().locator('.lc-plot');
  await expect(async () => {
    const box = await plot.boundingBox();
    await page.mouse.move(box.x + box.width / 2 - 3, box.y + box.height / 2);
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await expect(plot.locator('.lc-tip')).toBeVisible({ timeout: 500 });
  }).toPass({ timeout: 8000 });
  // Another period asks for that history.
  await page.locator('.seg-row').getByRole('button', { name: '1M' }).click();
  await expect.poll(() => asked.some(u => u.includes('days=30'))).toBe(true);
  await expect(page.locator('.wl-charts-head')).toContainText('1M');
  expect(errors).toEqual([]);
});
