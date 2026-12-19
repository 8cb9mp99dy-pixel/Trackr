/* The layout kept with the data (overhaul, 19 Dec 2026): your order first, gone ids dropped, new ones after. */
const test = require('node:test');
const assert = require('node:assert');
const { layoutMerge } = require('../../layout.js');

test('your order first, sections gone are dropped, new ones follow in the app\'s order', () => {
  assert.deepStrictEqual(layoutMerge(['c', 'a', 'gone'], ['a', 'b', 'c', 'd']), ['c', 'a', 'b', 'd']);
  assert.deepStrictEqual(layoutMerge(null, ['a', 'b']), ['a', 'b']);
  assert.deepStrictEqual(layoutMerge(['b', 'b'], ['a', 'b']), ['b', 'a']);
});
