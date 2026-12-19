/* Dark mode (look C, the default since 4 Dec 2026): the top bar switch (a circle wipe) to the white
   version and back, kept after a reload, Settings → Display, red / green figures. */
const { test, expect } = require('@playwright/test');
const { openApp } = require('./helpers');

test('dark mode: switch, reload, settings, colours', async ({ page }, info) => {
  const errors = await openApp(page);
  const mode = () => page.evaluate(() => document.documentElement.getAttribute('data-mode'));
  expect(await mode()).toBe('dark');
  // On a phone the switch is in the top bar's ⋯ menu (19 Dec 2026).
  if (info.project.name === 'phone') { await page.locator('.topbar [aria-label="More"]').click(); await page.locator('.tb-menu').getByText('Light mode').click(); }
  else await page.getByRole('button', { name: 'Switch to light mode' }).click();
  await expect.poll(mode).toBe(null);
  await expect(page.locator('.fx-wipe')).toHaveCount(0);
  // Kept on this device, set before the first frame.
  await page.reload();
  await page.waitForFunction(() => document.querySelector('.main .page'));
  expect(await mode()).toBe(null);
  expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe('rgb(255, 255, 255)');
  if (info.project.name === 'phone') { await page.locator('.topbar [aria-label="More"]').click(); await page.locator('.tb-menu').getByText('Dark mode').click(); }
  else await page.getByRole('button', { name: 'Switch to dark mode' }).click();
  await expect.poll(mode).toBe('dark');
  await page.reload();
  await page.waitForFunction(() => document.querySelector('.main .page'));
  expect(await mode()).toBe('dark');
  const colours = await page.evaluate(() => {
    const s = getComputedStyle(document.body), el = document.createElement('span');
    el.className = 'positive'; document.body.appendChild(el);
    const pos = getComputedStyle(el).color; el.className = 'negative';
    const neg = getComputedStyle(el).color; el.remove();
    return { bg: s.backgroundColor, pos, neg, theme: document.querySelector('meta[name="theme-color"]').content };
  });
  expect(colours).toEqual({ bg: 'rgb(12, 12, 13)', pos: 'rgb(46, 240, 154)', neg: 'rgb(255, 77, 106)', theme: '#0C0C0D' });
  // Settings → Display: Auto follows the device.
  await page.evaluate(() => { goPage('settings'); ui.settingsOpenSections.display = true; render(); });
  await page.emulateMedia({ colorScheme: 'light' });
  await page.getByRole('group', { name: 'Appearance' }).getByRole('button', { name: 'Auto' }).click();
  expect(await mode()).toBe(null);
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect.poll(mode).toBe('dark');
  await page.getByRole('group', { name: 'Appearance' }).getByRole('button', { name: 'Light' }).click();
  expect(await mode()).toBe(null);
  expect(errors).toEqual([]);
});
