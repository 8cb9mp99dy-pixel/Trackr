/* News: feeds (as rss2json gives them) → headlines with a picture, merged newest first, each once.
   Invented headlines only. */
const test = require('node:test');
const assert = require('node:assert');
const { newsParse, newsMerge, newsImage, newsText } = require('../../news.js');

const feed = items => ({ status: 'ok', items });

test('an item keeps its title, link, picture, date and a short plain summary', () => {
  const [it] = newsParse(feed([{ title: 'Demo &amp; shares rise', link: 'https://example.com/a?x=1', pubDate: '2026-10-18 08:00:00', thumbnail: 'https://ichef.bbci.co.uk/ace/standard/240/demo.jpg',
    description: '<p>Demo &amp; shares rise. Markets moved <b>higher</b>.</p>' }]), 'Demo');
  assert.strictEqual(it.title, 'Demo & shares rise');
  assert.strictEqual(it.link, 'https://example.com/a?x=1');
  assert.strictEqual(it.image, 'https://ichef.bbci.co.uk/ace/standard/800/demo.jpg');
  assert.strictEqual(it.date, '2026-10-18T08:00:00.000Z');
  assert.ok(!/</.test(it.summary));
  assert.strictEqual(it.source, 'Demo');
});

test('pictures: enclosure, then an image in the text; only https', () => {
  assert.strictEqual(newsImage({ enclosure: { link: 'https://img.example.com/1.jpg' } }), 'https://img.example.com/1.jpg');
  assert.strictEqual(newsImage({ description: '<img src="https://img.example.com/2.png">' }), 'https://img.example.com/2.png');
  assert.strictEqual(newsImage({ thumbnail: 'http://img.example.com/3.jpg' }), '');
  assert.strictEqual(newsImage({ thumbnail: 'javascript:alert(1)' }), '');
});

test('a bad feed, or an item without a title or a web link, gives nothing', () => {
  assert.deepStrictEqual(newsParse({ status: 'error' }), []);
  assert.deepStrictEqual(newsParse(feed([{ title: '', link: 'https://example.com' }, { title: 'X', link: 'javascript:alert(1)' }])), []);
});

test('merging: newest first, the same article once (by link or title), at most max', () => {
  const a = { title: 'One', link: 'https://a.example.com/1?utm=x', date: '2026-10-18T08:00:00.000Z' };
  const b = { title: 'Two', link: 'https://b.example.com/2', date: '2026-10-18T09:00:00.000Z' };
  const a2 = { title: 'One', link: 'https://c.example.com/other', date: '2026-10-18T07:00:00.000Z' };
  const a3 = { title: 'Another', link: 'https://a.example.com/1', date: '2026-10-17T07:00:00.000Z' };
  assert.deepStrictEqual(newsMerge([[a, a3], [b, a2]]).map(x => x.title), ['Two', 'One']);
  assert.strictEqual(newsMerge([[a, b]], 1).length, 1);
});

test('plain text from HTML', () => {
  assert.strictEqual(newsText('<p>A&nbsp;&quot;b&quot; &#39;c&#39;</p>'), 'A "b" \'c\'');
});

test('market moves: the biggest 24 h moves either way, stablecoins left out, with their week', () => {
  const { marketMoves, newsSpark } = require('../../news.js');
  const q = (id, price, pct) => ({ id, name: id, symbol: id, image: 'https://img.example.com/' + id + '.png', current_price: price, price_change_percentage_24h_in_currency: pct, sparkline_in_7d: { price: [1, 2, 3] } });
  const m = marketMoves([q('a', 100, 2), q('b', 50, -9), q('usd', 1.0, 0.1), q('c', 10, 5)], 2);
  assert.deepStrictEqual(m.map(x => x.id), ['b', 'c']);
  assert.strictEqual(m[0].line.length, 3);
  assert.strictEqual(newsSpark([1], 10, 10), null);
  assert.match(newsSpark([1, 2], 10, 10), /^M0\.0 /);
});
