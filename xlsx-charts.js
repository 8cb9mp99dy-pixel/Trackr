/* ===================== Real Excel charts in a workbook =====================
 * Its own file, loaded before ai-export.js. SheetJS (the free one bundled in assets/vendor) writes
 * cells, not charts. This adds native Excel charts to a workbook it wrote: it opens the .xlsx (a
 * zip) with SheetJS's own zip reader (XLSX.CFB), adds the chart and drawing parts Excel expects,
 * links them to one sheet, and zips it again. Excel, Numbers, LibreOffice and Google Sheets draw
 * them from the cells, so the charts stay live if you change a number. (4 Dec 2026, asked for:
 * "Excel charts, an export so an AI can review it".)
 *
 * xlsxAddCharts(XLSX, bytes, sheetNumber, charts) → new bytes (Uint8Array).
 *   charts: [{ type: 'line' | 'col' | 'bar', title, cat: "'Charts'!$A$2:$A$13",
 *              series: [{ name: "'Charts'!$B$1", val: "'Charts'!$B$2:$B$13", color: '2A78D6' }],
 *              from: { col, row }, to: { col, row } }]   (0-based cells for where the chart sits)
 * Pure apart from the XLSX object it is given (Node-tested with the bundled SheetJS).
 */
function xlsxChartXml(ch) {
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const line = ch.type === 'line', horiz = ch.type === 'bar';
  const ser = (s, i) => `<c:ser><c:idx val="${i}"/><c:order val="${i}"/><c:tx><c:strRef><c:f>${esc(s.name)}</c:f></c:strRef></c:tx>`
    + (line ? `<c:spPr><a:ln w="25400" cap="rnd"><a:solidFill><a:srgbClr val="${esc(s.color || '2A78D6')}"/></a:solidFill><a:round/></a:ln></c:spPr><c:marker><c:symbol val="none"/></c:marker>`
      : `<c:spPr><a:solidFill><a:srgbClr val="${esc(s.color || '2A78D6')}"/></a:solidFill></c:spPr><c:invertIfNegative val="0"/>`)
    + `<c:cat><c:strRef><c:f>${esc(ch.cat)}</c:f></c:strRef></c:cat><c:val><c:numRef><c:f>${esc(s.val)}</c:f></c:numRef></c:val>`
    + (line ? '<c:smooth val="0"/>' : '') + '</c:ser>';
  const body = line
    ? `<c:lineChart><c:grouping val="standard"/><c:varyColors val="0"/>${ch.series.map(ser).join('')}<c:marker val="1"/><c:axId val="5001"/><c:axId val="5002"/></c:lineChart>`
    : `<c:barChart><c:barDir val="${horiz ? 'bar' : 'col'}"/><c:grouping val="clustered"/><c:varyColors val="0"/>${ch.series.map(ser).join('')}<c:gapWidth val="70"/><c:axId val="5001"/><c:axId val="5002"/></c:barChart>`;
  const txt = '<c:txPr><a:bodyPr/><a:lstStyle/><a:p><a:pPr><a:defRPr sz="900"/></a:pPr><a:endParaRPr lang="en-GB"/></a:p></c:txPr>';
  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
    + '<c:chartSpace xmlns:c="http://schemas.openxmlformats.org/drawingml/2006/chart" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">'
    + '<c:roundedCorners val="0"/><c:chart>'
    + `<c:title><c:tx><c:rich><a:bodyPr/><a:lstStyle/><a:p><a:pPr><a:defRPr sz="1200" b="1"/></a:pPr><a:r><a:rPr lang="en-GB" sz="1200" b="1"/><a:t>${esc(ch.title)}</a:t></a:r></a:p></c:rich></c:tx><c:overlay val="0"/></c:title>`
    + '<c:autoTitleDeleted val="0"/><c:plotArea><c:layout/>' + body
    + `<c:catAx><c:axId val="5001"/><c:scaling><c:orientation val="${horiz ? 'maxMin' : 'minMax'}"/></c:scaling><c:delete val="0"/><c:axPos val="${horiz ? 'l' : 'b'}"/><c:numFmt formatCode="General" sourceLinked="1"/><c:majorTickMark val="none"/><c:minorTickMark val="none"/><c:tickLblPos val="nextTo"/>${txt}<c:crossAx val="5002"/><c:crosses val="autoZero"/><c:auto val="1"/><c:lblAlgn val="ctr"/><c:lblOffset val="100"/><c:noMultiLvlLbl val="0"/></c:catAx>`
    + `<c:valAx><c:axId val="5002"/><c:scaling><c:orientation val="minMax"/></c:scaling><c:delete val="0"/><c:axPos val="${horiz ? 'b' : 'l'}"/><c:majorGridlines><c:spPr><a:ln w="6350"><a:solidFill><a:srgbClr val="D9D9D9"/></a:solidFill></a:ln></c:spPr></c:majorGridlines><c:numFmt formatCode="#,##0" sourceLinked="0"/><c:majorTickMark val="none"/><c:minorTickMark val="none"/><c:tickLblPos val="nextTo"/>${txt}<c:crossAx val="5001"/><c:crosses val="autoZero"/><c:crossBetween val="between"/></c:valAx>`
    + '</c:plotArea>' + (ch.series.length > 1 ? '<c:legend><c:legendPos val="b"/><c:overlay val="0"/></c:legend>' : '')
    + '<c:plotVisOnly val="1"/><c:dispBlanksAs val="gap"/></c:chart></c:chartSpace>';
}
function xlsxDrawingXml(charts) {
  const at = (p, tag) => `<xdr:${tag}><xdr:col>${p.col}</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>${p.row}</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:${tag}>`;
  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
    + '<xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main">'
    + charts.map((ch, i) => `<xdr:twoCellAnchor editAs="oneCell">${at(ch.from, 'from')}${at(ch.to, 'to')}<xdr:graphicFrame macro=""><xdr:nvGraphicFramePr><xdr:cNvPr id="${i + 2}" name="Chart ${i + 1}"/><xdr:cNvGraphicFramePr/></xdr:nvGraphicFramePr><xdr:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/></xdr:xfrm><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/chart"><c:chart xmlns:c="http://schemas.openxmlformats.org/drawingml/2006/chart" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" r:id="rId${i + 1}"/></a:graphicData></a:graphic></xdr:graphicFrame><xdr:clientData/></xdr:twoCellAnchor>`).join('')
    + '</xdr:wsDr>';
}
function xlsxAddCharts(X, bytes, sheetNo, charts) {
  if (!charts || !charts.length) return bytes;
  const z = X.CFB.read(bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes), { type: 'buffer' });
  const enc = s => (typeof TextEncoder !== 'undefined' ? new TextEncoder().encode(s) : Buffer.from(s, 'utf8'));
  const dec = u => (typeof TextDecoder !== 'undefined' ? new TextDecoder().decode(u) : Buffer.from(u).toString('utf8'));
  const get = p => { const f = X.CFB.find(z, p); return f && f.content ? dec(f.content) : null; };
  const put = (p, text) => {
    const f = X.CFB.find(z, p), u = enc(text);
    if (f) { f.content = u; f.size = u.length; } else X.CFB.utils.cfb_add(z, p, u);
  };
  const sheet = `/xl/worksheets/sheet${sheetNo}.xml`, rels = `/xl/worksheets/_rels/sheet${sheetNo}.xml.rels`;
  let ws = get(sheet);
  if (!ws) throw new Error('No sheet ' + sheetNo + ' in the workbook');
  // A drawing number not used yet.
  let d = 1; while (get(`/xl/drawings/drawing${d}.xml`)) d++;
  let c0 = 1; while (get(`/xl/charts/chart${c0}.xml`)) c0++;
  // The sheet points to its drawing (after ignoredErrors, before anything that must come later).
  let r = get(rels) || '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"></Relationships>';
  let rid = 'rIdTrackrDrawing'; while (r.includes(`Id="${rid}"`)) rid += 'x';
  r = r.replace('</Relationships>', `<Relationship Id="${rid}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/drawing" Target="../drawings/drawing${d}.xml"/></Relationships>`);
  const after = ['<legacyDrawing', '<legacyDrawingHF', '<picture', '<oleObjects', '<controls', '<webPublishItems', '<tableParts', '<extLst', '</worksheet>'];
  const at = Math.min(...after.map(t => ws.indexOf(t)).filter(i => i >= 0));
  ws = ws.slice(0, at) + `<drawing r:id="${rid}"/>` + ws.slice(at);
  if (!/xmlns:r=/.test(ws.slice(0, 400))) ws = ws.replace('<worksheet ', '<worksheet xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" ');
  put(sheet, ws); put(rels, r);
  put(`/xl/drawings/drawing${d}.xml`, xlsxDrawingXml(charts));
  put(`/xl/drawings/_rels/drawing${d}.xml.rels`, '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
    + charts.map((ch, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/chart" Target="../charts/chart${c0 + i}.xml"/>`).join('') + '</Relationships>');
  charts.forEach((ch, i) => put(`/xl/charts/chart${c0 + i}.xml`, xlsxChartXml(ch)));
  let ct = get('/[Content_Types].xml');
  ct = ct.replace('</Types>', `<Override PartName="/xl/drawings/drawing${d}.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/>`
    + charts.map((ch, i) => `<Override PartName="/xl/charts/chart${c0 + i}.xml" ContentType="application/vnd.openxmlformats-officedocument.drawingml.chart+xml"/>`).join('') + '</Types>');
  put('/[Content_Types].xml', ct);
  const out = X.CFB.write(z, { fileType: 'zip', type: 'buffer', compression: true });
  return out instanceof Uint8Array ? out : new Uint8Array(out);
}

if (typeof module !== 'undefined' && module.exports) module.exports = { xlsxAddCharts, xlsxChartXml, xlsxDrawingXml };
