/* Inbox (4 Dec 2026, options C + A): To do shows one item at a time (what needs you first), a swipe
   right adds, left rejects; Done holds Already in Trackr and Rejected, and "Check again" puts a
   rejected item back in To check. Something new arriving is announced (names only). Supabase is
   faked in memory. */
const { test, expect } = require('@playwright/test');
const { openApp } = require('./helpers');

const URL = 'https://demo-test.supabase.co';
function fake(page) {
  const s = { items: [] };
  page.route(URL + '/rest/v1/rpc/*', async route => {
    const fn = route.request().url().split('/rpc/')[1], body = JSON.parse(route.request().postData() || '{}');
    const json = v => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(v) });
    if (fn === 'inbox_list') return json(s.items.filter(x => x.status === 'new'));
    if (fn === 'inbox_resolve') { s.items.forEach(x => { if (body.ids.includes(x.id)) x.status = body.status; }); return json(1); }
    if (fn === 'inbox_set_context' || fn === 'inbox_set_key') return route.fulfill({ status: 204, body: '' });
    if (fn === 'get_trackr_data') return json(null);
    return json({ ok: true });
  });
  return s;
}
const item = (n, extra) => Object.assign({ id: `00000000-0000-4000-8000-00000000000${n}`, channel: 'budget', status: 'new', source: 'Demo statement', created_at: '2026-10-18T09:0' + n + ':00Z' }, extra);

test('one at a time: needs-you first, swipe right adds, left rejects; Done; check again; arrival notice', async ({ page }) => {
  const errors = await openApp(page);
  const sb = fake(page);
  await page.evaluate(u => { saveSupabaseSyncConfig({ url: u, anonKey: 'test-anon-not-real', secret: 'test-secret-not-real', lastSeenUpdatedAt: null, pending: true }); data.settings.inboxChannels = { claude: true }; }, URL);
  const cat = await page.evaluate(() => data.categories.expense[0].id);
  await page.evaluate(() => inboxRefresh(true)); // learns what is there (nothing): no notice the first time
  sb.items.push(item(1, { item: { type: 'expense', date: '2026-10-17', amount: 12.4, name: 'Demo Bakery', category_id: cat } }),
    item(2, { item: { type: 'expense', date: '2026-10-16', amount: 9, name: 'Demo No Category' } }),
    item(3, { item: { type: 'expense', date: '2026-10-15', amount: 5, name: 'Demo Kiosk', category_id: cat } }));
  await page.evaluate(() => inboxRefresh(true));
  // Announced: in the notification centre, names only.
  const note = await page.evaluate(() => JSON.parse(localStorage.getItem('trackr-notification-log') || '[]').find(x => x.kind === 'inbox'));
  expect(note).toMatchObject({ kind: 'inbox', count: 3 });
  await page.evaluate(() => openInbox());
  await expect(page.locator('.ib-top')).toContainText('To do');
  await expect(page.locator('.ib-dcard')).toContainText('Demo No Category'); // needs you first
  await expect(page.locator('.ib-deck-pos')).toContainText('1 of 3');
  await page.evaluate(() => inboxGo('00000000-0000-4000-8000-000000000001'));
  await expect(page.locator('.ib-dcard')).toContainText('Demo Bakery');
  // Swipe right: added.
  const swipe = async dx => {
    const b = await page.locator('.ib-dcard').boundingBox();
    await page.mouse.move(b.x + b.width / 2, b.y + 20); await page.mouse.down();
    for (let i = 1; i <= 8; i++) await page.mouse.move(b.x + b.width / 2 + dx * i / 8, b.y + 22);
    await page.mouse.up();
  };
  // A simulated drag sometimes lands while the card is still being drawn: swipe again then. But a
  // swipe that worked only acts once the card has flown out (170 ms), so wait for it before trying
  // again: a second swipe meanwhile would land on the next card.
  const swipeUntil = async (name, dx, done) => {
    await expect(async () => {
      if (await done()) return;
      if (await page.locator('.ib-dcard', { hasText: name }).count()) await swipe(dx);
      await expect.poll(done, { timeout: 1500 }).toBe(true);
    }).toPass({ timeout: 10000 });
  };
  await swipeUntil('Demo Bakery', 260, () => page.evaluate(() => data.budgetTransactions.some(t => t.comment === 'Demo Bakery')));
  // Swipe left on the kiosk: rejected.
  await page.evaluate(() => inboxGo('00000000-0000-4000-8000-000000000003'));
  await expect(page.locator('.ib-dcard')).toContainText('Demo Kiosk');
  await swipeUntil('Demo Kiosk', -260, () => page.evaluate(() => (data.inboxRejected || []).length >= 1));
  expect(await page.evaluate(() => (data.inboxRejected || []).length)).toBe(1);
  // Done: Rejected, and Check again puts it back in To check.
  await page.locator('.ib-top').getByRole('button', { name: /Done/ }).click();
  await page.locator('.ib-tabs .tab-btn', { hasText: 'Rejected' }).click();
  await page.getByRole('button', { name: 'Check again' }).click();
  await expect(page.locator('.ib-item, .ib-dcard').filter({ hasText: 'Demo Kiosk' })).toContainText('check it again');
  expect(await page.evaluate(() => ui.ibTop)).toBe('todo');
  expect(errors).toEqual([]);
});
