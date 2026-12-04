/* Real Excel charts added to a workbook SheetJS wrote: the parts Excel needs, linked to the sheet,
   and the file still opens. Invented numbers only. */
const test = require('node:test');
const assert = require('node:assert/strict');
const XLSX = require('../../assets/vendor/xlsx.full.min.js');
const { xlsxAddCharts, xlsxChartXml } = require('../../xlsx-charts.js');

function book() {
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([['Read me']]), 'Read me');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([['Month', 'In', 'Out'], ['2026-08', 100, 80], ['2026-09', 120, 90]]), 'Charts');
  return new Uint8Array(XLSX.write(wb, { bookType: 'xlsx', type: 'array' }));
}
const charts = [
  { type: 'col', title: 'In & out', cat: "'Charts'!$A$2:$A$3", series: [{ name: "'Charts'!$B$1", val: "'Charts'!$B$2:$B$3" }, { name: "'Charts'!$C$1", val: "'Charts'!$C$2:$C$3" }], from: { col: 4, row: 0 }, to: { col: 10, row: 15 } },
  { type: 'line', title: 'Net', cat: "'Charts'!$A$2:$A$3", series: [{ name: "'Charts'!$B$1", val: "'Charts'!$B$2:$B$3" }], from: { col: 4, row: 16 }, to: { col: 10, row: 30 } },
];

test('adds the chart and drawing parts and links them to the sheet', () => {
  const out = xlsxAddCharts(XLSX, book(), 2, charts);
  const z = XLSX.CFB.read(out, { type: 'buffer' });
  const txt = p => Buffer.from(XLSX.CFB.find(z, p).content).toString('utf8');
  assert.match(txt('/xl/charts/chart1.xml'), /<c:barChart>/);
  assert.match(txt('/xl/charts/chart2.xml'), /<c:lineChart>/);
  assert.match(txt('/xl/worksheets/sheet2.xml'), /<drawing r:id="rIdTrackrDrawing"\/>/);
  assert.match(txt('/xl/worksheets/_rels/sheet2.xml.rels'), /drawings\/drawing1\.xml/);
  assert.match(txt('/xl/drawings/_rels/drawing1.xml.rels'), /charts\/chart2\.xml/);
  assert.match(txt('/[Content_Types].xml'), /drawingml\.chart\+xml/);
  // The cells are untouched.
  const wb = XLSX.read(out, { type: 'array' });
  assert.deepEqual(XLSX.utils.sheet_to_json(wb.Sheets.Charts, { header: 1 })[2], ['2026-09', 120, 90]);
});

test('no charts: the bytes are unchanged; titles are escaped', () => {
  const b = book();
  assert.equal(xlsxAddCharts(XLSX, b, 2, []), b);
  assert.match(xlsxChartXml({ type: 'bar', title: 'A & <B>', cat: 'x', series: [{ name: 'n', val: 'v' }] }), /A &amp; &lt;B&gt;/);
  assert.throws(() => xlsxAddCharts(XLSX, b, 9, charts), /No sheet 9/);
});
