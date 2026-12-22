/* ===================== Constants ===================== */
const STORAGE_KEY = 'trackr-v1';

const THEMES = [
  { id: 'default', name: 'Default', sub: 'Indigo dark', swatches: ['#0A0A14', '#6C63FF', '#34C77B', '#E8963C'] },
  { id: 'maritime', name: 'Maritime', sub: 'Navy · Gold · Aqua', swatches: ['#163944', '#C79A5B', '#B8C4CC', '#6FA8AA'] },
  { id: 'emerald', name: 'Emerald Pine', sub: 'Forest · Lime · Green', swatches: ['#1B3A26', '#C7E36B', '#D9EFC8', '#6FBF7F'] },
  { id: 'arctic', name: 'Arctic', sub: 'Deep Teal · Mint · Warm Yellow', swatches: ['#16332E', '#8FE0C9', '#E8A93C', '#16332E'] },
  { id: 'palladian', name: 'Palladian', sub: 'Warm neutrals · Blue · Flame', swatches: ['#3A4356', '#EDE8DE', '#E0895A', '#EDE4D2'] },
  { id: 'neon', name: 'Neon Lime', sub: 'Black · Lime · Gray', swatches: ['#0A0A0A', '#C6E92F', '#FFFFFF', '#8A8A8A'] },
  { id: 'clean', name: 'Clean White', sub: 'Minimal · Light · Modern', swatches: ['#FFFFFF', '#12141C', '#9CA3AF'] },
];

const CURRENCIES = ['EUR', 'USD', 'GBP', 'CHF'];
const CURRENCY_SYMBOL = { EUR: '€', USD: '$', GBP: '£', CHF: 'CHF\u00a0' }; // "CHF 18.80" (clearer than "Fr", 18 Nov 2026)

const ACCOUNT_COLORS = ['#6C63FF', '#34C77B', '#E8963C', '#4FA6D9', '#E5484D', '#C79A5B', '#8FE0C9', '#EDE4D2', '#E0895A', '#C6E92F'];
const POCKET_COLORS = ['#6C63FF', '#34C77B', '#E8963C', '#4FA6D9', '#E5484D', '#C79A5B', '#8FE0C9', '#EDE4D2'];
// Full palette color picker (item 8) — a grid of curated colors plus a "More colors" custom
// swatch backed by a native <input type="color">, similar in spirit to the Microsoft 365
// color picker (a theme/standard grid + a custom-color option for anything outside it).
const FULL_COLOR_PALETTE = [
  ['#12141C', '#4B4F5A', '#8A8DA0', '#C7C9D6', '#EDE4D2', '#6C63FF', '#4FA6D9', '#34C77B', '#E8963C', '#E5484D'],
  ['#C79A5B', '#8FE0C9', '#E0895A', '#C6E92F', '#9B5DE5', '#F15BB5', '#00BBF9', '#00F5D4', '#FEE440', '#FF7A5C'],
];
const ASSET_TYPE_COLORS = { Stocks: '#6C63FF', ETFs: '#4FA6D9', Crypto: '#E8963C', 'Private Equity': '#C79A5B', Gold: '#E8A93C', 'Real Estate': '#34C77B', Other: '#8A8DA0' };
/* User-customizable override on top of the ASSET_TYPE_COLORS defaults (persisted per asset-type
   name in data.settings.assetTypeColors) — lets the Portfolio breakdown's colors be repainted
   from the same full palette used everywhere else, including for custom asset categories the
   user added themselves (which otherwise all fall back to the same gray). */
function assetTypeColor(type) {
  return (data.settings.assetTypeColors && data.settings.assetTypeColors[type]) || ASSET_TYPE_COLORS[type] || '#8A8DA0';
}
/* The i-th slice of a chart (biggest first): one of the chart colours below. */
function fxShade(i) { return chartColor(i); }
/* Charts keep colours in this black-and-white app (your choice, 2 Nov 2026): the i-th series is
   one of eight hues, always in the same order (futuristic.css --chart-1…8, a light and a dark
   step of each, checked for colour blindness and contrast). Never cycled: a 9th series and
   beyond is grey (--chart-other), the "Other" of the chart. */
const CHART_SLOTS = 8;
function chartColor(i) { return i >= 0 && i < CHART_SLOTS ? `var(--chart-${i + 1})` : 'var(--chart-other)'; }
/* A category keeps one colour on every chart and every month: the eight colours go to your
   eight biggest categories over all time (expenses and incomes each); smaller ones are grey. */
let categorySlots = null;
function categoryChartColor(kind, catId) {
  const txs = data.budgetTransactions || [], key = txs.length + '|' + (data.updatedAt || '');
  if (!categorySlots || categorySlots.key !== key) {
    const tot = { expense: {}, income: {} };
    txs.forEach(t => { if (tot[t.type]) { const k = t.categoryId || '_none'; tot[t.type][k] = (tot[t.type][k] || 0) + txEUR(t); } });
    const rank = m => Object.fromEntries(Object.entries(m).sort((a, b) => b[1] - a[1]).map(([id], i) => [id, i]));
    categorySlots = { key, expense: rank(tot.expense), income: rank(tot.income) };
  }
  const i = (categorySlots[kind] || {})[catId || '_none'];
  return chartColor(i == null ? CHART_SLOTS : i);
}
/* A type keeps its colour on every chart, whatever its size: the one you picked, else its own
   chart colour (the usual types have one each); a type of your own takes its place by size. */
const CHART_TYPE_SLOTS = { Cash: 0, Stocks: 1, ETFs: 2, Crypto: 3, Gold: 4, 'Real Estate': 5, 'Private Equity': 6, Bonds: 7, Other: CHART_SLOTS };
function chartShade(type, i, n) {
  const own = data.settings.assetTypeColors && data.settings.assetTypeColors[type];
  return own || (type in CHART_TYPE_SLOTS ? chartColor(CHART_TYPE_SLOTS[type]) : fxShade(i, n));
}
/* The colours of the types on one chart, biggest first: a usual type keeps its own, a type of
   your own takes the first colour no other type on the chart has. { type: colour } */
function chartTypeColors(types) {
  const own = data.settings.assetTypeColors || {}, out = {}, taken = new Set();
  types.forEach(t => { if (!own[t] && t in CHART_TYPE_SLOTS) taken.add(CHART_TYPE_SLOTS[t]); });
  let next = 0;
  types.forEach(t => {
    if (own[t]) out[t] = own[t];
    else if (t in CHART_TYPE_SLOTS) out[t] = chartColor(CHART_TYPE_SLOTS[t]);
    else { while (taken.has(next)) next++; out[t] = chartColor(next); taken.add(next); }
  });
  return out;
}
/* ---- Investment type (your own grouping) and 5-year average return ----
   Separate from the asset category (Stocks / ETFs / Gold… which decides the tab it shows in):
   what the investment really is — World equities, Bonds, Gold, Energy… — used by "Invested by
   type" and the Loan page. Set it by hand on each position; until you do, it's guessed from the
   name, and falls back to the category. The 5-year average return (% per year) is also typed
   by hand and feeds the Loan page's "your 5-yr averages" projection. */
const ASSET_GROUP_SUGGESTIONS = ['World equities', 'US equities', 'Europe equities', 'Emerging markets', 'Bonds', 'Gold', 'Energy', 'Real estate', 'Crypto', 'Cash'];
const ASSET_GROUP_COLORS = { 'World equities': '#4FA6D9', Bonds: '#B57BFF', Gold: '#E8A93C', Energy: '#46C2C8', Crypto: '#E8963C' };
function guessAssetGroup(a) {
  const n = String((a && a.name) || '').toLowerCase();
  if (/energy|energie|oil|petrol/.test(n)) return 'Energy';
  if (/gold|\bor\b|xetra-gold|bullion/.test(n)) return 'Gold';
  if (/bond|aggregate|treasury|obligation|govt|government|corporate|gilt/.test(n)) return 'Bonds';
  if (/msci world|ftse all-world|all-world|acwi|world index|global equity|core msci world/.test(n)) return 'World equities';
  if (/emerging|\bem\b/.test(n)) return 'Emerging markets';
  if (/s&p ?500|nasdaq|msci usa|us equity/.test(n)) return 'US equities';
  return '';
}
function assetGroup(a) {
  if (!a) return '';
  return String(a.group || '').trim() || guessAssetGroup(a) || a.assetType || 'Other';
}
function assetGroupColor(g) { return ASSET_GROUP_COLORS[g] || (ASSET_TYPE_COLORS[g] ? assetTypeColor(g) : hashColor(g)); }
function assetReturn5y(a) { const n = parseFloat(String(a && a.return5y != null ? a.return5y : '').replace(',', '.')); return isFinite(n) ? n : null; }
function setAssetMeta(assetId, key, value) {
  const a = assetById(assetId);
  if (!a) return;
  a[key] = String(value == null ? '' : value).trim();
  save(); render();
}
function setAssetTypeColor(type, color) {
  data.settings.assetTypeColors = data.settings.assetTypeColors || {};
  data.settings.assetTypeColors[type] = color;
  ui.assetColorPickerOpen = null;
  save(); render();
}
function toggleAssetColorPicker(type) { ui.assetColorPickerOpen = ui.assetColorPickerOpen === type ? null : type; render(); }
function saveAssetColorFromPicker(i, type) {
  const el = document.querySelector('#breakdown-color-picker-' + i + ' .swatch-dot.selected');
  if (!el) return;
  setAssetTypeColor(type, el.dataset.color);
}

/* Line icons (Tabler, MIT) — used instead of emoji for the app's own buttons and menu, so
   the interface stays quiet; emoji remain only where they carry meaning (your categories). */
const ICON_PATHS = {
  home: '<path d="M5 12l-2 0l9 -9l9 9l-2 0"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2 -2v-7"/><path d="M9 21v-6a2 2 0 0 1 2 -2h2a2 2 0 0 1 2 2v6"/>',
  bank: '<path d="M3 21l18 0"/><path d="M3 10l18 0"/><path d="M5 6l7 -3l7 3"/><path d="M4 10l0 11"/><path d="M20 10l0 11"/><path d="M8 14l0 3"/><path d="M12 14l0 3"/><path d="M16 14l0 3"/>',
  receipt: '<path d="M5 21v-16a2 2 0 0 1 2 -2h10a2 2 0 0 1 2 2v16l-3 -2l-2 2l-2 -2l-2 2l-2 -2l-3 2"/><path d="M9 7l6 0"/><path d="M9 11l6 0"/><path d="M13 15l2 0"/>',
  trend: '<path d="M3 17l6 -6l4 4l8 -8"/><path d="M14 7l7 0l0 7"/>',
  bolt: '<path d="M13 3l0 7l6 0l-8 11l0 -7l-6 0l8 -11"/>',
  settings: '<path d="M10.325 4.317c.426 -1.756 2.924 -1.756 3.35 0a1.724 1.724 0 0 0 2.573 1.066c1.543 -.94 3.31 .826 2.37 2.37a1.724 1.724 0 0 0 1.065 2.572c1.756 .426 1.756 2.924 0 3.35a1.724 1.724 0 0 0 -1.066 2.573c.94 1.543 -.826 3.31 -2.37 2.37a1.724 1.724 0 0 0 -2.572 1.065c-.426 1.756 -2.924 1.756 -3.35 0a1.724 1.724 0 0 0 -2.573 -1.066c-1.543 .94 -3.31 -.826 -2.37 -2.37a1.724 1.724 0 0 0 -1.065 -2.572c-1.756 -.426 -1.756 -2.924 0 -3.35a1.724 1.724 0 0 0 1.066 -2.573c-.94 -1.543 .826 -3.31 2.37 -2.37c1 .608 2.296 .07 2.572 -1.065z"/><path d="M9 12a3 3 0 1 0 6 0a3 3 0 0 0 -6 0"/>',
  trash: '<path d="M4 7l16 0"/><path d="M10 11l0 6"/><path d="M14 11l0 6"/><path d="M5 7l1 12a2 2 0 0 0 2 2h8a2 2 0 0 0 2 -2l1 -12"/><path d="M9 7v-3a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v3"/>',
  edit: '<path d="M4 20h4l10.5 -10.5a2.828 2.828 0 1 0 -4 -4l-10.5 10.5v4"/><path d="M13.5 6.5l4 4"/>',
  eye: '<path d="M10 12a2 2 0 1 0 4 0a2 2 0 0 0 -4 0"/><path d="M21 12c-2.4 4 -5.4 6 -9 6c-3.6 0 -6.6 -2 -9 -6c2.4 -4 5.4 -6 9 -6c3.6 0 6.6 2 9 6"/>',
  eyeOff: '<path d="M10.585 10.587a2 2 0 0 0 2.829 2.828"/><path d="M16.681 16.673a8.717 8.717 0 0 1 -4.681 1.327c-3.6 0 -6.6 -2 -9 -6c1.272 -2.12 2.712 -3.678 4.32 -4.674m2.86 -1.146a9.055 9.055 0 0 1 1.82 -.18c3.6 0 6.6 2 9 6c-.666 1.11 -1.379 2.067 -2.138 2.87"/><path d="M3 3l18 18"/>',
  search: '<path d="M10 10m-7 0a7 7 0 1 0 14 0a7 7 0 1 0 -14 0"/><path d="M21 21l-6 -6"/>',
  photo: '<path d="M15 8h.01"/><path d="M3 6a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v12a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3v-12z"/><path d="M3 16l5 -5c.928 -.893 2.072 -.893 3 0l5 5"/><path d="M14 14l1 -1c.928 -.893 2.072 -.893 3 0l3 3"/>',
  copy: '<path d="M7 7m0 2.667a2.667 2.667 0 0 1 2.667 -2.667h8.666a2.667 2.667 0 0 1 2.667 2.667v8.666a2.667 2.667 0 0 1 -2.667 2.667h-8.666a2.667 2.667 0 0 1 -2.667 -2.667z"/><path d="M4.012 16.737a2.005 2.005 0 0 1 -1.012 -1.737v-10c0 -1.1 .9 -2 2 -2h10c.75 0 1.158 .385 1.5 1"/>',
  chevronDown: '<path d="M6 9l6 6l6 -6"/>',
  chevronUp: '<path d="M6 15l6 -6l6 6"/>',
  grip: '<circle cx="9" cy="6" r=".9"/><circle cx="15" cy="6" r=".9"/><circle cx="9" cy="12" r=".9"/><circle cx="15" cy="12" r=".9"/><circle cx="9" cy="18" r=".9"/><circle cx="15" cy="18" r=".9"/>',
  chevronRight: '<path d="M9 6l6 6l-6 6"/>',
  chevronLeft: '<path d="M15 6l-6 6l6 6"/>',
  pie: '<path d="M10 3.2a9 9 0 1 0 10.8 10.8a1 1 0 0 0 -1 -1h-6.8a2 2 0 0 1 -2 -2v-7a.9 .9 0 0 0 -1 -.8"/><path d="M15 3.5a9 9 0 0 1 5.5 5.5h-4.5a1 1 0 0 1 -1 -1v-4.5"/>',
  target: '<path d="M12 12m-1 0a1 1 0 1 0 2 0a1 1 0 1 0 -2 0"/><path d="M12 12m-5 0a5 5 0 1 0 10 0a5 5 0 1 0 -10 0"/><path d="M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0 -18 0"/>',
  compass: '<path d="M8 16l2 -6l6 -2l-2 6l-6 2"/><path d="M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0 -18 0"/>',
  dots: '<path d="M5 12m-1 0a1 1 0 1 0 2 0a1 1 0 1 0 -2 0"/><path d="M12 12m-1 0a1 1 0 1 0 2 0a1 1 0 1 0 -2 0"/><path d="M19 12m-1 0a1 1 0 1 0 2 0a1 1 0 1 0 -2 0"/>',
  share: '<path d="M6 12m-3 0a3 3 0 1 0 6 0a3 3 0 1 0 -6 0"/><path d="M18 6m-3 0a3 3 0 1 0 6 0a3 3 0 1 0 -6 0"/><path d="M18 18m-3 0a3 3 0 1 0 6 0a3 3 0 1 0 -6 0"/><path d="M8.7 10.7l6.6 -3.4"/><path d="M8.7 13.3l6.6 3.4"/>',
  file: '<path d="M14 3v4a1 1 0 0 0 1 1h4"/><path d="M17 21h-10a2 2 0 0 1 -2 -2v-14a2 2 0 0 1 2 -2h7l5 5v11a2 2 0 0 1 -2 2z"/><path d="M9 13l6 0"/><path d="M9 17l6 0"/>',
  plus: '<path d="M12 5l0 14"/><path d="M5 12l14 0"/>',
  alert: '<path d="M3 12a9 9 0 1 0 18 0a9 9 0 0 0 -18 0"/><path d="M12 8v4"/><path d="M12 16h.01"/>',
  info: '<path d="M3 12a9 9 0 1 0 18 0a9 9 0 0 0 -18 0"/><path d="M12 9h.01"/><path d="M11 12h1v4h1"/>',
  download: '<path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2 -2v-2"/><path d="M7 11l5 5l5 -5"/><path d="M12 4l0 12"/>',
  bell: '<path d="M10 5a2 2 0 1 1 4 0a7 7 0 0 1 4 6v3a4 4 0 0 0 2 3h-16a4 4 0 0 0 2 -3v-3a7 7 0 0 1 4 -6"/><path d="M9 17v1a3 3 0 0 0 6 0v-1"/>',
  calendar: '<path d="M4 7a2 2 0 0 1 2 -2h12a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2v-12z"/><path d="M16 3v4"/><path d="M8 3v4"/><path d="M4 11h16"/>',
  list: '<path d="M9 6l11 0"/><path d="M9 12l11 0"/><path d="M9 18l11 0"/><path d="M5 6l0 .01"/><path d="M5 12l0 .01"/><path d="M5 18l0 .01"/>',
  table: '<path d="M3 5a2 2 0 0 1 2 -2h14a2 2 0 0 1 2 2v14a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2v-14z"/><path d="M3 10h18"/><path d="M10 3v18"/>',
  sort: '<path d="M3 9l4 -4l4 4m-4 -4v14"/><path d="M21 15l-4 4l-4 -4m4 4v-14"/>',
  maximize: '<path d="M4 8v-2a2 2 0 0 1 2 -2h2"/><path d="M4 16v2a2 2 0 0 0 2 2h2"/><path d="M16 4h2a2 2 0 0 1 2 2v2"/><path d="M16 20h2a2 2 0 0 0 2 -2v-2"/>',
  swap: '<path d="M7 10h14l-4 -4"/><path d="M17 14h-14l4 4"/>',
  folder: '<path d="M5 4h4l3 3h7a2 2 0 0 1 2 2v8a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2v-11a2 2 0 0 1 2 -2"/>',
  x: '<path d="M18 6l-12 12"/><path d="M6 6l12 12"/>',
  lock: '<path d="M5 13a2 2 0 0 1 2 -2h10a2 2 0 0 1 2 2v6a2 2 0 0 1 -2 2h-10a2 2 0 0 1 -2 -2v-6z"/><path d="M11 16a1 1 0 1 0 2 0a1 1 0 0 0 -2 0"/><path d="M8 11v-4a4 4 0 1 1 8 0v4"/>',
  undo: '<path d="M9 14l-4 -4l4 -4"/><path d="M5 10h11a4 4 0 1 1 0 8h-1"/>',
  check: '<path d="M5 12l5 5l10 -10"/>',
  refresh: '<path d="M20 11a8.1 8.1 0 0 0 -15.5 -2m-.5 -4v4h4"/><path d="M4 13a8.1 8.1 0 0 0 15.5 2m.5 4v-4h-4"/>',
  briefcase: '<path d="M3 9a2 2 0 0 1 2 -2h14a2 2 0 0 1 2 2v9a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2z"/><path d="M8 7v-2a2 2 0 0 1 2 -2h4a2 2 0 0 1 2 2v2"/><path d="M12 12l0 .01"/><path d="M3 13a20 20 0 0 0 18 0"/>',
  moon: '<path d="M12 3c.132 0 .263 0 .393 0a7.5 7.5 0 0 0 7.92 12.446a9 9 0 1 1 -8.313 -12.454z"/>',
  sun: '<path d="M12 12m-4 0a4 4 0 1 0 8 0a4 4 0 1 0 -8 0"/><path d="M3 12h1m8 -9v1m8 8h1m-9 8v1m-6.4 -15.4l.7 .7m12.1 -.7l-.7 .7m0 11.4l.7 .7m-12.1 -.7l-.7 .7"/>',
  wallet: '<path d="M17 8v-3a1 1 0 0 0 -1 -1h-10a2 2 0 0 0 0 4h12a1 1 0 0 1 1 1v3m0 4v3a1 1 0 0 1 -1 1h-12a2 2 0 0 1 -2 -2v-12"/><path d="M20 12v4h-4a2 2 0 0 1 0 -4h4"/>',
  // Things you own (things.js)
  car: '<path d="M7 17m-2 0a2 2 0 1 0 4 0a2 2 0 1 0 -4 0"/><path d="M17 17m-2 0a2 2 0 1 0 4 0a2 2 0 1 0 -4 0"/><path d="M5 17h-2v-6l2 -5h9l4 5h1a2 2 0 0 1 2 2v4h-2m-4 0h-6m-6 -6h15m-6 0v-5"/>',
  moto: '<path d="M5 16m-3 0a3 3 0 1 0 6 0a3 3 0 1 0 -6 0"/><path d="M19 16m-3 0a3 3 0 1 0 6 0a3 3 0 1 0 -6 0"/><path d="M7.5 14h5l4 -4h-10.5m1.5 4l4 -4"/><path d="M13 6h2l1.5 3l2 4"/>',
  bike: '<path d="M5 18m-3 0a3 3 0 1 0 6 0a3 3 0 1 0 -6 0"/><path d="M19 18m-3 0a3 3 0 1 0 6 0a3 3 0 1 0 -6 0"/><path d="M12 19l0 -4l-3 -3l5 -4l2 3l3 0"/><path d="M17 5m-1 0a1 1 0 1 0 2 0a1 1 0 1 0 -2 0"/>',
  phone: '<path d="M6 5a2 2 0 0 1 2 -2h8a2 2 0 0 1 2 2v14a2 2 0 0 1 -2 2h-8a2 2 0 0 1 -2 -2v-14z"/><path d="M11 4h2"/><path d="M12 17v.01"/>',
  laptop: '<path d="M3 19l18 0"/><path d="M5 6m0 1a1 1 0 0 1 1 -1h12a1 1 0 0 1 1 1v8a1 1 0 0 1 -1 1h-12a1 1 0 0 1 -1 -1z"/>',
  sofa: '<path d="M4 11a2 2 0 0 1 2 2v1h12v-1a2 2 0 1 1 4 0v5a1 1 0 0 1 -1 1h-18a1 1 0 0 1 -1 -1v-5a2 2 0 0 1 2 -2z"/><path d="M4 11v-3a3 3 0 0 1 3 -3h10a3 3 0 0 1 3 3v3"/><path d="M12 5v9"/>',
  box: '<path d="M12 3l8 4.5l0 9l-8 4.5l-8 -4.5l0 -9l8 -4.5"/><path d="M12 12l8 -4.5"/><path d="M12 12l0 9"/><path d="M12 12l-8 -4.5"/>',
};
function ic(name, size) {
  size = size || 16;
  return `<svg class="ic" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON_PATHS[name] || ''}</svg>`;
}

// `phone: true` = shown in the iPhone bottom bar; the others are under "More" there.
const NAV_ITEMS = [
  { id: 'dashboard', label: 'Overview', icon: 'home', phone: true },
  { id: 'wealth', label: 'Wealth', icon: 'pie', phone: true },
  { id: 'goals', label: 'Goals', icon: 'target' },
  { id: 'analysis', label: 'Analysis', icon: 'compass' },
  { id: 'budget', label: 'Budget', icon: 'receipt', phone: true },
  { id: 'income', label: 'Income plan', icon: 'swap' },
  { id: 'investments', label: 'Investments', icon: 'trend', phone: true },
  { id: 'accounts', label: 'Accounts', icon: 'bank' },
  { id: 'settings', label: 'Settings', icon: 'settings' },
];

/* Single source of truth for budget categories — used both to seed defaultData() (fresh
   installs) and by migrateBudgetCategories() (existing saves, reconciled by id so nothing the
   user already added/renamed is ever touched, only missing icons/categories/subcategories are
   backfilled in). Keeping one copy avoids the two ever drifting apart.
   Built around a student's real money flows (family support, grants/scholarships, part-time and
   gig work, housing aid, study costs, going out, travel/exchange) — deliberately broad, since an
   unused subcategory costs nothing but a missing one forces a miscategorized transaction. */
const _sc = (id, name, icon) => ({ id, name, icon });
const BUDGET_CATEGORIES_TEMPLATE = {
  income: [
    { id: 'inc_salary', name: 'Salary', icon: '💼', subcategories: [
      _sc('sci_parttime', 'Part-time Job', '🧑‍🍳'), _sc('sci_campusjob', 'Campus / Student Job', '🏫'),
      _sc('sci_internship', 'Internship Pay', '🧑‍💼'), _sc('sci_summerjob', 'Summer Job', '☀️'),
      _sc('sci_apprentice', 'Apprenticeship / Work-study Pay', '🛠️'), _sc('sci_bonus', 'Bonus & Overtime', '💶'),
      _sc('sci_holidaypay', 'Holiday Pay', '🏖️'),
    ] },
    { id: 'inc_freelance', name: 'Freelance', icon: '🧑‍💻', subcategories: [
      _sc('sci_tutoring', 'Tutoring & Private Lessons', '🧑‍🏫'), _sc('sci_freelanceprojects', 'Freelance Projects', '💻'),
      _sc('sci_gigwork', 'Gig Work (Delivery / Rides)', '🛵'), _sc('sci_babysitting', 'Babysitting', '🍼'),
      _sc('sci_petsitting', 'Pet Sitting & Dog Walking', '🐕'), _sc('sci_surveys', 'Surveys & Paid Studies', '📝'),
      _sc('sci_translation', 'Translation & Writing', '🌐'), _sc('sci_creative', 'Design / Photo / Video', '🎨'),
      _sc('sci_eventwork', 'Event & Promo Work', '🎪'),
    ] },
    { id: 'inc_family', name: 'Family Support', icon: '👪', subcategories: [
      _sc('sci_allowance', 'Monthly Allowance', '💶'), _sc('sci_familyrent', 'Rent Contribution', '🏠'),
      _sc('sci_familytuition', 'Tuition Contribution', '🎓'), _sc('sci_familyoneoff', 'One-off Help', '🤝'),
      _sc('sci_familygroceries', 'Groceries / Bills Paid by Family', '🛒'),
    ] },
    { id: 'inc_grants', name: 'Scholarships & Grants', icon: '🎓', subcategories: [
      _sc('sci_govgrant', 'Government Study Grant', '🏛️'), _sc('sci_meritschol', 'Merit Scholarship', '🏆'),
      _sc('sci_needschol', 'Need-based Scholarship', '🤲'), _sc('sci_bursary', 'University Bursary', '🏫'),
      _sc('sci_erasmus', 'Erasmus / Exchange Grant', '✈️'), _sc('sci_researchgrant', 'Research / Thesis Grant', '🔬'),
      _sc('sci_foundation', 'Foundation / Company Scholarship', '🏢'), _sc('sci_stipend', 'Stipend / Fellowship', '📜'),
    ] },
    { id: 'inc_benefits', name: 'Government Benefits', icon: '🏛️', subcategories: [
      _sc('sci_housingaid', 'Housing Allowance / Rent Aid', '🏠'), _sc('sci_familyallowance', 'Family / Child Allowance', '👨‍👩‍👧'),
      _sc('sci_transitsubsidy', 'Transport Subsidy', '🚌'), _sc('sci_mealsubsidy', 'Meal Subsidy', '🍱'),
      _sc('sci_healthsubsidy', 'Health Insurance Subsidy', '🩺'), _sc('sci_jobseeker', 'Job-seeker Benefit', '🔎'),
    ] },
    { id: 'inc_loans', name: 'Student Loans & Credit', icon: '🏦', subcategories: [
      _sc('sci_studentloan', 'Student Loan Disbursement', '🎓'), _sc('sci_aidrefund', 'Financial Aid Refund', '↩️'),
      _sc('sci_emergencyloan', 'Emergency / Hardship Loan', '🆘'), _sc('sci_familyloan', 'Loan from Family / Friends', '🤝'),
    ] },
    { id: 'inc_invret', name: 'Investment Returns', icon: '📈', subcategories: [
      _sc('sci_dividends', 'Dividends', '💵'), _sc('sci_interest', 'Interest', '🏦'),
      _sc('sci_capgains', 'Capital Gains', '📈'), _sc('sci_crypto', 'Crypto Gains & Staking', '🪙'),
    ] },
    { id: 'inc_rental', name: 'Rental Income', icon: '🏠', subcategories: [
      _sc('sci_subletting', 'Room / Subletting', '🛏️'), _sc('sci_shorttermrental', 'Short-term Rental', '🧳'),
      _sc('sci_parkingrental', 'Parking / Storage Rental', '🅿️'),
    ] },
    { id: 'inc_sales', name: 'Sales & Resale', icon: '🏷️', subcategories: [
      _sc('sci_sellbooks', 'Used Textbooks', '📚'), _sc('sci_sellclothes', 'Second-hand Clothes', '👕'),
      _sc('sci_sellelectronics', 'Electronics', '📱'), _sc('sci_sellfurniture', 'Furniture & Home', '🛋️'),
      _sc('sci_selltickets', 'Tickets & Events', '🎫'), _sc('sci_sellbike', 'Bike / Vehicle', '🚲'),
    ] },
    { id: 'inc_refunds', name: 'Refunds & Reimbursements', icon: '↩️', subcategories: [
      _sc('sci_taxrefund', 'Tax Refund', '🧾'), _sc('sci_depositrefund', 'Rental Deposit Refund', '🔑'),
      _sc('sci_cashback', 'Cashback & Rewards', '💳'), _sc('sci_expensereimb', 'Expense Reimbursement', '🧾'),
      _sc('sci_insurancepayout', 'Insurance Payout', '🛡️'), _sc('sci_friendrepay', 'Friends Paying Me Back', '🍕'),
      _sc('sci_healthreimb', 'Health Reimbursement', '🩺'), _sc('sci_purchaserefund', 'Returned Purchase', '📦'),
    ] },
    { id: 'inc_gifts', name: 'Gifts Received', icon: '🎁', subcategories: [
      _sc('sci_birthday', 'Birthday Money', '🎂'), _sc('sci_holidaygift', 'Holiday Money', '🎄'),
      _sc('sci_graduationgift', 'Graduation Gift', '🎓'), _sc('sci_giftcards', 'Gift Cards', '💳'),
    ] },
    { id: 'inc_other', name: 'Other', icon: '💰', subcategories: [
      _sc('sci_prizes', 'Prizes & Competitions', '🏆'), _sc('sci_lostfound', 'Found / Returned Money', '🍀'),
      _sc('sci_misc', 'Miscellaneous', '❔'),
    ] },
  ],
  expense: [
    { id: 'exp_housing', name: 'Housing', icon: '🏠', subcategories: [
      _sc('sc_rent', 'Rent', '🏠'), _sc('sc_mortgage', 'Mortgage', '🏦'),
      _sc('sc_utilities', 'Utilities', '💡'), _sc('sc_homeinsurance', 'Home Insurance', '🛡️'),
      _sc('sc_maintenance', 'Maintenance', '🔧'),
      _sc('sc_dorm', 'Student Residence / Dorm Fees', '🏘️'), _sc('sc_deposit', 'Rental Deposit', '🔑'),
      _sc('sc_agencyfees', 'Agency & Contract Fees', '📄'), _sc('sc_electricity', 'Electricity', '⚡'),
      _sc('sc_gas', 'Gas & Heating', '🔥'), _sc('sc_water', 'Water', '💧'),
      _sc('sc_householdsupplies', 'Household & Cleaning Supplies', '🧽'), _sc('sc_laundry', 'Laundry', '🧺'),
      _sc('sc_localtax', 'Local / Housing Tax', '🏛️'), _sc('sc_moving', 'Moving Costs', '📦'),
      _sc('sc_furnishing', 'Furnishing & Bedding', '🛏️'), _sc('sc_utilityparking', 'Building Fees & Parking', '🅿️'),
    ] },
    { id: 'exp_food', name: 'Food & Groceries', icon: '🛒', subcategories: [
      _sc('sc_groceries', 'Groceries', '🛒'), _sc('sc_coffeesnacks', 'Coffee & Snacks', '☕'),
      _sc('sc_delivery', 'Delivery', '🛵'),
      _sc('sc_canteen', 'Campus Canteen / Cafeteria', '🍱'), _sc('sc_mealplan', 'Meal Plan', '🎟️'),
      _sc('sc_bakery', 'Bakery', '🥖'), _sc('sc_drinks', 'Drinks & Alcohol (Shop)', '🍷'),
      _sc('sc_mealkits', 'Meal Kits', '📦'), _sc('sc_lunchoutfood', 'Lunch on the Go', '🥪'),
      _sc('sc_specialtyfood', 'Specialty / Organic / Ethnic Food', '🥑'),
    ] },
    { id: 'exp_transport', name: 'Transport', icon: '🚗', subcategories: [
      _sc('sc_fuel', 'Fuel', '⛽'), _sc('sc_publictransport', 'Public Transport', '🚌'),
      _sc('sc_parking', 'Parking', '🅿️'), _sc('sc_carmaintenance', 'Car Maintenance', '🔧'),
      _sc('sc_ridehailing', 'Ride-hailing', '🚕'),
      _sc('sc_transitpass', 'Student Transit Pass', '🎫'), _sc('sc_train', 'Train', '🚆'),
      _sc('sc_longbus', 'Long-distance Bus', '🚍'), _sc('sc_bike', 'Bike Purchase & Repairs', '🚲'),
      _sc('sc_scooter', 'Bike / Scooter Sharing', '🛴'), _sc('sc_carinsurance', 'Car Insurance', '🛡️'),
      _sc('sc_roadtax', 'Road Tax & Registration', '📋'), _sc('sc_drivinglessons', 'Driving Lessons & Licence', '🚦'),
      _sc('sc_tolls', 'Tolls & Vignettes', '🛣️'), _sc('sc_carrental', 'Car Rental / Sharing', '🚙'),
    ] },
    { id: 'exp_restaurants', name: 'Restaurants', icon: '🍽️', subcategories: [
      _sc('sc_diningout', 'Dining Out', '🍽️'), _sc('sc_takeaway', 'Takeaway', '🥡'), _sc('sc_bars', 'Bars', '🍹'),
      _sc('sc_fastfood', 'Fast Food', '🍔'), _sc('sc_cafes', 'Cafés', '☕'), _sc('sc_brunch', 'Brunch & Bakery Cafés', '🥐'),
    ] },
    { id: 'exp_subscriptions', name: 'Subscriptions', icon: '📱', subcategories: [
      _sc('sc_streaming', 'Streaming', '📺'), _sc('sc_software', 'Software', '💻'),
      _sc('sc_memberships', 'Memberships', '🎫'), _sc('sc_news', 'News', '📰'),
      _sc('sc_music', 'Music', '🎧'), _sc('sc_cloud', 'Cloud Storage', '☁️'), _sc('sc_aitools', 'AI Tools', '🤖'),
      _sc('sc_gamingsub', 'Gaming Subscriptions', '🎮'), _sc('sc_studyapps', 'Study & Language Apps', '📖'),
      _sc('sc_vpn', 'VPN & Security', '🔒'), _sc('sc_shoppingmember', 'Shopping / Delivery Membership', '📦'),
      _sc('sc_audiobooks', 'Audiobooks & E-books', '🎙️'),
    ] },
    { id: 'exp_leisure', name: 'Entertainment', icon: '🎬', subcategories: [
      _sc('sc_movies', 'Movies', '🎬'), _sc('sc_concerts', 'Concerts', '🎵'),
      _sc('sc_games', 'Games', '🎮'), _sc('sc_hobbies', 'Hobbies', '🎨'),
      _sc('sc_nightlife', 'Nightlife & Clubs', '🪩'), _sc('sc_festivals', 'Festivals', '🎪'),
      _sc('sc_studentevents', 'Student Association Events & Parties', '🎉'), _sc('sc_sportsevents', 'Sports Events', '⚽'),
      _sc('sc_museums', 'Museums & Culture', '🏛️'), _sc('sc_clubsports', 'Sports Activities & Clubs', '🏐'),
      _sc('sc_boardgames', 'Board Games & Hobbies Gear', '🎲'), _sc('sc_leisurebooks', 'Books, Comics & Magazines', '📖'),
      _sc('sc_theatre', 'Theatre & Shows', '🎭'),
    ] },
    { id: 'exp_shopping', name: 'Shopping', icon: '🛍️', subcategories: [
      _sc('sc_clothing', 'Clothing', '👕'), _sc('sc_electronics', 'Electronics', '🔌'),
      _sc('sc_homegoods', 'Home Goods', '🛋️'),
      _sc('sc_shoes', 'Shoes', '👟'), _sc('sc_accessories', 'Accessories & Jewelry', '💍'),
      _sc('sc_sportswear', 'Sportswear & Gear', '🎽'), _sc('sc_phones', 'Phones & Accessories', '📱'),
      _sc('sc_computers', 'Computers & Tablets', '💻'), _sc('sc_techrepair', 'Repairs & Replacements', '🛠️'),
      _sc('sc_secondhand', 'Second-hand Purchases', '♻️'), _sc('sc_onlineshopping', 'Online Shopping', '📦'),
      _sc('sc_bags', 'Bags & Luggage', '🎒'), _sc('sc_headphones', 'Audio & Headphones', '🎧'),
    ] },
    { id: 'exp_health', name: 'Health', icon: '💊', subcategories: [
      _sc('sc_doctor', 'Doctor', '🩺'), _sc('sc_pharmacy', 'Pharmacy', '💊'),
      _sc('sc_healthinsurance', 'Insurance', '🛡️'), _sc('sc_fitness', 'Fitness', '🏋️'),
      _sc('sc_dentist', 'Dentist', '🦷'), _sc('sc_optician', 'Optician & Glasses', '👓'),
      _sc('sc_mentalhealth', 'Mental Health & Therapy', '🧠'), _sc('sc_vaccines', 'Vaccines', '💉'),
      _sc('sc_sexualhealth', 'Sexual Health & Contraception', '❤️‍🩹'), _sc('sc_hospital', 'Hospital & Emergency', '🏥'),
      _sc('sc_physio', 'Physiotherapy', '💆'), _sc('sc_supplements', 'Vitamins & Supplements', '💊'),
      _sc('sc_gym', 'Gym Membership', '🏋️'), _sc('sc_specialist', 'Specialist Consultations', '👩‍⚕️'),
    ] },
    { id: 'exp_bills', name: 'Bills', icon: '🧾', subcategories: [
      _sc('sc_phone', 'Phone', '📱'), _sc('sc_internet', 'Internet', '📶'),
      _sc('sc_mobiledata', 'Mobile Data & SIM', '📡'), _sc('sc_tvlicence', 'TV / Media Licence', '📺'),
      _sc('sc_postage', 'Postage & Shipping', '📮'), _sc('sc_billsother', 'Other Recurring Bills', '🧾'),
    ] },
    { id: 'exp_fees', name: 'Taxes & Fees', icon: '🏛️', subcategories: [
      _sc('sc_bankfees', 'Bank & Card Fees', '🏦'), _sc('sc_fxfees', 'Currency Exchange & Transfer Fees', '💱'),
      _sc('sc_atmfees', 'ATM Withdrawal Fees', '🏧'), _sc('sc_fines', 'Fines & Penalties', '⚠️'),
      _sc('sc_visa', 'Visa & Residence Permit', '🛂'), _sc('sc_adminfees', 'Administrative & Legal Fees', '📄'),
      _sc('sc_incometax', 'Income Tax', '🧾'), _sc('sc_latefees', 'Late Payment Fees', '⏰'),
      _sc('sc_notary', 'Documents, Translations & Notary', '📜'),
    ] },
    { id: 'exp_savings', name: 'Savings', icon: '💵', subcategories: [
      _sc('sc_emergencyfund', 'Emergency Fund', '🛟'), _sc('sc_investmentcontrib', 'Investment Contribution', '📈'),
      _sc('sc_travelfund', 'Travel Fund', '🧳'), _sc('sc_goalsavings', 'Goal Savings (Laptop, Deposit…)', '🎯'),
      _sc('sc_cryptobuy', 'Crypto Purchases', '🪙'), _sc('sc_pocketsavings', 'Transfer to Savings Account', '🏦'),
      _sc('sc_retirement', 'Retirement / Pension', '👴'),
    ] },
    { id: 'exp_travel', name: 'Travel', icon: '✈️', subcategories: [
      _sc('sc_flights', 'Flights', '✈️'), _sc('sc_hotels', 'Hotels', '🏨'), _sc('sc_activities', 'Activities', '🗺️'),
      _sc('sc_traintravel', 'Trains & Buses', '🚆'), _sc('sc_hostels', 'Hostels & Airbnb', '🛏️'),
      _sc('sc_travelinsurance', 'Travel Insurance', '🛡️'), _sc('sc_exchangecosts', 'Erasmus / Exchange Costs', '🎒'),
      _sc('sc_luggage', 'Luggage & Travel Gear', '🧳'), _sc('sc_roaming', 'Roaming & Travel SIM', '📶'),
      _sc('sc_triptransport', 'Local Transport on Trips', '🚇'), _sc('sc_tripfood', 'Food on Trips', '🍽️'),
      _sc('sc_gohome', 'Trips Home to Family', '🏡'), _sc('sc_travelvisa', 'Visas & Entry Fees', '🛂'),
    ] },
    { id: 'exp_education', name: 'Education', icon: '📚', subcategories: [
      _sc('sc_tuition', 'Tuition', '🎓'), _sc('sc_books', 'Books', '📚'), _sc('sc_courses', 'Courses', '🧑‍🏫'),
      _sc('sc_enrollment', 'Registration & Enrollment Fees', '📝'), _sc('sc_examfees', 'Exam & Resit Fees', '✏️'),
      _sc('sc_labmaterials', 'Lab & Course Materials', '🔬'), _sc('sc_stationery', 'Stationery & Supplies', '🖊️'),
      _sc('sc_printing', 'Printing & Copies', '🖨️'), _sc('sc_studysoftware', 'Software & Licences', '💻'),
      _sc('sc_studyequipment', 'Laptop & Study Equipment', '🖥️'), _sc('sc_languagecourses', 'Language Courses', '🌍'),
      _sc('sc_languagetests', 'Language Tests (IELTS, TOEFL…)', '✅'), _sc('sc_studentassoc', 'Student Association Membership', '🤝'),
      _sc('sc_fieldtrips', 'Field Trips & Excursions', '🚌'), _sc('sc_thesis', 'Thesis Printing & Binding', '📕'),
      _sc('sc_onlinecourses', 'Online Course Platforms', '🎓'), _sc('sc_studytutoring', 'Tutoring & Study Help', '🧑‍🏫'),
      _sc('sc_conferences', 'Conferences & Workshops', '🎤'), _sc('sc_graduation', 'Graduation Fees & Ceremony', '🎓'),
      _sc('sc_textbookrental', 'Textbook Rental', '📖'), _sc('sc_libraryfines', 'Library Fees & Fines', '🏛️'),
    ] },
    { id: 'exp_career', name: 'Work & Career', icon: '💼', subcategories: [
      _sc('sc_profclothes', 'Professional Clothing', '👔'), _sc('sc_networking', 'Networking Events', '🤝'),
      _sc('sc_certifications', 'Certifications & Training', '🏅'), _sc('sc_portfolio', 'CV, Portfolio & Website', '🌐'),
      _sc('sc_worktools', 'Work Tools & Equipment', '🧰'), _sc('sc_interviewtravel', 'Interview & Job-hunt Travel', '🚆'),
      _sc('sc_careerpremium', 'Career Platform Subscriptions', '🔗'),
    ] },
    { id: 'exp_insurance', name: 'Insurance', icon: '🛡️', subcategories: [
      _sc('sc_liability', 'Liability Insurance', '🛡️'), _sc('sc_deviceinsurance', 'Phone & Device Insurance', '📱'),
      _sc('sc_bikeinsurance', 'Bike Insurance', '🚲'), _sc('sc_legalprotection', 'Legal Protection', '⚖️'),
      _sc('sc_accidentlife', 'Accident / Life Insurance', '🩹'), _sc('sc_studentinsurance', 'Student Insurance Package', '🎓'),
    ] },
    { id: 'exp_debt', name: 'Debt & Loans', icon: '💳', subcategories: [
      _sc('sc_studentloanrepay', 'Student Loan Repayment', '🎓'), _sc('sc_creditcard', 'Credit Card Payment', '💳'),
      _sc('sc_personalloan', 'Personal Loan Repayment', '🏦'), _sc('sc_interestcharges', 'Interest & Finance Charges', '📉'),
      _sc('sc_overdraft', 'Overdraft Costs', '🔻'), _sc('sc_bnpl', 'Buy Now, Pay Later', '🛒'),
      _sc('sc_familyrepay', 'Repaying Family / Friends', '🤝'),
    ] },
    { id: 'exp_personalcare', name: 'Personal Care', icon: '💅', subcategories: [
      _sc('sc_haircare', 'Haircare', '💇'), _sc('sc_cosmetics', 'Cosmetics', '💄'), _sc('sc_spa', 'Spa', '💆'),
      _sc('sc_toiletries', 'Toiletries & Hygiene', '🧴'), _sc('sc_barber', 'Barber', '💈'),
      _sc('sc_nails', 'Nails & Beauty Treatments', '💅'), _sc('sc_skincare', 'Skincare', '🧼'),
      _sc('sc_drycleaning', 'Dry Cleaning & Tailoring', '🧵'),
    ] },
    { id: 'exp_social', name: 'Family & Social', icon: '🤝', subcategories: [
      _sc('sc_splitbills', 'Shared Costs with Friends / Flatmates', '🍕'), _sc('sc_lentfriends', 'Money Lent to Friends', '💸'),
      _sc('sc_familygiven', 'Support Given to Family', '👪'), _sc('sc_clubdues', 'Club & Society Dues', '🎽'),
      _sc('sc_pets', 'Pets', '🐾'), _sc('sc_partner', 'Partner / Dates', '💞'),
      _sc('sc_grouptrips', 'Group Events & Outings', '🎈'),
    ] },
    { id: 'exp_gifts', name: 'Gifts & Donations', icon: '🎁', subcategories: [
      _sc('sc_gifts', 'Gifts', '🎁'), _sc('sc_charity', 'Charity', '❤️'),
      _sc('sc_birthdaygifts', 'Birthday & Party Contributions', '🎂'), _sc('sc_holidaygifts', 'Holiday Gifts', '🎄'),
      _sc('sc_crowdfunding', 'Crowdfunding & Fundraisers', '🙌'), _sc('sc_tipping', 'Tips', '💁'),
    ] },
    { id: 'exp_other', name: 'Other', icon: '📦', subcategories: [
      _sc('sc_misc', 'Miscellaneous', '❔'), _sc('sc_unexpected', 'Unexpected / Emergency', '🚨'),
      _sc('sc_lostitems', 'Lost, Stolen or Damaged Items', '🔍'),
    ] },
  ],
};
const DEFAULT_PAYMENT_METHODS = [
  { id: 'pm_card', name: 'Card', icon: '💳' },
  { id: 'pm_transfer', name: 'Transfer', icon: '🏦' },
  { id: 'pm_cash', name: 'Cash', icon: '💵' },
  { id: 'pm_dd', name: 'Direct Debit', icon: '📝' },
];
function cloneJson(v) { return JSON.parse(JSON.stringify(v)); }
/* Security (6 Dec 2026): what comes from outside (the cloud, a backup file, a setup code, an inbox
   item) is read without the keys that could reach into JavaScript's own objects ("__proto__",
   "constructor", "prototype"): an edited file can't change how the app behaves. Pure. */
function safeJsonParse(text) {
  return JSON.parse(text, (k, v) => (k === '__proto__' || ((k === 'constructor' || k === 'prototype') && v && typeof v === 'object') ? undefined : v));
}
/* A Supabase address must be https (or this computer, for tests): the secret never travels in clear. */
function syncUrlOk(url) {
  return /^https:\/\/[a-z0-9.-]+(:\d+)?$/i.test(url || '') || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(url || '');
}
/* A long random secret for sync: 32 characters from the device's secure random generator. */
function makeSyncSecret() {
  const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789', out = [], buf = new Uint32Array(32);
  crypto.getRandomValues(buf);
  buf.forEach(n => out.push(abc[n % abc.length]));
  return out.join('');
}
/* Fills in whatever's missing from `value` using `def`'s shape, recursively — plain objects are
   merged key by key (existing values always win, missing keys get the default), arrays and
   anything else are only replaced when entirely absent (arrays hold real data, not schema, so
   they're never merged item-by-item). Used to make old saves forward-compatible with new fields
   automatically: see migrateCryptoModel(). */
function deepDefaults(value, def) {
  if (Array.isArray(def)) return Array.isArray(value) ? value : cloneJson(def);
  if (def && typeof def === 'object') {
    const out = (value && typeof value === 'object' && !Array.isArray(value)) ? value : {};
    Object.keys(def).forEach(k => { out[k] = deepDefaults(out[k], def[k]); });
    return out;
  }
  return value === undefined ? def : value;
}

/* ===================== Default data ===================== */
function defaultData() {
  return {
    settings: {
      theme: 'default',
      defaultCurrency: 'EUR',
      showCents: true,
      korVatExempt: false, // KOR: Dutch small-business VAT exemption (Income plan, allocation.js). Off until the user turns it on
      showPerformanceIndicators: true,
      compactMode: false,
      budgetLimitsBeta: false, // the old switch, kept: categoryBudgets replaced it
      categoryBudgets: true, // Budget → Budgets: a monthly limit per category (Settings → Display)
      budgetLayout: { sections: [], charts: [] }, // budget-live.js: your order of the Budget page
      layout: { order: {}, hidden: {}, collapsed: {}, prefs: {} }, // layout.js (19 Dec 2026): sections shown, folded and their order, the same on every device
      newNav: false, // the beta's switch, no longer read (nav.js)
      showPocketMoves: false, // Budget: list moves between the pockets of one account (never in the totals)
      cardsView: 'stack', // Your cards: 'stack' (like a wallet, the default since 4 Dec 2026) | 'grid' | 'swipe' (the carousel)
      cardNetworkLogos: {}, // network → a small PNG you imported (data: URL), shown at the bottom of every card of that network
      mainAccountId: null, // the account new incomes / expenses use by default (Accounts → an account → Main account)
      sageHidden: false, // unused since Sage was removed (24 Oct 2026); kept so old documents keep their shape
      payday: null, // day of the month the salary arrives (spend.js); null = guessed from the biggest recurring income
      spendBuffer: 0, // kept aside in "Safe to spend" (spend.js)
      classicNav: false, // Settings → Display → "Classic navigation": every page in the side bar (nav.js)
      applyTradesToHoldings: false, // no longer used: buys and sells aren't recorded (13 Nov 2026); kept for older data
      inboxChannels: {}, // Inbox (inbox.js): { claude: 'YYYY-MM-DD', applepay: 'YYYY-MM-DD' } when its connector / token is on
      balanceModel: '', // 'tx' once switched (balances.js): a balance = its starting point + its transactions
      monthCloseFrom: '2026-12', // the first month closed (monthclose.js, 10 Dec 2026): from then on every month is closed once over
      walletCards: [], // Settings → Apple Pay (applepay.js): [{ name: 'Wallet card name', ref: 'acc:ID' | 'pk:ACC:POCKET' }]
      privacyMode: false,
      eurUsdRate: 1.08, // used to blend USD crypto purchases into one EUR average price
      eurUsdRateAuto: true, // true = kept in sync from a live FX rate; false = manually overridden
      eurUsdRateUpdatedAt: null,
      // Used for ticker search + live stock/ETF prices in the Add/update position form.
      // Free tier at twelvedata.com — editable here in case you need to rotate it.
      twelveDataApiKey: '449bd06556804d5086f156ca66a74e12',
      notifications: {
        budgetLimitAlerts: true,
        negativeBalanceWarning: true,
        weeklySummary: false,
        goalAchieved: true,
        priceAlerts: true,
        warrantyReminders: true,
      },
    },
    categories: {
      income: cloneJson(BUDGET_CATEGORIES_TEMPLATE.income),
      expense: cloneJson(BUDGET_CATEGORIES_TEMPLATE.expense),
      asset: [
        { id: 'at_stocks', name: 'Stocks' },
        { id: 'at_etfs', name: 'ETFs' },
        { id: 'at_crypto', name: 'Crypto' },
        { id: 'at_pe', name: 'Private Equity' },
        { id: 'at_gold', name: 'Gold' },
        { id: 'at_re', name: 'Real Estate' },
        { id: 'at_other', name: 'Other' },
      ],
    },
    paymentMethods: cloneJson(DEFAULT_PAYMENT_METHODS),
    // Genuinely empty — no sample accounts/positions/holdings. A fresh start means a fresh start;
    // add your own via the app's own "+ Add" flows on each page.
    accounts: [],
    budgetTransactions: [],
    // cashBalance is uninvested cash sitting at that broker — it counts toward the broker's
    // total value and net worth, but (unlike positions) has no cost basis, so it's excluded
    // from P&L. cashInterestRate is informational (APY, shown next to the balance) — the app
    // doesn't simulate accrual over time, it just displays what you tell it.
    // Crypto exchanges (Binance, Coinbase, Bitstack, ...) are NOT registered here — they're
    // tracked as free-text names on crypto lots/snapshots instead (see cryptoBrokerNames()),
    // with their logo resolved via COMMON_EXCHANGE_LOGOS. Registering them as brokers too would
    // create zero-activity "ghost" entries cluttering the Stocks & ETFs Brokers list.
    brokers: [],
    // Each non-crypto asset is tracked once (ticker+type), with one or more broker "entries"
    // (broker, quantity, price paid, currency — no date, same snapshot idea as crypto). Quantity
    // and average price are always derived from those entries (see assetStats()), never stored
    // directly, so they recalculate live whenever an entry is added/edited/removed.
    assets: [],
    assetEntries: [],
    investmentTransactions: [],
    // The old Goals → Future page (removed at the user's request, 2 Nov 2026); kept so old data stays.
    future: { monthly: null, investShare: null, investReturn: null, cashReturn: null, inflation: 2, real: true, years: 20,
      // Phase 6 (2 Nov 2026): your birth date (typed by you, for your age on the axis), amounts and
      // returns per kind of asset, debts, yearly raise of the saving, scenario spread, phases, events.
      birthDate: '', returns: {}, start: {}, debts: null, growth: 0, spread: 2, phases: [], events: [] },
    // The Freelance page (invoices, VAT per quarter) was removed at the user's request (13 Nov 2026): kept for older data.
    invoices: [],
    watchlist: [],
    ious: [], // money lent / borrowed / split (the IOUs page was removed, 2 Nov 2026; kept so old data stays)
    contracts: [], // subscriptions with a notice period (the Contracts page was removed, 2 Nov 2026; kept)
    yearlyBills: [], // the removed Yearly bills page (13 Nov 2026): kept for older data and backups
    cards: [], // the bank cards on the Accounts page: a picture and a link, no card data (cards.js)
    photoThumbs: {}, // photo id → a very small copy of a goal's cover, for your other devices (photos.js)
    images: {},      // photo id → { path, w, h, type, createdAt } in the private image storage (images.js); never the picture or a link
    inboxRejected: [], // what you rejected in Money → Inbox, kept 30 days to put back (inbox.js)
    inboxImports: [], // what one Add in Inbox put into Budget ({ id, at, txIds, count, source }), 90 days, to undo later (inbox.js)
    trips: [], // trips with dates and a budget (the Trips page was removed, 2 Nov 2026; kept)
    monthClose: {}, // 'YYYY-MM' → { at, note, locked, closedAt, places, snoozeUntil }: the month close (monthclose.js)
    vat: { rate: 21, pocket: '', freelanceIncludesVat: true, paid: {} },
    // Each crypto asset is tracked in one of two modes:
    //  - 'snapshot': a per-broker holding snapshot — broker, quantity, avg price, currency, no
    //    date — for coins you don't want to log purchase-by-purchase but did buy across several
    //    exchanges (see asset.snapshots below).
    //  - 'lots': detailed purchase history (see cryptoLots below); quantity & average prices are
    //    always derived from those lots (see cryptoAssetStats()).
    // Prices are fetched live in USD and EUR (coingeckoId below); manualPrice/manualPriceCurrency
    // is a real user-entered override used only when a live price isn't available.
    cryptoAssets: [],
    cryptoLots: [],
    // Leveraged/derivative trades (futures, CFDs, options, forex, ...) — tracked separately from
    // the Investments page since these are margin/collateral positions, not outright ownership.
    trades: [],
    // Uninvested cash sitting at a crypto exchange (e.g. idle EUR/USDT on Binance) — the crypto
    // equivalent of a broker's cashBalance, kept separate since exchanges are free-text names,
    // not data.brokers records.
    cryptoExchangeCash: [],
    // Bank loans invested in the markets — see loan.js (Investments → Loan).
    loans: [],
    // Monthly budget per expense category: { categoryId: euros } — see Budget → Budgets.
    budgetLimits: {},
    // Debts you add by hand (credit card, another loan…) — Wealth → Liabilities. The bank loans
    // above are listed there too, from their own terms. [{ id, name, institution, kind, amount,
    // currency, rate, note }]
    liabilities: [],
    // Wealth → Compare: the allocation you aim for, in % per asset type: { 'ETFs': 65, ... }.
    targetAllocation: {},
    // Goals page — [{ id, name, icon, target, targetDate, links: ['acc:<id>', 'a:<assetId>', …],
    // monthly (optional typed monthly saving), createdAt }]. Progress is the real current value
    // of the linked money; see goals.js.
    goals: [],
    // Goals → Emergency savings: a cushion in months of your real spending.
    emergencyFund: { enabled: false, months: 6, links: null, excludeCats: [] },
    // Recurring buys (the removed Plans tab, 13 Nov 2026): kept for older data and backups.
    investPlans: [],
    // Positions updates from broker screenshots (snapshots.js): [{ id, accountKey, account, date, at, source,
    // positions: [{ key, ticker, name, qty, avg, ccy }], changes: [{ key, kind, before, after, … }], made: [keys] }].
    positionSnapshots: [],
    belongings: [], // things you own that lose value (things.js)
    // Logos chosen for crypto exchanges (Investments → an exchange → Edit): { 'name in lower case': url }.
    exchangeLogos: {},
    // Budget → Forecast: what-if scenarios [{ id, name, amount, direction 'in'|'out', date, repeat 'once'|'monthly', active, accountId }].
    forecastScenarios: [],
    // Budget → Categories → Rules: your own "if … then …" for new and imported transactions (rules.js).
    txRules: [],
    // Budget → Income plan (allocation.js): how a salary / freelance payment is split when it comes in.
    incomePlan: {
      on: true, since: null, version: 2, triggerCats: ['inc_salary', 'inc_freelance'],
      // VAT: per income source, is the amount typed incl. or excl. VAT ({ catId: 'incl'|'excl' },
      // 'incl' when missing: what lands in the bank holds its VAT). VAT is 21 % to the cent
      // (VAT_RATE in allocation.js, 16 Nov 2026); vatRoundUp is an old field, no longer used.
      vatModes: {}, vatRoundUp: true,
      // Your own split presets: [{ id, name, parts: [{ label, pct, to, color }] }].
      presets: [],
      // Parts taken out because their pocket is finished (goal reached / closed), put back if it
      // reopens: [{ step, ref, idx, at, seen }] (allocation.js planFollowPockets, 1 Dec 2026).
      paused: [],
      // VAT first (freelance), then savings, then pockets, then money for the month. Empty "to" =
      // guessed from the name (VAT pocket, Trade Republic, a pocket, Revolut) until you choose.
      steps: [
        { id: 'ip_vat', label: 'VAT', pct: 21, setAside: true, onlyCat: 'inc_freelance', to: '' },
        { id: 'ip_invest', label: 'Savings (invest)', pct: 25, setAside: false, onlyCat: '', to: '' },
        { id: 'ip_pockets', label: 'Pockets', pct: 25, setAside: false, onlyCat: '', to: '' },
        { id: 'ip_daily', label: 'Monthly expenses', pct: 25, setAside: false, onlyCat: '', to: '' },
      ],
    },
    // Real daily snapshots of net worth & portfolio value, recorded automatically by save()
    // (today's entry is updated in place every time something changes; past days are frozen).
    // Starts empty — no fabricated history — and grows for real as you use the app.
    history: [],
    updatedAt: new Date().toISOString(),
  };
}

/* ===================== State ===================== */
let data = null;
/* Tracks the state of Supabase sync itself, separate from `data` — never persisted, since it
   describes this tab's current connection status, not app content. `conflict` is set (to
   {serverData, serverUpdatedAt, reason}) when both this device and the cloud changed and the two
   versions really differ; see syncDiverged(). */
let syncState = {
  conflict: null,
  legacy: null,            // true: the Supabase project still has the older setup SQL; false: confirmed current; null: not known yet
  lastSuccessAt: null,     // ISO string — last time a fetch or push actually reached Supabase and succeeded
  lastError: null,         // {message, status, kind} from the most recent failed attempt, or null
  consecutiveFailures: 0,  // resets to 0 on any success; drives the "several failures" warning state
};
/* A conflict-reporting call to Supabase (HTTP-wise) still succeeded — the connection and the RPC
   itself worked, it just refused to write. That's tracked separately via syncState.conflict, so
   it's deliberately NOT routed through here: recordSyncSuccess() specifically means "the app is
   able to talk to Supabase right now," which is what the visible sync indicator is about. */
/* These are the only two places syncState's success/failure fields ever change, so the visible
   sync indicator's before/after check lives right here rather than in each of their many callers
   (save(), connectSupabaseSync, the poll, ...) — a caller-by-caller approach is exactly how this
   bug happened the first time: save() re-rendered on its own conflict field changing, but had no
   idea recordSyncSuccess() might also be resolving a stale warning, so the indicator could get
   stuck on-screen showing "Sync issue" indefinitely after the underlying problem had already
   resolved, with nothing left to ever repaint it. syncStatusState() is defined further down this
   file but callable here regardless — function declarations are hoisted. */
function recordSyncSuccess() {
  const before = syncStatusState();
  syncState.lastSuccessAt = new Date().toISOString();
  syncState.lastError = null;
  syncState.consecutiveFailures = 0;
  if (syncStatusState() !== before) render();
}
function recordSyncFailure(err) {
  const before = syncStatusState();
  syncState.lastError = { message: (err && err.message) || 'Unknown error', status: err && err.status, kind: err && err.kind };
  syncState.consecutiveFailures = (syncState.consecutiveFailures || 0) + 1;
  if (syncStatusState() !== before) render();
}
let ui = {
  page: 'dashboard',
  budgetTab: 'transactions',
  budgetMonth: appToday(),
  dashboardPortfolioPeriod: '1M',
  modal: null,        // {type, payload}
  openAccountId: null, // expanded account card
  openBrokerId: null, // expanded broker sub-portfolio
  settingsOpenSections: {}, // every accordion starts collapsed
  investmentsTab: 'stocks', // 'stocks' | 'other' | 'crypto'
  categoryEditOpen: null, // key of category/subcategory/payment-method currently being renamed
  emojiPickerOpen: null, // key of category/subcategory/payment-method with its icon picker open
  addingSubcatFor: null, // category id currently showing the "+ Sub-category" input
  txSuggestions: [], // name-match suggestions live-patched while typing in the tx form
  supabaseSetupSqlOpen: false, // Settings → Supabase Sync: whether the setup SQL is expanded
};

function uid(prefix) { return prefix + '_' + Math.random().toString(36).slice(2, 9); }
/* ---- The app's clock: this device's own date and time ----
   Transaction dates are calendar days ('YYYY-MM-DD'). "Today" is the device's local day — not
   the UTC day, which in the Netherlands is still yesterday until 1–2 a.m. — and stored dates are
   read as local days too, so an entry never slips into the previous day or month. */
function pad2(n) { return String(n).padStart(2, '0'); } // a declaration, so it's usable from `ui` above
function dateToYmd(d) { return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`; }
function todayYmd() { return dateToYmd(new Date()); }
function appToday() { return ymdToDate(todayYmd()); }
function ymdToDate(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s || ''));
  return m ? new Date(+m[1], +m[2] - 1, +m[3]) : new Date(s);
}
// No transaction history exists before this month — the Budget timeline can't be browsed
// earlier than this, but has no upper bound (future months are always reachable by paging
// forward, so the timeline naturally extends as time passes).
const BUDGET_DEFAULT_MIN_MONTH = new Date(2026, 6, 1);
/* Earliest month the Budget timeline can show: the default above, or earlier if you've logged or
   imported transactions from before it — so imported history is never saved but unreachable. */
function budgetMinMonth() {
  let min = BUDGET_DEFAULT_MIN_MONTH;
  ((data && data.budgetTransactions) || []).forEach(t => {
    const d = ymdToDate(t.date);
    if (isNaN(d)) return;
    const m = new Date(d.getFullYear(), d.getMonth(), 1);
    if (m < min) min = m;
  });
  return min;
}

/* ===================== Persistence ===================== */
/* Supabase sync: your own Supabase project stores this app's entire data as one JSON row,
   read/written through two narrow Postgres functions (see SUPABASE_SETUP_SQL below) rather than
   the raw table directly — the table itself has no public access at all, only get_trackr_data/
   set_trackr_data do, and only for the row matching your secret code's hash. This is entirely
   separate from where the app's *code* lives (GitHub Pages, no personal data there); only this
   device's own url/anon key/secret, kept in its own localStorage key (never synced anywhere),
   decides which project + row it talks to. Works from anywhere with internet, no local server. */
const SUPABASE_SYNC_KEY = 'trackr-supabase-sync';
function loadSupabaseSyncConfig() {
  try { return JSON.parse(localStorage.getItem(SUPABASE_SYNC_KEY)); } catch (e) { return null; }
}
function saveSupabaseSyncConfig(cfg) { localStorage.setItem(SUPABASE_SYNC_KEY, JSON.stringify(cfg)); }
function clearSupabaseSyncConfig() { localStorage.removeItem(SUPABASE_SYNC_KEY); }
async function supabaseRpc(fn, body) {
  const cfg = loadSupabaseSyncConfig();
  if (!cfg) return null;
  // A request that never answers (common on a phone switching between Wi-Fi and mobile data) would
  // otherwise hold up every later sync behind it — give up after 20s and let the next one retry.
  const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = ctrl ? setTimeout(() => ctrl.abort(), 20000) : null;
  let res, text;
  try {
    res = await fetch(`${cfg.url}/rest/v1/rpc/${fn}`, {
      method: 'POST',
      headers: { 'apikey': cfg.anonKey, 'Authorization': `Bearer ${cfg.anonKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: ctrl ? ctrl.signal : undefined,
    });
    text = await res.text();
  } catch (networkErr) {
    const err = new Error('Network error reaching Supabase.');
    err.kind = 'network';
    throw err;
  } finally {
    if (timer) clearTimeout(timer);
  }
  if (!res.ok) {
    let detail = text;
    try { detail = JSON.parse(text).message || detail; } catch (e) {}
    const err = new Error(detail || res.statusText || ('HTTP ' + res.status));
    err.status = res.status;
    throw err;
  }
  // Functions with no return value (set_trackr_data returns SQL void) come back with an empty
  // body (PostgREST sends 204 No Content) — res.ok is true, but there's nothing to JSON.parse,
  // and calling res.json() on an empty body throws. Only get_trackr_data returns real content
  // (the stored jsonb, or the JSON literal `null` when nothing's stored yet for this secret) —
  // an empty database is a valid, non-error outcome, not a parse failure.
  if (!text) return null;
  return safeJsonParse(text);
}
/* ---------- Sync engine ----------
   One function, syncNow(), does all syncing, and everything else just asks it to run: a save, the
   8-second timer, coming back to the tab/app, the connection returning, the "Sync now" button.
   It decides what to do from two facts kept in this device's sync config:

     cfg.pending            — this device has edits Supabase doesn't have yet
     cfg.lastSeenUpdatedAt  — the server's own timestamp of the version this device last had
                              (set by Postgres, so device clocks never matter)

     cloud unchanged + nothing pending → nothing to do
     cloud changed   + nothing pending → take the cloud's version (the other device's edit)
     cloud unchanged + pending         → send this device's version
     cloud changed   + pending         → both devices edited: ask which to keep (only if the two
                                         versions really differ)

   The baseline is only ever moved when this device actually takes or sends a version — never by
   merely looking — so an edit from the other device can't be skipped and then overwritten. */

/* Older Supabase setups (before the stale-write guard) return the bare data from get_trackr_data
   and only have a 2-argument set_trackr_data. Both shapes are handled so sync keeps working
   whichever version of the setup SQL the project has; in legacy mode the version token is the
   data's own updatedAt instead of the server's timestamp. */
function supabaseRowIsCurrentShape(result) {
  return !!(result && typeof result === 'object' && !Array.isArray(result) && 'updated_at' in result && 'data' in result);
}
/* Returns {data, updated_at} or null if nothing's stored yet for this secret. Read-only: never
   touches cfg.lastSeenUpdatedAt. */
async function supabaseFetchRow() {
  const cfg = loadSupabaseSyncConfig();
  if (!cfg) return null;
  let result;
  try {
    result = await supabaseRpc('get_trackr_data', { secret: cfg.secret });
  } catch (e) {
    recordSyncFailure(e);
    throw e;
  }
  recordSyncSuccess(); // reaching here means the read itself succeeded, regardless of row content
  if (result == null) return null;
  if (supabaseRowIsCurrentShape(result)) { syncState.legacy = false; return result; }
  syncState.legacy = true;
  return { data: result, updated_at: result.updatedAt || null };
}
/* Writes jsonData. expectedUpdatedAt = the version this device believes the cloud has; the write
   is refused (returns {conflict:true, server_data, server_updated_at}) if the cloud has moved on.
   Pass null to overwrite unconditionally. Returns {ok:true, updated_at} on success. */
async function supabasePushRow(jsonData, expectedUpdatedAt) {
  const cfg = loadSupabaseSyncConfig();
  if (!cfg) return { ok: true, updated_at: null };
  try {
    let result;
    if (syncState.legacy !== true) {
      try {
        result = await supabaseRpc('set_trackr_data', { secret: cfg.secret, new_data: jsonData, expected_updated_at: expectedUpdatedAt });
      } catch (e) {
        // Once get_trackr_data has answered in the current shape, the project is known to have
        // the guarded 3-argument function: a 404 is then just an error to retry, never a reason
        // to drop to the unguarded older call.
        if (e.status !== 404 || syncState.legacy === false) throw e;
        syncState.legacy = true; // no 3-argument function — fall through to the older setup
      }
    }
    if (syncState.legacy) {
      if (expectedUpdatedAt != null) {
        const current = await supabaseRpc('get_trackr_data', { secret: cfg.secret });
        const currentToken = current ? (current.updatedAt || null) : null;
        if (current && currentToken !== expectedUpdatedAt) {
          return { ok: false, conflict: true, server_data: current, server_updated_at: currentToken };
        }
      }
      await supabaseRpc('set_trackr_data', { secret: cfg.secret, new_data: jsonData });
      result = { ok: true, updated_at: jsonData.updatedAt || null };
    }
    if (!(result && result.conflict)) recordSyncSuccess();
    return result || { ok: true, updated_at: null };
  } catch (e) {
    recordSyncFailure(e);
    throw e;
  }
}
/* Two versions count as "the same" if they only differ in things every device refreshes on its
   own (live prices, the EUR/USD rate, the daily history point, the save timestamp) — so a price
   refresh on one device is never mistaken for an edit that conflicts with the other. Keys are
   sorted because Postgres jsonb doesn't preserve key order. */
const SYNC_VOLATILE_KEYS = { updatedAt: 1, history: 1, currentPrice: 1, currentPriceUSD: 1, currentPriceEUR: 1, priceUpdatedAt: 1, eurUsdRate: 1, eurUsdRateUpdatedAt: 1, fxRates: 1, fxRatesUpdatedAt: 1 };
function syncFingerprint(d) {
  const norm = v => {
    if (Array.isArray(v)) return v.map(norm);
    if (v && typeof v === 'object') {
      const o = {};
      Object.keys(v).sort().forEach(k => { if (!SYNC_VOLATILE_KEYS[k] && v[k] != null) o[k] = norm(v[k]); });
      return o;
    }
    return v;
  };
  return JSON.stringify(norm(d));
}
/* A copy of d brought up to this version's data shape, without disturbing the live `data` —
   so a version saved by an older build of the app compares fairly against the local one. */
function syncMigratedCopy(d) {
  const keep = data;
  try {
    data = JSON.parse(JSON.stringify(d));
    migrateCryptoModel();
    return data;
  } catch (e) {
    return d;
  } finally {
    data = keep;
  }
}
function syncSameContent(a, b) {
  try { return syncFingerprint(a) === syncFingerprint(syncMigratedCopy(b)); } catch (e) { return false; }
}
function syncUpdateConfig(patch) {
  const cfg = loadSupabaseSyncConfig();
  if (!cfg) return null;
  Object.assign(cfg, patch);
  saveSupabaseSyncConfig(cfg);
  return cfg;
}
/* Swapping the whole dataset re-renders the page, which would wipe a half-filled form — so wait
   until nothing is being edited; the next sync (a few seconds later) picks it up. */
function syncUserIsEditing() {
  if (ui.modal) return true;
  const el = document.activeElement;
  if (!el || !/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) return false;
  // A ticked checkbox or a pressed button keeps the focus without anything being typed — that
  // used to hold back the other device's changes for as long as you stayed on the page.
  return !(el.tagName === 'INPUT' && /^(checkbox|radio|button|submit|range|file|color)$/i.test(el.type || ''));
}
/* Waiting for you to finish typing, but never forever: after 90 s the other device's changes
   come in anyway. */
function syncShouldWaitForUser() {
  if (!syncUserIsEditing()) { syncState.waitingSince = null; return false; }
  if (!syncState.waitingSince) syncState.waitingSince = Date.now();
  return Date.now() - syncState.waitingSince < 90 * 1000;
}
function syncAdoptRemote(row) {
  try { localStorage.setItem(STORAGE_KEY + '-backup', JSON.stringify(data)); } catch (e) {}
  data = row.data;
  try { migrateCryptoModel(); } catch (e) { console.error('Migration failed', e); }
  if (typeof balancesAfterLoad === 'function') balancesAfterLoad(); // balances worked out from its transactions
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); } catch (e) {}
  syncUpdateConfig({ lastSeenUpdatedAt: row.updated_at, pending: false, lastReceivedAt: new Date().toISOString() });
  applyTheme();
  render();
}
let syncEditSeq = 0;      // bumped by every user save, so an edit made *during* a push isn't marked as sent
let syncRunning = null;   // the in-flight syncNow() promise, if any
let syncRunAgain = false; // something asked for a sync while one was running
async function syncPush(expectedUpdatedAt) {
  const seq = syncEditSeq;
  const result = await supabasePushRow(data, expectedUpdatedAt);
  if (result && result.conflict) {
    syncDiverged({ data: result.server_data, updated_at: result.server_updated_at });
    return;
  }
  syncUpdateConfig({ lastSeenUpdatedAt: result.updated_at, pending: syncEditSeq !== seq, lastSentAt: new Date().toISOString() });
  if (syncEditSeq !== seq) syncRunAgain = true;
}
/* The cloud changed while this device also has (or may have) its own unsent edits. */
function syncDiverged(row) {
  const cfg = loadSupabaseSyncConfig();
  if (!cfg) return;
  if (syncSameContent(data, row.data)) {
    // Same content after all — just catch the baseline up; a pending edit is then sent on top.
    syncUpdateConfig({ lastSeenUpdatedAt: row.updated_at, pending: cfg.pending === true });
    if (cfg.pending === true) syncRunAgain = true;
    return;
  }
  syncState.conflict = { serverData: row.data, serverUpdatedAt: row.updated_at, reason: cfg.lastSeenUpdatedAt ? 'rejected' : 'unverified' };
  render();
}
/* The light check (5 Dec 2026): with nothing to send, ask the cloud only *when* it last changed
   (get_trackr_updated_at, a few bytes) instead of downloading the whole document every 8 s. Same
   as before → nothing to do. Returns true when the full fetch can be skipped. A cloud without
   that function yet (its SQL not run), or any odd answer, falls back to the full fetch for the
   rest of the session; a network error is thrown like any sync error. */
async function syncCloudUnchanged(cfg) {
  if (syncState.noLightCheck || cfg.pending !== false || !cfg.lastSeenUpdatedAt || syncState.legacy) return false;
  let at;
  try { at = await supabaseRpc('get_trackr_updated_at', { secret: cfg.secret }); } catch (e) {
    if (e && (e.status === 404 || e.status === 400)) { syncState.noLightCheck = true; return false; }
    recordSyncFailure(e);
    throw e;
  }
  if (typeof at !== 'string') { syncState.noLightCheck = true; return false; }
  recordSyncSuccess();
  return at === cfg.lastSeenUpdatedAt || new Date(at).getTime() === new Date(cfg.lastSeenUpdatedAt).getTime();
}
async function syncOnce() {
  let cfg = loadSupabaseSyncConfig();
  if (!cfg || syncState.conflict) return;
  if (await syncCloudUnchanged(cfg)) return;
  const row = await supabaseFetchRow();
  cfg = loadSupabaseSyncConfig();
  if (!cfg || syncState.conflict) return; // disconnected / resolved elsewhere while fetching
  const base = cfg.lastSeenUpdatedAt || null;
  if (!row) { await syncPush(null); return; } // nothing in the cloud yet: this device seeds it
  const remoteChanged = row.updated_at !== base;
  if (cfg.pending === false) {
    if (remoteChanged && !syncShouldWaitForUser()) { syncState.waitingSince = null; syncAdoptRemote(row); }
    return;
  }
  if (cfg.pending === undefined) {
    // A device connected before this engine existed. The old baseline can't be trusted (it moved
    // on every check, even when the other device's edit wasn't taken), so go by content: identical
    // → carry on quietly; different → ask once, rather than guess which device is right.
    if (syncSameContent(data, row.data)) { syncUpdateConfig({ lastSeenUpdatedAt: row.updated_at, pending: false }); return; }
    syncState.conflict = { serverData: row.data, serverUpdatedAt: row.updated_at, reason: 'unverified' };
    render();
    return;
  }
  if (remoteChanged) { syncDiverged(row); return; }
  if (syncLooksPartial(data, row.data)) {
    syncState.conflict = { serverData: row.data, serverUpdatedAt: row.updated_at, reason: 'shrink' };
    render();
    return;
  }
  await syncPush(base);
}
/* Never send a copy that looks cut short: when this device would remove more than half of the
   cloud's transactions (with at least 20 there), or every account, sync stops and asks first,
   with the same choice as when two devices disagree. */
function syncLooksPartial(local, remote) {
  const count = d => ({ tx: ((d && d.budgetTransactions) || []).length, acc: ((d && d.accounts) || []).length });
  const here = count(local), there = count(remote);
  return (there.tx >= 20 && here.tx < there.tx / 2) || (there.acc > 0 && here.acc === 0);
}
/* Safe to call from anywhere, as often as you like: only one sync runs at a time, and a call
   made while one is running just queues exactly one more. Never throws unless opts.throwErrors
   (used by Connect, which needs to show what went wrong). */
function syncNow(opts) {
  if (!loadSupabaseSyncConfig()) return Promise.resolve();
  if (syncRunning) { syncRunAgain = true; return syncRunning; }
  const beforeState = syncStatusState(), beforePending = syncIsPending();
  syncRunning = (async () => {
    try {
      let rounds = 0;
      do {
        syncRunAgain = false;
        await syncOnce();
      } while (syncRunAgain && ++rounds < 5);
    } catch (e) {
      console.error('Supabase sync failed — changes stay on this device and are retried automatically', e);
      if (opts && opts.throwErrors) throw e;
    } finally {
      syncRunning = null;
      if ((syncStatusState() !== beforeState || syncIsPending() !== beforePending) && !syncUserIsEditing()) renderWhenIdle(); // a background redraw (19 Dec 2026)
    }
  })();
  return syncRunning;
}
function syncIsPending() {
  const cfg = loadSupabaseSyncConfig();
  return !!(cfg && cfg.pending === true);
}
let syncPollTimer = null;
let syncWakeListenersAdded = false;
/* Checks every 8s while the app is on screen, and immediately whenever you come back to it
   (phones freeze timers in the background, so without this an iPhone reopened after an hour
   would show old numbers until the next tick — or push over them) or the connection returns. */
function startSyncPolling() {
  if (!syncPollTimer) {
    // Offline: no tries (the "online" event wakes it). After failures in a row, wait longer
    // between tries (16 s, 32 s… up to 2 minutes) instead of hammering a cloud that's down.
    syncPollTimer = setInterval(() => {
      if (document.hidden || (typeof navigator !== 'undefined' && navigator.onLine === false)) return;
      const fails = syncState.consecutiveFailures || 0;
      if (fails && syncState.lastTryAt && Date.now() - syncState.lastTryAt < Math.min(120000, 8000 * 2 ** Math.min(fails, 4))) return;
      syncState.lastTryAt = Date.now();
      syncNow();
    }, 8000);
  }
  if (syncWakeListenersAdded) return;
  syncWakeListenersAdded = true;
  const wake = () => { if (!document.hidden) syncNow(); };
  document.addEventListener('visibilitychange', wake);
  window.addEventListener('focus', wake);
  window.addEventListener('pageshow', wake);
  window.addEventListener('online', wake);
}
/* Shows this device's own copy straight away (so the app opens instantly, even offline), then
   syncs: takes the cloud's version if the other device changed it, or sends this device's edits
   if it has any that haven't gone up yet. */
async function load() {
  let localData = null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) localData = JSON.parse(raw);
  } catch (e) {}

  data = localData || defaultData();
  try {
    migrateCryptoModel();
  } catch (e) { console.error('Migration failed', e); }
  // No local copy at all (first open, or browser storage was cleared): there is nothing here
  // worth sending, so whatever the cloud has wins.
  if (!localData) syncUpdateConfig({ pending: false, lastSeenUpdatedAt: null });
  // A new start has nothing to back up: balances follow transactions from day one (balances.js).
  if (!localData) data.settings.balanceModel = 'tx';

  applyTheme();
  render();
  if (loadSupabaseSyncConfig()) {
    await syncNow();
    startSyncPolling();
  }
  // After the first sync, so a device opened after days away first takes what the other device
  // already added instead of adding the same months again.
  startAppDayWatch();
  if (eurUsdRateIsStale()) fetchEurUsdRate(true);
  fillFxDays();
  fetchCryptoPrices();
  fetchAssetPrices();
  startPriceRefresh();
}

/* Upgrades pre-existing saves (Crypto tracked as aggregated `positions`) to the
   lot-based model, without losing any previously-recorded quantity/value. */
const COMMON_COINGECKO_IDS = {
  BTC: 'bitcoin', ETH: 'ethereum', SOL: 'solana', ADA: 'cardano', XRP: 'ripple', DOGE: 'dogecoin',
  DOT: 'polkadot', LTC: 'litecoin', LINK: 'chainlink', AVAX: 'avalanche-2', TRX: 'tron',
  MATIC: 'matic-network', SHIB: 'shiba-inu', UNI: 'uniswap', ATOM: 'cosmos', BNB: 'binancecoin', TAO: 'bittensor',
};

function migrateCryptoModel() {
  // Must run before anything below — several migrations/reads further down (e.g.
  // cleanupGhostCryptoBrokers() reading data.cryptoExchangeCash via cryptoBrokerNames()) assume
  // every field from defaultData() already exists. Backfilling every field's *shape* here in one
  // place — rather than a separate `if (!data.newField) data.newField = ...` line per feature —
  // is what makes old saves (e.g. restored from an old sync snapshot, or predating a feature
  // entirely) forward-compatible automatically: adding a field to defaultData() is now enough on
  // its own, there's nothing extra to remember. Two real crashes came from exactly this class of
  // gap (a field a save predates, read before anything had backfilled it), so this replaces
  // fixing it field-by-field with fixing the category of bug once.
  data = deepDefaults(data, defaultData());
  // Replace fabricated demo history/watchlist from earlier versions with real tracking. Only the
  // old watchlist's entries go (they have no `kind`); the Watchlist page's own (watchlist.js) stay.
  delete data.netWorthHistory;
  if (Array.isArray(data.watchlist)) data.watchlist = data.watchlist.filter(w => w && (w.kind === 'isin' || w.kind === 'crypto'));
  if (!data.cryptoLots) {
    data.cryptoAssets = [];
    data.cryptoLots = [];
    const legacyCrypto = (data.positions || []).filter(p => p.assetType === 'Crypto');
    legacyCrypto.forEach(p => {
      if (!data.cryptoAssets.find(c => c.symbol === p.ticker)) {
        data.cryptoAssets.push({ symbol: p.ticker, name: p.name || p.ticker, manualPrice: p.manualPrice || null, manualPriceCurrency: 'EUR', legacyPriceEUR: p.currentPrice || p.avgPrice });
      }
      const broker = brokerById(p.brokerId);
      data.cryptoLots.push({
        id: uid('lot'), symbol: p.ticker, broker: broker ? broker.name : '', date: todayYmd(),
        currency: p.currency || 'EUR', amountPaid: p.quantity * p.avgPrice, quantity: p.quantity,
      });
    });
    data.positions = (data.positions || []).filter(p => p.assetType !== 'Crypto');
  }

  // Add cash tracking to any broker created before this existed.
  data.brokers.forEach(b => {
    if (b.cashBalance == null) b.cashBalance = 0;
    if (b.cashCurrency == null) b.cashCurrency = 'EUR';
    if (b.cashInterestBearing == null) b.cashInterestBearing = false;
    if (b.cashInterestRate === undefined) b.cashInterestRate = null;
  });
  // Per-asset logo, added after positions/crypto assets already existed for some users.
  // (data.positions itself may already be gone — migrateAssetsModel() deletes it once
  // converted below — so this only needs to guard, not backfill; asset logos are backfilled
  // in migrateAssetsModel() instead.)
  (data.positions || []).forEach(p => { if (p.logo == null) p.logo = ''; });
  data.cryptoAssets.forEach(c => { if (c.logo == null) c.logo = ''; });

  // Upgrade each asset to the live-price model (coingeckoId, USD+EUR live prices, mode).
  data.cryptoAssets.forEach(c => {
    if (c.mode == null) c.mode = 'lots';
    if (c.coingeckoId === undefined) c.coingeckoId = COMMON_COINGECKO_IDS[c.symbol] || null;
    if (c.currentPriceUSD === undefined) c.currentPriceUSD = null;
    if (c.currentPriceEUR === undefined || c.legacyPriceEUR != null) c.currentPriceEUR = c.legacyPriceEUR != null ? c.legacyPriceEUR : null;
    delete c.legacyPriceEUR;
    if (c.manualPriceEUR !== undefined) { // old singular EUR-only manual override
      if (c.manualPrice == null && c.manualPriceEUR != null) { c.manualPrice = c.manualPriceEUR; c.manualPriceCurrency = 'EUR'; }
      delete c.manualPriceEUR;
    }
    if (c.manualPriceCurrency == null) c.manualPriceCurrency = 'USD';
    if (c.priceAuto == null) c.priceAuto = true;
    if (c.priceUpdatedAt === undefined) c.priceUpdatedAt = null;
  });

  // One-time: fold Bitcoin's purchase history into per-broker snapshots (broker, quantity, avg
  // price, currency — no dates), since individual dated purchases are no longer wanted for BTC.
  // Preserves broker breakdown and real numbers; never resets to zero.
  const btc = cryptoAssetBySymbol('BTC');
  if (btc && btc.mode === 'lots' && !btc.snapshotConverted) {
    const btcLots = lotsFor('BTC');
    if (btcLots.length) {
      btc.snapshots = aggregateLotsToSnapshots(btcLots);
      data.cryptoLots = data.cryptoLots.filter(l => l.symbol !== 'BTC');
    }
    btc.mode = 'snapshot';
    btc.snapshotConverted = true;
  }

  // Any snapshot-mode asset still using the older single {quantity, price, currency} shape
  // (rather than per-broker rows) gets wrapped into one row — no data lost, just re-shaped.
  data.cryptoAssets.forEach(c => {
    if (c.mode === 'snapshot' && !Array.isArray(c.snapshots)) {
      c.snapshots = c.snapshotQuantity ? [{ id: uid('snap'), broker: '', quantity: c.snapshotQuantity, price: c.snapshotPrice || 0, currency: c.snapshotCurrency || 'EUR' }] : [];
    }
    delete c.snapshotQuantity; delete c.snapshotPrice; delete c.snapshotCurrency;
  });

  migrateAssetsModel();
  migrateGhostCryptoAssets();
  cleanupGhostCryptoBrokers();
  migrateBudgetCategories();
  migrateBudgetTransactions();
  migrateTradingModel();
}
function migrateTradingModel() {
  // data.trades stays in your data and backups: only the Trading page is gone.
  // "Action required" counts 30 days from when a balance was last checked; accounts from before
  // that existed start counting today rather than all showing up as overdue at once.
  (data.accounts || []).forEach(a => { if (!a.balanceCheckedAt) a.balanceCheckedAt = new Date().toISOString(); });
  if (!Array.isArray(data.trades)) data.trades = [];
  if (!data.settings.assetTypeColors) data.settings.assetTypeColors = {};
  if (!Array.isArray(data.cryptoExchangeCash)) data.cryptoExchangeCash = [];
}

/* Reconciles existing saves against BUDGET_CATEGORIES_TEMPLATE / DEFAULT_PAYMENT_METHODS by
   id: backfills a missing icon, adds a category/subcategory the user doesn't have yet. Never
   touches `name` on anything that already exists — a category the user renamed keeps their
   name — and never removes anything, including categories the user added themselves that
   aren't in the template at all. */
function migrateBudgetCategories() {
  ['income', 'expense'].forEach(kind => {
    BUDGET_CATEGORIES_TEMPLATE[kind].forEach(tmplCat => {
      let cat = data.categories[kind].find(c => c.id === tmplCat.id);
      if (!cat) { data.categories[kind].push(cloneJson(tmplCat)); return; }
      if (cat.icon == null) cat.icon = tmplCat.icon;
      if (!Array.isArray(cat.subcategories)) cat.subcategories = [];
      (tmplCat.subcategories || []).forEach(tmplSub => {
        const sub = cat.subcategories.find(s => s.id === tmplSub.id);
        if (!sub) cat.subcategories.push(cloneJson(tmplSub));
        else if (sub.icon == null) sub.icon = tmplSub.icon;
      });
    });
    // Any category/subcategory that predates icons entirely (custom, user-added) gets a
    // generic fallback icon rather than staying undefined forever.
    data.categories[kind].forEach(c => {
      if (c.icon == null) c.icon = kind === 'income' ? '💰' : '📦';
      (c.subcategories || []).forEach(s => { if (s.icon == null) s.icon = c.icon; });
    });
  });
  DEFAULT_PAYMENT_METHODS.forEach(tmplPm => {
    const pm = data.paymentMethods.find(p => p.id === tmplPm.id);
    if (!pm) data.paymentMethods.push(cloneJson(tmplPm));
    else if (pm.icon == null) pm.icon = tmplPm.icon;
  });
  data.paymentMethods.forEach(pm => { if (pm.icon == null) pm.icon = '💳'; });
}
/* Backfills the new location/description/logo fields (item 10/8) on transactions logged
   before these existed — never fabricated, just empty until the user fills them in. */
function migrateBudgetTransactions() {
  data.budgetTransactions.forEach(t => {
    if (t.location == null) t.location = '';
    if (t.description == null) t.description = '';
    if (t.logo == null) t.logo = '';
    // Existing transactions predate account-linking — left unlinked (accountId: null) rather
    // than guessed, so no account balance jumps retroactively from a migration.
    if (t.accountId === undefined) t.accountId = null;
  });
  fillMissingTxLogosByName();
  migrateRecurringSeries();
}
/* ---- One logo per name ----
   Every income/expense with the same name shows the same logo, however it was added (by hand,
   from a suggestion, or imported). Names match ignoring case, accents, spaces and punctuation, so
   "Albert Heijn", "ALBERT-HEIJN" and "albert heijn" are one name. */
function txNameKey(name) {
  return String(name || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
}
/* The logo of the most recent other transaction with this name, or ''. */
function txLogoForName(name, excludeId) {
  const k = txNameKey(name);
  if (!k) return '';
  const prior = data.budgetTransactions
    .filter(t => t.id !== excludeId && t.type !== 'transfer' && t.logo && txNameKey(t.comment) === k)
    .sort((a, b) => new Date(b.date) - new Date(a.date))[0];
  return prior ? prior.logo : '';
}
/* Gives every transaction with this name this logo — used when you set or change one. */
function shareTxLogoByName(name, logo) {
  const k = txNameKey(name);
  if (!k || !logo) return;
  data.budgetTransactions.forEach(t => { if (t.type !== 'transfer' && txNameKey(t.comment) === k) t.logo = logo; });
}
/* Fills in transactions that have no logo yet with the newest logo used under the same name. */
function fillMissingTxLogosByName() {
  const byName = {};
  data.budgetTransactions
    .filter(t => t.type !== 'transfer' && t.logo && t.comment)
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .forEach(t => { const k = txNameKey(t.comment); if (k && !byName[k]) byName[k] = t.logo; });
  data.budgetTransactions.forEach(t => {
    if (t.type === 'transfer' || t.logo || !t.comment) return;
    const logo = byName[txNameKey(t.comment)];
    if (logo) t.logo = logo;
  });
}

/* Earlier versions registered crypto exchanges as regular brokers purely so their name could
   be matched up for a logo — now redundant since cryptoBrokerLogo() already has a built-in
   fallback (COMMON_EXCHANGE_LOGOS) for exactly these exchanges. Those leftover records show up
   as confusing zero-activity "0 assets · €0.00" rows in the Stocks & ETFs Brokers list, so any
   broker whose name matches a crypto exchange AND genuinely has no stock holdings or cash is
   removed. A broker with any real activity (positions or cash) is never touched, even if it
   happens to share a name with a crypto exchange. */
function cleanupGhostCryptoBrokers() {
  const cryptoNames = new Set(cryptoBrokerNames().map(n => n.trim().toLowerCase()));
  data.brokers = data.brokers.filter(b => {
    const isCryptoNamed = cryptoNames.has(b.name.trim().toLowerCase());
    const isEmpty = !(brokerCash(b) > 0) && positionsByBroker(b.id).length === 0;
    return !(isCryptoNamed && isEmpty);
  });
}

/* Upgrades pre-existing saves (Stocks/ETFs/other non-crypto holdings tracked as one flat
   record per broker) to the asset+entries model: one asset per ticker+type, with a broker
   entry per former record, so quantity/avg price recalculate live from those entries instead
   of being separately-editable fields. No data lost, just re-shaped. */
function migrateAssetsModel() {
  if (!data.assetEntries) {
    data.assets = [];
    data.assetEntries = [];
    (data.positions || []).forEach(p => {
      let asset = data.assets.find(a => a.ticker === p.ticker && a.assetType === p.assetType);
      if (!asset) {
        asset = { id: uid('asset'), ticker: p.ticker, name: p.name || p.ticker, assetType: p.assetType, logo: p.logo || '', priceCurrency: p.currency, currentPrice: p.currentPrice, manualPrice: p.manualPrice != null ? p.manualPrice : null };
        data.assets.push(asset);
      }
      data.assetEntries.push({ id: uid('ae'), assetId: asset.id, broker: p.brokerId || '', quantity: p.quantity, price: p.avgPrice, currency: p.currency });
    });
    delete data.positions;
  }
  data.assets.forEach(a => {
    if (a.logo == null) a.logo = '';
    if (a.manualPrice === undefined) a.manualPrice = null;
    if (a.priceUpdatedAt === undefined) a.priceUpdatedAt = null;
  });
}
/* Defensive cleanup: the shared "Add position" form used to let "Crypto" be picked as an asset
   type, which silently created the holding in the Stocks/ETFs data model (data.assets) instead
   of the crypto one — invisible everywhere (excluded from both the Stocks & ETFs and Other
   Assets tabs, never in the Crypto tab either) despite still counting in totals. That option no
   longer exists, but if any such ghost entry was already created, fold it into a real crypto
   asset (creating one if needed) so the holding becomes visible and gets live prices, instead
   of just deleting real quantity/cost data the user entered. */
function migrateGhostCryptoAssets() {
  const ghosts = data.assets.filter(a => a.assetType === 'Crypto');
  if (!ghosts.length) return;
  ghosts.forEach(a => {
    let asset = cryptoAssetBySymbol(a.ticker);
    if (!asset) {
      asset = {
        symbol: a.ticker, name: a.name || a.ticker, coingeckoId: COMMON_COINGECKO_IDS[a.ticker] || null, mode: 'snapshot', snapshots: [],
        currentPriceUSD: null, currentPriceEUR: null, manualPrice: a.manualPrice, manualPriceCurrency: a.priceCurrency === 'USD' ? 'USD' : 'EUR',
        priceAuto: true, priceUpdatedAt: null, logo: a.logo || '',
      };
      data.cryptoAssets.push(asset);
    }
    data.assetEntries.filter(e => e.assetId === a.id).forEach(e => {
      const brokerName = (brokerById(e.broker) || {}).name || e.broker || '';
      asset.snapshots.push({ id: uid('snap'), broker: brokerName, quantity: e.quantity, price: e.price, currency: e.currency });
    });
  });
  const ghostIds = new Set(ghosts.map(g => g.id));
  data.assetEntries = data.assetEntries.filter(e => !ghostIds.has(e.assetId));
  data.assets = data.assets.filter(a => !ghostIds.has(a.id));
}

/* Groups purchase lots by (broker, currency) into per-broker snapshot rows — used when
   switching a coin from detailed purchases to the simpler snapshot mode. */
function aggregateLotsToSnapshots(lots) {
  const groups = {};
  lots.forEach(l => {
    const key = (l.broker || '') + '|' + l.currency;
    if (!groups[key]) groups[key] = { id: uid('snap'), broker: l.broker || '', currency: l.currency, quantity: 0, amountPaid: 0 };
    groups[key].quantity += l.quantity;
    groups[key].amountPaid += l.amountPaid;
  });
  return Object.values(groups).map(g => ({ id: g.id, broker: g.broker, currency: g.currency, quantity: g.quantity, price: g.quantity ? +(g.amountPaid / g.quantity).toFixed(8) : 0 }));
}
/* Turns snapshot rows into purchase lots (today's date as a placeholder) — used when switching
   a coin from snapshot mode to detailed purchases. */
function snapshotsToLots(symbol, snapshots) {
  const today = todayYmd();
  return (snapshots || []).filter(s => s.quantity).map(s => ({
    id: uid('lot'), symbol, broker: s.broker || '', date: today, currency: s.currency, amountPaid: s.quantity * s.price, quantity: s.quantity,
  }));
}

/* Many changes in one go (the Claude inbox): one save and one redraw at the end, not one per change. */
function quietBatch(fn) {
  window.__quietBatch = true;
  try { return fn(); } finally { window.__quietBatch = false; save(); render(); }
}
/* Saves to this device, then syncs. {auto: true} is for things the app refreshes by itself (live
   prices, the EUR/USD rate): those are kept on this device only and don't count as an edit —
   every device fetches its own, and sending them made two open devices look like they were both
   editing at once. They still travel along with your next real change. */
async function save(opts) {
  if (window.__quietBatch) return;
  const auto = !!(opts && opts.auto);
  if (!auto) data.updatedAt = new Date().toISOString();
  if (typeof balancesBeforeSave === 'function' && balancesBeforeSave(opts) === false) return;
  mirrorLinkedBrokerCash();
  recurringTidyAhead();
  if (typeof ipFollowPockets === 'function') ipFollowPockets(); // a finished pocket leaves the Income plan
  recordHistorySnapshot();
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); }
  catch (e) { console.error('save failed', e); }
  if (typeof fxDaySoon === 'function' && fxDayState.tried) fxDaySoon(); // a new payment in another currency: its day's rate
  if (auto || !loadSupabaseSyncConfig()) return;
  syncEditSeq++;
  syncUpdateConfig({ pending: true });
  await syncNow();
}

/* Upserts today's {netWorth, portfolioValue} into data.history. Real, not fabricated:
   today's entry always reflects the current state; once a day passes, that entry is
   frozen and a new one starts, so the Dashboard's "over time" charts are an honest
   (if initially sparse) record of your actual numbers. */
function recordHistorySnapshot() {
  if (!data.history) data.history = [];
  const today = todayYmd();
  if (typeof recordLoanSnapshots === 'function') recordLoanSnapshots(today);
  const netWorth = netWorthTotal();
  const pv = portfolioValue();
  const pos = holdingValueMap(), byType = valueByAssetType();
  // Each cash place in its own currency (nwhistory.js reads it to move the day when a transaction is
  // added, changed or deleted later; 19 Dec 2026). Only once balances come from transactions.
  const cash = typeof nwCashNow === 'function' ? nwCashNow() : null;
  const entry = { netWorth, portfolioValue: pv, pos, byType };
  if (cash) entry.cash = cash;
  const last = data.history[data.history.length - 1];
  if (last && last.date === today) {
    Object.assign(last, entry);
  } else {
    data.history.push(Object.assign({ date: today }, entry));
  }
}
/* Each holding's value in EUR today, one key per place the money sits — saved with the daily
   snapshot above (from 16 Oct 2026; days before only have the totals), so Wealth can show each
   line's change over a period and Goals can measure how fast the money they follow grows.
   Keys: acc:<account> (balance without pockets), pk:<account>:<pocket>, e:<holding entry>,
   c:<SYMBOL>@<exchange>, bc:<broker> (cash), cx:<exchange cash>, b:<thing you own>. */
function holdingValueMap() {
  const m = {};
  const put = (k, v) => { if (v && isFinite(v)) m[k] = Math.round(v * 100) / 100; };
  (data.accounts || []).forEach(a => {
    put('acc:' + a.id, toEUR(+a.balance || 0, a.currency));
    (a.pockets || []).forEach(p => put('pk:' + a.id + ':' + p.id, toEUR(+p.amountSaved || 0, a.currency)));
  });
  (data.assetEntries || []).forEach(e => { const a = assetById(e.assetId); if (a) put('e:' + e.id, toEUR(e.quantity * (assetPrice(a) || 0), a.priceCurrency)); });
  (data.cryptoAssets || []).forEach(c => cryptoByExchange(c.symbol).forEach(x => put('c:' + c.symbol + '@' + x.exchange, x.valueEUR)));
  (data.brokers || []).forEach(b => { if (!brokerCashCountedInBank(b)) put('bc:' + b.id, toEUR(brokerCash(b), brokerCashCurrency(b))); });
  (data.cryptoExchangeCash || []).forEach(c => put('cx:' + c.id, toEUR(+c.amount || 0, c.currency)));
  if (typeof thingNow === 'function') (data.belongings || []).forEach(t => put('b:' + t.id, thingNow(t)));
  return m;
}
function valueByAssetType() {
  const m = {};
  allInvestmentPositions().forEach(p => { m[p.assetType] = Math.round(((m[p.assetType] || 0) + positionValue(p)) * 100) / 100; });
  return m;
}
/* One crypto coin split by exchange: [{ exchange, quantity, costEUR, valueEUR }] — from its
   snapshot rows or purchase lots, whichever mode it's tracked in. */
function cryptoByExchange(symbol) {
  const asset = cryptoAssetBySymbol(symbol);
  if (!asset) return [];
  const price = cryptoMarketPrice(symbol, 'EUR') || 0;
  const by = {};
  const add = (ex, q, costEUR) => { const k = ex || 'Unknown'; by[k] = by[k] || { exchange: k, quantity: 0, costEUR: 0 }; by[k].quantity += q; by[k].costEUR += costEUR; };
  if (asset.mode === 'snapshot') (asset.snapshots || []).forEach(r => add(r.broker, +r.quantity || 0, toEUR((+r.quantity || 0) * (+r.price || 0), r.currency)));
  else lotsFor(symbol).forEach(l => add(l.broker, +l.quantity || 0, toEUR(+l.amountPaid || 0, l.currency)));
  return Object.values(by).filter(x => x.quantity > 0).map(x => Object.assign(x, { valueEUR: x.quantity * price }));
}

/* One minimalist look for the whole app (the colour themes were removed) — kept as a function
   because a few places still call it after loading data. */
function applyTheme() {
  document.documentElement.setAttribute('data-theme', 'minimal');
}

/* ===================== Live EUR/USD rate ===================== */
/* ===================== Live exchange rates (EUR → USD, GBP, CHF) =====================
   Fetched once an hour from the European Central Bank's reference rates (via Frankfurter), with
   a second free source as a backup, and used by every conversion in the app (toEUR /
   convertCurrency / eurUsd). The USD rate can be overridden by hand (Investments → Crypto); GBP
   and CHF always follow the live rate. Never invented: if both sources fail, the last known
   rates stay. Frankfurter moved from api.frankfurter.app to api.frankfurter.dev — the old
   address now redirects, and browsers refuse that redirect, which is why the rate had stopped
   updating. */
const FX_SOURCES = [
  { url: 'https://api.frankfurter.dev/v1/latest?base=EUR&symbols=USD,GBP,CHF', read: j => j && j.rates },
  { url: 'https://open.er-api.com/v6/latest/EUR', read: j => j && j.result === 'success' && j.rates },
];
function eurUsd() { const r = parseFloat(data.settings.eurUsdRate); return r > 0 ? r : 1.08; }
function fxRate(ccy) {
  if (ccy === 'USD') return eurUsd();
  const r = data.settings.fxRates && data.settings.fxRates[ccy];
  return r > 0 ? r : null;
}
function eurUsdRateIsStale() {
  const at = data.settings.fxRatesUpdatedAt || data.settings.eurUsdRateUpdatedAt;
  if (!at) return true;
  return (Date.now() - new Date(at).getTime()) > 60 * 60 * 1000; // 1h
}
async function fetchEurUsdRate(auto) {
  ui.eurUsdRateFetching = true;
  ui.eurUsdRateFetchError = false;
  if (ui.page === 'investments' || ui.page === 'settings') renderWhenIdle();
  let rates = null;
  for (const src of FX_SOURCES) {
    try {
      const res = await fetch(src.url);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const r = src.read(await res.json());
      if (r && r.USD > 0) { rates = r; break; }
    } catch (e) { console.warn('Exchange-rate source unavailable, trying the next one', src.url, e); }
  }
  ui.eurUsdRateFetching = false;
  if (!rates) {
    console.error('Live exchange rates unavailable, keeping the last known rates');
    ui.eurUsdRateFetchError = true;
    if (ui.page === 'investments' || ui.page === 'settings') renderWhenIdle();
    return false;
  }
  const before = JSON.stringify([data.settings.eurUsdRate, data.settings.fxRates]);
  // A manual USD rate stays until you go back to the live one (or press refresh, which is auto=false).
  if (data.settings.eurUsdRateAuto !== false || !auto) {
    data.settings.eurUsdRate = Math.round(rates.USD * 10000) / 10000;
    data.settings.eurUsdRateAuto = true;
    data.settings.eurUsdRateUpdatedAt = new Date().toISOString();
  }
  data.settings.fxRates = Object.assign({}, data.settings.fxRates || {}, rates.GBP > 0 ? { GBP: Math.round(rates.GBP * 10000) / 10000 } : {}, rates.CHF > 0 ? { CHF: Math.round(rates.CHF * 10000) / 10000 } : {});
  data.settings.fxRatesUpdatedAt = new Date().toISOString();
  save({ auto: !!auto });
  // Every total in the app depends on these rates — redraw whatever page is open.
  if (JSON.stringify([data.settings.eurUsdRate, data.settings.fxRates]) !== before || ui.page === 'investments' || ui.page === 'settings') {
    renderWhenIdle();
  }
  return true;
}
function setEurUsdRateManual(v) {
  const rate = parseFloat(v);
  if (isNaN(rate) || rate <= 0) return;
  data.settings.eurUsdRate = rate;
  data.settings.eurUsdRateAuto = false;
  data.settings.eurUsdRateUpdatedAt = new Date().toISOString();
  save(); render();
}

/* ===================== Live crypto prices (CoinGecko, USD + EUR) ===================== */
/* Live crypto prices — three sources, tried in this order, so a coin gets a price as long as any
   of them knows it:
   1. CoinGecko (live, by coin id). A coin's id is found automatically from its symbol through
      CoinGecko's search (the best-ranked coin with exactly that symbol) and remembered.
   2. Coinbase (live, by symbol) for anything CoinGecko didn't answer — e.g. when its free limit
      of requests is reached.
   3. fawazahmed0/exchange-api — an open-source project on GitHub, served free through jsDelivr
      (and Cloudflare Pages as a mirror) — daily rates, as a last resort.
   Never invents a price: a coin none of them knows keeps its last (or manual) price. Refreshed
   every 10 minutes while the app is open (see startPriceRefresh). */
const CRYPTO_STALE_MS = 10 * 60 * 1000;
function cryptoPriceIsStale(asset) {
  if (!asset.priceUpdatedAt) return true;
  return (Date.now() - new Date(asset.priceUpdatedAt).getTime()) > CRYPTO_STALE_MS;
}
const cgSearchTried = {}; // symbol → time of a search that found nothing (not retried for a day)
const cryptoMissTried = {}; // symbol → last time no source had a price for it
async function cryptoResolveCoinGeckoId(c) {
  if (c.coingeckoId) return c.coingeckoId;
  const sym = String(c.symbol || '').toUpperCase();
  if (COMMON_COINGECKO_IDS[sym]) return (c.coingeckoId = COMMON_COINGECKO_IDS[sym]);
  if (cgSearchTried[sym] && Date.now() - cgSearchTried[sym] < 864e5) return null;
  try {
    const res = await fetch('https://api.coingecko.com/api/v3/search?query=' + encodeURIComponent(sym));
    if (res.ok) {
      const j = await res.json();
      const hit = (j.coins || []).filter(x => String(x.symbol).toUpperCase() === sym)
        .sort((a, b) => (a.market_cap_rank || 1e9) - (b.market_cap_rank || 1e9))[0];
      if (hit) return (c.coingeckoId = hit.id);
    }
  } catch (e) { /* offline or rate-limited — the other sources still try by symbol */ }
  cgSearchTried[sym] = Date.now();
  return null;
}
async function fetchCryptoPrices(force, onlySymbols) {
  // A forced (explicit ↻) refresh fetches every coin, manual overrides included — clicking refresh
  // always gets the live price. The background refresh skips manual overrides and fresh prices.
  // A coin no source knows is only looked up again after an hour, not on every refresh.
  const toFetch = data.cryptoAssets.filter(c => c.symbol && (!onlySymbols || onlySymbols.includes(c.symbol)) && (force || (c.priceAuto !== false && cryptoPriceIsStale(c) && !(cryptoMissTried[c.symbol] && Date.now() - cryptoMissTried[c.symbol] < 60 * 60 * 1000))));
  if (!toFetch.length) return { ok: false, updated: [], failed: [], total: 0 };
  if (ui.cryptoPriceFetching) { await new Promise(r => setTimeout(r, 1500)); if (ui.cryptoPriceFetching) return { ok: false, updated: [], failed: toFetch, total: toFetch.length, busy: true }; }
  ui.cryptoPriceFetching = true;
  ui.cryptoPriceFetchError = false;
  if (ui.page === 'investments') renderWhenIdle();
  const now = new Date().toISOString(), done = new Set();
  const setPrice = (c, eur, usd, source) => {
    if (!(eur > 0) && !(usd > 0)) return;
    c.currentPriceEUR = eur > 0 ? eur : usd / eurUsd();
    c.currentPriceUSD = usd > 0 ? usd : eur * eurUsd();
    c.manualPrice = null; // a refresh always shows the live price, not a stale manual one
    c.priceAuto = true;
    c.priceUpdatedAt = now;
    c.priceSource = source;
    done.add(c);
  };
  try {
    // 1. CoinGecko — ids first (a few searches per run at most, to stay within its free limit).
    let searches = 0;
    for (const c of toFetch) { if (!c.coingeckoId && searches < 5) { searches++; await cryptoResolveCoinGeckoId(c); } else if (!c.coingeckoId) cryptoResolveCoinGeckoId(c); }
    const withId = toFetch.filter(c => c.coingeckoId);
    if (withId.length) {
      try {
        const ids = Array.from(new Set(withId.map(c => c.coingeckoId))).join(',');
        const res = await fetch(`https://api.coingecko.com/api/v3/simple/price?ids=${encodeURIComponent(ids)}&vs_currencies=usd,eur`);
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const json = await res.json();
        withId.forEach(c => { const p = json[c.coingeckoId]; if (p) setPrice(c, p.eur, p.usd, 'CoinGecko'); });
      } catch (e) { console.warn('CoinGecko unavailable, trying Coinbase', e); }
    }
    // 2. Coinbase — one small request per remaining coin.
    const rest1 = toFetch.filter(c => !done.has(c));
    await Promise.all(rest1.map(async c => {
      try {
        const res = await fetch(`https://api.coinbase.com/v2/prices/${encodeURIComponent(c.symbol.toUpperCase())}-EUR/spot`);
        if (!res.ok) return;
        const j = await res.json();
        setPrice(c, parseFloat(j && j.data && j.data.amount), null, 'Coinbase');
      } catch (e) { /* next source */ }
    }));
    // 3. exchange-api (GitHub, daily) — one file with every coin.
    const rest2 = toFetch.filter(c => !done.has(c));
    if (rest2.length) {
      for (const url of ['https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/eur.min.json', 'https://latest.currency-api.pages.dev/v1/currencies/eur.min.json']) {
        try {
          const res = await fetch(url);
          if (!res.ok) continue;
          const table = (await res.json()).eur || {};
          rest2.forEach(c => { const perEur = parseFloat(table[c.symbol.toLowerCase()]); if (perEur > 0) setPrice(c, 1 / perEur, null, 'exchange-api (daily)'); });
          break;
        } catch (e) { /* mirror */ }
      }
    }
    const any = done.size > 0;
    if (any) { ui.cryptoManualEntryOpen = null; save({ auto: !force }); }
    ui.cryptoPriceFetchError = done.size < toFetch.length;
    ui.cryptoPriceMissing = toFetch.filter(c => !done.has(c)).map(c => c.symbol);
    toFetch.forEach(c => { if (done.has(c)) delete cryptoMissTried[c.symbol]; else cryptoMissTried[c.symbol] = Date.now(); });
    return { ok: done.size === toFetch.length, updated: toFetch.filter(c => done.has(c)), failed: toFetch.filter(c => !done.has(c)), total: toFetch.length };
  } catch (e) {
    console.error('Crypto live price fetch failed, keeping last known price(s)', e);
    ui.cryptoPriceFetchError = true;
    return { ok: false, updated: [], failed: toFetch, total: toFetch.length };
  } finally {
    ui.cryptoPriceFetching = false;
    if (ui.page === 'investments' || ui.page === 'dashboard') renderWhenIdle();
  }
}
/* Keeps prices moving while the app is open: crypto every 10 minutes, stocks/ETFs and exchange
   rates when they're over an hour old — and right away when you come back to the app. */
let priceRefreshStarted = false;
function startPriceRefresh() {
  if (priceRefreshStarted) return;
  priceRefreshStarted = true;
  const tick = () => {
    if (document.hidden) return;
    fetchCryptoPrices();
    fetchAssetPrices();
    if (eurUsdRateIsStale()) fetchEurUsdRate(true);
    fillFxDays();
  };
  setInterval(tick, 5 * 60 * 1000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); });
}
function setCryptoPriceManual(symbol, value, currency) {
  const v = parseFloat(value);
  if (isNaN(v) || v <= 0) return;
  const asset = cryptoAssetBySymbol(symbol);
  if (!asset) return;
  asset.manualPrice = v;
  asset.manualPriceCurrency = currency;
  asset.priceAuto = false;
  asset.priceUpdatedAt = new Date().toISOString();
  save(); render();
}
function clearCryptoPriceManual(symbol) {
  const asset = cryptoAssetBySymbol(symbol);
  if (!asset) return;
  asset.manualPrice = null;
  asset.priceAuto = true;
  fetchCryptoPrices(true);
}

/* ===================== Live Stock/ETF/other-asset prices (by ISIN, Twelve Data as backup) ===================== */
function assetPriceIsStale(asset) {
  if (!asset.priceUpdatedAt) return true;
  return (Date.now() - new Date(asset.priceUpdatedAt).getTime()) > 60 * 60 * 1000; // 1h, same cadence as crypto
}
/* Fetches live prices for every tracked Stock/ETF/other asset in one batched Twelve Data
   request (one call for every ticker, not one per ticker — the free tier's rate limit is
   tight). Never invents a price: on failure, or for tickers Twelve Data can't find, the
   existing price is left untouched. A manually-overridden asset (manualPrice set) is skipped
   during the passive background refresh so it doesn't get silently clobbered — only an
   explicit forced refresh (the ↻ button, or clearing the override) touches it, matching how
   crypto's live-price refresh already works. */
/* Live prices for Stocks/ETFs/Gold/… — two sources, tried in this order:
   1. By ISIN, from the Lang & Schwarz Exchange (where Trade Republic trades), in EUR. Browsers
      aren't allowed to ask the exchange directly, so your own Supabase database asks it for the
      app (get_isin_quotes in SUPABASE_SETUP_SQL) — needs sync to be connected and that function
      to be installed once.
   2. By ticker, from Twelve Data, if you've saved a Twelve Data key.
   Never invents a price: anything neither source returns keeps its last price (from your last
   import/screenshot, or typed by hand). A manually-overridden price is only replaced by an
   explicit refresh (the ↻ button), same as crypto. */
/* Live prices by ISIN — no setup needed. Sources, tried in this order for each ISIN:
   1. TradingView's market scanner: one request for all ISINs, returns every listing of each
      (Lang & Schwarz, Xetra, Tradegate, Euronext…). The euro listing on the venue you're most
      likely trading on is used: Lang & Schwarz (Trade Republic's exchange), then Xetra, etc.
   2. Your Supabase database (get_isin_quotes, Lang & Schwarz) — only if that script was run.
   3. allorigins — an open-source relay (github.com/gnuns/allorigins) — to reach Lang & Schwarz
      directly, which browsers otherwise block.
   Returns { ISIN: { price, currency, venue } } with whatever was found (possibly empty). */
const TV_VENUES = { LS: 'Lang & Schwarz', LSX: 'Lang & Schwarz', XETR: 'Xetra', TRADEGATE: 'Tradegate', GETTEX: 'gettex', FWB: 'Frankfurt', HAM: 'Hamburg', DUS: 'Düsseldorf', MUN: 'Munich', SWB: 'Stuttgart', HAN: 'Hanover', EURONEXT: 'Euronext', BX: 'BX Swiss', SIX: 'SIX', LSE: 'London', NASDAQ: 'Nasdaq', NYSE: 'NYSE', AMEX: 'NYSE American' };
const TV_ORDER = ['LS', 'LSX', 'XETR', 'TRADEGATE', 'GETTEX', 'FWB', 'HAM', 'DUS', 'MUN', 'SWB', 'HAN', 'EURONEXT', 'NASDAQ', 'NYSE', 'AMEX', 'SIX', 'BX', 'LSE'];
function tvPickListing(list) {
  const usable = (list || []).map(l => (l.currency === 'GBX' ? Object.assign({}, l, { close: l.close / 100, currency: 'GBP' }) : l))
    // Only well-known exchanges: TradingView also lists odd derivatives (e.g. a Chilean Apple
    // line at 340,000 "USD") that would give a nonsense price.
    .filter(l => l.close > 0 && CURRENCIES.includes(l.currency) && TV_ORDER.includes(l.ex));
  const rank = l => (l.currency === 'EUR' ? 0 : 1000) + TV_ORDER.indexOf(l.ex);
  return usable.sort((a, b) => rank(a) - rank(b))[0] || null;
}
// fetch that gives up after `ms`, so a slow or dead source can't leave a ↻ button spinning forever.
function fetchWithTimeout(url, opts, ms) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), ms || 10000);
  return fetch(url, Object.assign({}, opts, { signal: ctl.signal })).finally(() => clearTimeout(t));
}
async function tvQuotes(isins) {
  const res = await fetchWithTimeout('https://scanner.tradingview.com/global/scan', {
    // Sent as plain text on purpose: a JSON content type makes the browser ask permission first
    // (a "preflight"), which TradingView refuses. Plain text goes straight through.
    method: 'POST', headers: { 'Content-Type': 'text/plain' },
    body: JSON.stringify({ filter: [{ left: 'isin', operation: 'in_range', right: isins }], columns: ['close', 'currency', 'isin'], range: [0, 2000] }),
  }, 12000);
  if (!res.ok) throw new Error('TradingView HTTP ' + res.status);
  const j = await res.json();
  const byIsin = {};
  (j.data || []).forEach(d => { const [close, currency, isin] = d.d || []; if (!isin) return; (byIsin[isin] = byIsin[isin] || []).push({ ex: String(d.s).split(':')[0], close: parseFloat(close), currency }); });
  const out = {};
  Object.keys(byIsin).forEach(isin => { const l = tvPickListing(byIsin[isin]); if (l) out[isin] = { price: l.close, currency: l.currency, venue: `TradingView · ${TV_VENUES[l.ex] || l.ex}` }; });
  return out;
}
async function lsViaRelay(isin) {
  const relay = u => 'https://api.allorigins.win/raw?url=' + encodeURIComponent(u);
  const found = await (await fetchWithTimeout(relay(`https://www.ls-tc.de/_rpc/json/.lstc/instrument/search/main?q=${isin}&localeId=2`), {}, 8000)).json();
  const iid = found && found[0] && found[0].instrumentId;
  if (!iid) return null;
  const chart = await (await fetchWithTimeout(relay(`https://www.ls-tc.de/_rpc/json/instrument/chart/dataForInstrument?instrumentId=${iid}`), {}, 8000)).json();
  const pts = chart && chart.series && chart.series.intraday && chart.series.intraday.data;
  const last = Array.isArray(pts) && pts.length ? pts[pts.length - 1][1] : (chart && chart.info && chart.info.plotlines && chart.info.plotlines[0] && chart.info.plotlines[0].value);
  return last > 0 ? { price: last, currency: 'EUR', venue: 'Lang & Schwarz' } : null;
}
async function fetchIsinQuotes(isins) {
  const list = Array.from(new Set((isins || []).map(i => String(i).toUpperCase()).filter(i => /^[A-Z]{2}[A-Z0-9]{9}[0-9]$/.test(i))));
  const out = {};
  if (!list.length) return out;
  try { Object.assign(out, await tvQuotes(list)); ui.isinQuoteStatus = 'ok'; }
  catch (e) { console.warn('TradingView prices unavailable, trying the other sources', e); }
  let missing = list.filter(i => !out[i]);
  const cfg = loadSupabaseSyncConfig();
  if (missing.length && cfg) {
    try {
      const q = await supabaseRpc('get_isin_quotes', { secret: cfg.secret, isins: missing });
      Object.keys(q || {}).forEach(i => { if (parseFloat(q[i].price) > 0) out[i] = { price: parseFloat(q[i].price), currency: q[i].currency || 'EUR', venue: q[i].venue || 'Lang & Schwarz' }; });
    } catch (e) { /* not installed or offline — next source */ }
  }
  missing = list.filter(i => !out[i]);
  for (const i of missing.slice(0, 10)) {
    try { const q = await lsViaRelay(i); if (q) out[i] = q; } catch (e) { /* relay down */ }
  }
  ui.isinQuoteStatus = Object.keys(out).length ? 'ok' : (list.length ? 'error' : ui.isinQuoteStatus);
  return out;
}
async function fetchAssetPrices(force, onlyIds) {
  // A price you typed (manual override, or the current price changed in the holding's window) is
  // never replaced by the automatic refresh; ↻ (force) fetches it again.
  const toFetch = data.assets.filter(a => (!onlyIds || onlyIds.includes(a.id)) && (force || (a.manualPrice == null && a.priceSource !== 'you' && assetPriceIsStale(a))));
  const apiKey = data.settings.twelveDataApiKey;
  const withIsin = toFetch.filter(a => /^[A-Z]{2}[A-Z0-9]{9}[0-9]$/.test(String(a.isin || '').toUpperCase()));
  if (!toFetch.length) return { ok: false, updated: [], failed: [], total: 0 };
  if (!withIsin.length && !apiKey) return { ok: false, updated: [], failed: toFetch, total: toFetch.length, reason: 'noisin' };
  ui.assetPriceFetching = true;
  ui.assetPriceFetchError = false;
  if (ui.page === 'investments' || ui.page === 'manual-prices') renderWhenIdle();
  const done = new Set();
  const setPrice = (a, price, source) => {
    a.currentPrice = price;
    a.manualPrice = null; // a refresh always shows the live price, not a stale manual one
    a.priceUpdatedAt = new Date().toISOString();
    a.priceSource = source;
    done.add(a.id);
  };
  try {
    if (withIsin.length) {
      const quotes = await fetchIsinQuotes(Array.from(new Set(withIsin.map(a => a.isin.toUpperCase()))));
      if (quotes) withIsin.forEach(a => {
        const q = quotes[a.isin.toUpperCase()];
        const p = q && parseFloat(q.price);
        if (p > 0) setPrice(a, convertCurrency(p, q.currency || 'EUR', a.priceCurrency || 'EUR'), q.venue || 'Live');
      });
    }
    const rest = toFetch.filter(a => !done.has(a.id) && a.ticker);
    if (apiKey && rest.length) {
      try {
        const symbols = Array.from(new Set(rest.map(a => a.ticker)));
        const res = await fetchWithTimeout(`https://api.twelvedata.com/price?symbol=${encodeURIComponent(symbols.join(','))}&apikey=${encodeURIComponent(apiKey)}`, {}, 10000);
        if (!res.ok) throw new Error('bad response');
        const json = await res.json();
        rest.forEach(a => {
          const entry = symbols.length === 1 ? json : json[a.ticker];
          const priceNum = entry && parseFloat(entry.price);
          if (entry && !isNaN(priceNum)) setPrice(a, priceNum, 'Twelve Data');
        });
      } catch (e) { console.error('Twelve Data price fetch failed, keeping last known price(s)', e); }
    }
    const any = done.size > 0;
    if (any) save({ auto: !force });
    ui.assetPriceFetchError = done.size < toFetch.length;
    return { ok: done.size === toFetch.length, updated: toFetch.filter(a => done.has(a.id)), failed: toFetch.filter(a => !done.has(a.id)), total: toFetch.length };
  } catch (e) {
    console.error('Live price fetch failed, keeping last known price(s)', e);
    ui.assetPriceFetchError = true;
    return { ok: false, updated: [], failed: toFetch, total: toFetch.length };
  } finally {
    ui.assetPriceFetching = false;
    if (ui.page === 'investments' || ui.page === 'manual-prices') renderWhenIdle();
  }
}
function clearAssetPriceManual(assetId) {
  const asset = assetById(assetId);
  if (!asset) return;
  asset.manualPrice = null;
  fetchAssetPrices(true);
}

/* ===================== Formatters ===================== */
function fmtMoney(n, currency) {
  if (privacyOn()) return '•••••';
  currency = currency || data.settings.defaultCurrency;
  const sym = CURRENCY_SYMBOL[currency] || currency;
  const digits = data.settings.showCents ? 2 : 0;
  const abs = Math.abs(n);
  const str = abs.toLocaleString('en-IE', { minimumFractionDigits: digits, maximumFractionDigits: digits });
  return (n < 0 ? '-' : '') + sym + str;
}
function fmtQty(n) { return +(+n).toFixed(8); } // trims binary floating-point noise (0.045+0.012 → 0.057, not 0.05699999999999999995)
function fmtPct(n, withSign) {
  if (n === null || n === undefined || isNaN(n)) return '—';
  withSign = withSign !== false;
  return (withSign && n > 0 ? '+' : '') + n.toFixed(1) + '%';
}
function escHtml(s) { return String(s).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m])); }
function timeAgo(iso) {
  if (!iso) return null;
  const sec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (sec < 10) return 'just now';
  if (sec < 60) return `${sec}s ago`;
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min} min ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h ago`;
  return `${Math.floor(hr / 24)}d ago`;
}
function fmtDate(d) {
  const dt = (d instanceof Date) ? d : new Date(d);
  return dt.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}
function monthLabel(d) { return d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }); }

/* ===================== Derived data helpers ===================== */
// Each account carries its own currency (a.currency) — pockets have no currency of their own,
// they're a sub-allocation within their parent account so they always share it. Totals that
// combine multiple accounts must convert each one to EUR first (toEUR(), defined below with
// the rest of the investments currency handling) — summing raw balances across a EUR and a USD
// account previously treated both as if they were the same currency.
// Pockets are money set aside IN ADDITION TO the account's own balance (not a slice carved out
// of it) — e.g. a checking balance of €599 plus €1,000 saved toward a goal is €1,599 total, not
// a confusing "-€400 available". So both the account total and "available" include pockets;
// "available" no longer means "balance minus what's earmarked" the way a stock broker's cash
// does — here it's simply the account's full worth.
function bankTotal() { return data.accounts.filter(a => a.visibleInTotals).reduce((s, a) => s + toEUR((+a.balance || 0) + pocketsTotalFor(a), a.currency), 0); }
// What's in the main balances, outside the pockets (visible accounts).
function bankAvailable() { return data.accounts.filter(a => a.visibleInTotals).reduce((s, a) => s + toEUR(+a.balance || 0, a.currency), 0); }
function pocketsTotalFor(acc) { return (acc.pockets || []).reduce((s, p) => s + (+p.amountSaved || 0), 0); }
// Only accounts counted in your totals, like bankTotal(), so main + pockets + invested = net worth.
function pocketsTotal() { return data.accounts.filter(a => a.visibleInTotals).reduce((s, a) => s + toEUR(pocketsTotalFor(a), a.currency), 0); }
function accountTotal(acc) { return (+acc.balance || 0) + pocketsTotalFor(acc); }

/* Converts an amount from `currency` into EUR — the single currency every aggregate total in
   the app (net worth, portfolio value, category/broker totals, budgets, the loan) is expressed
   in. Uses the live (or last known) rates kept by fetchEurUsdRate — USD, GBP and CHF. */
function toEUR(amount, currency) {
  if (!currency || currency === 'EUR') return amount;
  const r = fxRate(currency);
  return r ? amount / r : amount; // no rate known yet for that currency: face value, never 0
}
/* ---- The rate of the day you paid (asked for on 18 Nov 2026) ----
   A Budget transaction in another currency keeps the euro rate of its own day:
   t.fxDay = { ccy, date, rate, day } (1 € = rate ccy; day = the European Central Bank's business
   day it comes from, the one before for a weekend or a holiday). It's looked up once that day is
   over (fillFxDays, Frankfurter's daily ECB rates, one request for every day needed), so a rate
   moving afterwards never changes what you paid in euros. Until then, and for anything that isn't
   a Budget transaction, today's rate. Every euro figure of a transaction goes through txEUR(t). */
function txFxDayOk(t) { const f = t && t.fxDay; return !!(f && f.rate > 0 && f.ccy === t.currency && f.date === t.date); }
function txEUR(t) {
  const a = +(t && t.amount) || 0;
  if (!t || !t.currency || t.currency === 'EUR') return a;
  return txFxDayOk(t) ? a / t.fxDay.rate : toEUR(a, t.currency);
}
/* The ECB rate of each day: rates = { 'YYYY-MM-DD': { CHF, USD, GBP } } → for one day, the latest
   business day on or before it (pure, Node-tested). */
function fxRateOnDay(rates, date, ccy) {
  let best = null;
  Object.keys(rates || {}).forEach(k => { if (k <= date && (!best || k > best) && rates[k] && rates[k][ccy] > 0) best = k; });
  return best ? { day: best, rate: rates[best][ccy] } : null;
}
const fxDayState = { busy: false, retryAt: 0, tried: new Set(), timer: null };
function fxDayNeeded() {
  const today = todayYmd();
  return (data.budgetTransactions || []).filter(t => t.currency && t.currency !== 'EUR' && CURRENCIES.includes(t.currency)
    && /^\d{4}-\d{2}-\d{2}$/.test(t.date || '') && t.date < today && !txFxDayOk(t) && !fxDayState.tried.has(t.id + '|' + t.date + '|' + t.currency));
}
async function fillFxDays() {
  if (fxDayState.busy || Date.now() < fxDayState.retryAt || typeof fetch !== 'function') return;
  const need = fxDayNeeded();
  if (!need.length) return;
  fxDayState.busy = true;
  try {
    const dates = need.map(t => t.date).sort();
    const start = new Date(Date.parse(dates[0] + 'T00:00:00Z') - 7 * 864e5).toISOString().slice(0, 10);
    const res = await fetch(`https://api.frankfurter.dev/v1/${start}..${dates[dates.length - 1]}?base=EUR&symbols=USD,GBP,CHF`);
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const j = await res.json(), rates = j && j.rates;
    if (!rates || typeof rates !== 'object') throw new Error('no rates');
    let n = 0;
    need.forEach(t => {
      fxDayState.tried.add(t.id + '|' + t.date + '|' + t.currency);
      const live = data.budgetTransactions.find(x => x.id === t.id);
      const hit = live && live.date === t.date && live.currency === t.currency && fxRateOnDay(rates, t.date, t.currency);
      if (hit) { live.fxDay = { ccy: t.currency, date: t.date, rate: hit.rate, day: hit.day }; n++; }
    });
    if (n) { save(); renderWhenIdle(); }
  } catch (e) {
    console.warn('Rates of the day unavailable, using today\'s rate for now', e);
    fxDayState.retryAt = Date.now() + 10 * 60 * 1000;
  } finally { fxDayState.busy = false; }
}
function fxDaySoon() { clearTimeout(fxDayState.timer); fxDayState.timer = setTimeout(fillFxDays, 1500); }
/* Converts between any two of the app's currencies via EUR as the anchor (same rates as toEUR).
   Needed because a budget transaction's own currency can differ from the bank account it's
   linked to (see applyTxToAccountBalance). */
function convertCurrency(amount, fromCcy, toCcy) {
  if (fromCcy === toCcy) return amount;
  const eur = toEUR(amount, fromCcy);
  if (!toCcy || toCcy === 'EUR') return eur;
  const r = fxRate(toCcy);
  return r ? eur * r : eur;
}

function positionPrice(p) { return p.manualPrice != null ? p.manualPrice : p.currentPrice; }
/* Both convert to EUR before returning — positions can be priced in USD (e.g. AAPL) while
   others are EUR (e.g. VWCE); summing raw quantity*price across positions without conversion
   silently mixed currencies as if they were equal (a real bug: an $8,000 USD holding and an
   €8,000 EUR holding were previously added as if both were €8,000). Per-row displays that want
   the *native* currency (e.g. "avg $178.50 · now $191.30") should keep using p.avgPrice /
   positionPrice(p) / p.currency directly instead of these. */
function positionValue(p) { return toEUR(p.quantity * positionPrice(p), p.currency); }
function positionCost(p) { return toEUR(p.quantity * p.avgPrice, p.currency); }

/* ===================== Assets (Stocks/ETFs/Gold/... — snapshot-entry model) ===================== */
function assetById(id) { return data.assets.find(a => a.id === id); }
function entriesFor(assetId) { return data.assetEntries.filter(e => e.assetId === assetId); }
function assetPrice(asset) { return asset.manualPrice != null ? asset.manualPrice : asset.currentPrice; }
function assetHasPrice(asset) { return asset.manualPrice != null || asset.currentPrice != null; }

/* Quantity, blended average cost, and live value — always derived fresh from this asset's
   broker entries, never stored, so they update immediately whenever an entry is added,
   edited, or removed. Entries in a different currency than the asset's priceCurrency are
   converted via the EUR/USD rate when possible; other currency pairs (e.g. GBP/CHF, for which
   the app has no live rate) are included at face value, matching how mixed-currency totals
   were already handled elsewhere in the app. */
function assetStats(assetId) {
  const asset = assetById(assetId);
  const entries = entriesFor(assetId);
  const quantity = entries.reduce((s, e) => s + e.quantity, 0);
  let cost = 0;
  entries.forEach(e => { cost += convertCurrency(e.quantity * e.price, e.currency, asset.priceCurrency); });
  const avgPrice = quantity ? cost / quantity : null;
  const price = assetPrice(asset) || 0;
  const value = quantity * price;
  const pl = value - cost;
  const plPct = cost ? (pl / cost * 100) : 0;
  return { assetId, entries, quantity, avgPrice, cost, price, value, pl, plPct, hasPrice: assetHasPrice(asset) };
}

/* One synthetic "position" per asset, aggregated across all its broker entries — mirrors
   derivedCryptoPositions() below so every total in the app (net worth, portfolio value,
   asset-type breakdown) works the same way for both models without double-counting. */
function derivedAssetPositions() {
  return data.assets.map(a => {
    const s = assetStats(a.id);
    return { id: 'asset_' + a.id, brokerId: null, ticker: a.ticker, name: a.name, assetType: a.assetType, quantity: s.quantity, avgPrice: s.avgPrice || 0, currentPrice: a.currentPrice, manualPrice: a.manualPrice, currency: a.priceCurrency, logo: a.logo, assetRef: a.id };
  }).filter(p => p.quantity > 0);
}

/* Non-crypto holdings (Stocks/ETFs/Gold/...) plus one synthetic "position" per
   crypto asset (derived live from its purchase lots) so every total in the app
   (net worth, portfolio value, asset-type breakdown) accounts for crypto without
   double-counting or needing crypto-specific code at every call site. */
function allInvestmentPositions() { return derivedAssetPositions().concat(derivedCryptoPositions()); }

// Each broker's uninvested cash carries its own cashCurrency — same mixed-currency summing bug
// as accounts/positions/transactions, fixed the same way (convert each to EUR before adding).
function totalBrokerCash() { return data.brokers.reduce((s, b) => s + (brokerCashCountedInBank(b) ? 0 : toEUR(brokerCash(b), brokerCashCurrency(b))), 0); }
/* ---- A bank account and a broker with the same name are one pot of cash ----
   (e.g. Trade Republic, which is both.) The bank account's balance — not its pockets — IS that
   broker's cash: both pages read the same number, changing either one changes it, and the
   Accounts page wins if they ever disagreed. It counts once in net worth: under Bank when the
   account is included in totals, otherwise under the broker. Names match like transaction
   names do (case, accents, spaces and punctuation ignored). */
function linkedAccountForBroker(b) {
  const k = b && txNameKey(b.name);
  return k ? data.accounts.find(a => txNameKey(a.name) === k) || null : null;
}
function linkedBrokerForAccount(a) {
  const k = a && txNameKey(a.name);
  return k ? data.brokers.find(b => txNameKey(b.name) === k) || null : null;
}
function brokerCash(b) { const a = linkedAccountForBroker(b); return a ? (+a.balance || 0) : (+b.cashBalance || 0); }
function brokerCashCurrency(b) { const a = linkedAccountForBroker(b); return a ? a.currency : (b.cashCurrency || 'EUR'); }
function brokerCashCountedInBank(b) { const a = linkedAccountForBroker(b); return !!(a && a.visibleInTotals); }
function setBrokerCash(b, v) {
  const a = linkedAccountForBroker(b);
  if (a) a.balance = v;
  b.cashBalance = v;
}
/* Keeps the stored broker cash identical to its account's balance, so backups and exports
   show the same number the app does. Run on every save. */
function mirrorLinkedBrokerCash() {
  (data.brokers || []).forEach(b => {
    const a = linkedAccountForBroker(b);
    if (a) { b.cashBalance = +a.balance || 0; b.cashCurrency = a.currency; }
  });
}
function investedTotal() { return allInvestmentPositions().reduce((s, p) => s + positionCost(p), 0); }
// Total value includes uninvested broker/exchange cash (it's real money sitting there); P&L
// doesn't, since cash has no cost basis — including it there would inflate P&L by the balance.
function portfolioValue() { return allInvestmentPositions().reduce((s, p) => s + positionValue(p), 0) + totalBrokerCash() + totalCryptoExchangeCash(); }
function portfolioPL() { return (portfolioValue() - totalBrokerCash() - totalCryptoExchangeCash()) - investedTotal(); }
function portfolioPLPct() { const inv = investedTotal(); return inv ? (portfolioPL() / inv * 100) : 0; }
// Debts you added by hand (Wealth → Liabilities) are taken off. The bank loan isn't: the money
// borrowed is invested apart and isn't yours, so neither the loan nor what it bought counts here.
function manualLiabilitiesTotal() { return (data.liabilities || []).reduce((s, l) => s + toEUR(typeof debtNow === 'function' ? debtNow(l) : +l.amount || 0, l.currency || 'EUR'), 0); }
/* Things you own (things.js: a car, a computer) count too, losing value each day. */
function netWorthTotal() { return bankTotal() + portfolioValue() - manualLiabilitiesTotal() + (typeof thingsTotal === 'function' ? thingsTotal() : 0); }

/* Per-broker rows are entry-level (not asset-level): each row shows just that broker's own
   quantity/price for a ticker, so the broker sub-portfolio view reflects what's actually held
   there rather than the ticker's total across every broker. */
function positionsByBroker(brokerId) {
  return data.assetEntries.filter(e => e.broker === brokerId).map(e => {
    const asset = assetById(e.assetId);
    if (!asset) return null;
    return { id: e.id, brokerId, ticker: asset.ticker, name: asset.name, assetType: asset.assetType, quantity: e.quantity, avgPrice: e.price, currentPrice: asset.currentPrice, manualPrice: asset.manualPrice, currency: e.currency, logo: asset.logo, entryRef: e.id, assetRef: asset.id };
  }).filter(Boolean);
}
function brokerValue(brokerId) {
  const b = brokerById(brokerId) || {};
  // Cash already counted under Bank isn't repeated in investment totals.
  const cash = b.id && !brokerCashCountedInBank(b) ? toEUR(brokerCash(b), brokerCashCurrency(b)) : 0;
  return positionsByBroker(brokerId).reduce((s, p) => s + positionValue(p), 0) + cash;
}
function positionsByAssetType(type) { return allInvestmentPositions().filter(p => p.assetType === type); }

/* Item 10: the Dashboard's "By broker" view should represent every holding, including crypto
   exchanges — not just Stocks/ETFs brokers. Crypto lots/snapshots store their exchange as a
   free-text name (there's no brokerId FK for them, unlike stock brokers), so this merges by
   name: an exchange that happens to share a name with a registered broker (e.g. you also added
   "Binance" as a broker) is folded into that broker's total instead of listed twice. */
function cryptoBrokerNames() {
  const names = new Set();
  data.cryptoLots.forEach(l => { if (l.broker) names.add(l.broker); });
  data.cryptoAssets.forEach(c => (c.snapshots || []).forEach(r => { if (r.broker) names.add(r.broker); }));
  (data.cryptoExchangeCash || []).forEach(c => { if (c.exchange) names.add(c.exchange); });
  return Array.from(names);
}
function cryptoExchangeCashFor(name) {
  const key = name.trim().toLowerCase();
  return data.cryptoExchangeCash.find(c => (c.exchange || '').trim().toLowerCase() === key);
}
function cryptoExchangeCashValueEUR(name) {
  const entry = cryptoExchangeCashFor(name);
  return entry ? txEUR(entry) : 0;
}
// Same "uninvested cash counts toward value/net worth, never toward P&L" rule as broker cash.
function totalCryptoExchangeCash() { return (data.cryptoExchangeCash || []).reduce((s, c) => s + toEUR(c.amount, c.currency), 0); }
function cryptoValueForBrokerName(name) {
  const key = name.trim().toLowerCase();
  let total = 0;
  data.cryptoAssets.forEach(c => {
    const price = cryptoMarketPrice(c.symbol, 'EUR') || 0;
    if (c.mode === 'snapshot') {
      (c.snapshots || []).forEach(r => { if ((r.broker || '').trim().toLowerCase() === key) total += r.quantity * price; });
    } else {
      data.cryptoLots.filter(l => l.symbol === c.symbol && (l.broker || '').trim().toLowerCase() === key).forEach(l => total += l.quantity * price);
    }
  });
  return total + cryptoExchangeCashValueEUR(name);
}
/* Per-coin breakdown at one exchange — the crypto equivalent of positionsByBroker(), needed
   because a coin's snapshot/lot rows (not a single asset-level record) are what actually carry
   the exchange name, and one coin can be split across several exchanges at once. */
/* Same position shape as derivedCryptoPositions() (id, brokerId, ticker, name, logo, assetType,
   quantity, avgPrice, currentPrice, manualPrice, currency, cryptoRef) so this per-exchange
   breakdown can be rendered with positionRowHtml() — the exact same row component the Stocks &
   ETFs Brokers card uses — giving crypto exchanges the identical look (avg vs. now price, value,
   gain/loss %, edit/refresh/delete) instead of a simplified bespoke row. avgPrice is blended
   just from this exchange's own rows (mirroring cryptoAssetStats' EUR/USD blending), not the
   coin's overall average across every exchange. */
function cryptoHoldingsAtExchange(name) {
  const key = name.trim().toLowerCase();
  const rate = eurUsd();
  const rows = [];
  data.cryptoAssets.forEach(c => {
    const price = cryptoMarketPrice(c.symbol, 'EUR') || 0;
    const matches = c.mode === 'snapshot'
      ? (c.snapshots || []).filter(r => (r.broker || '').trim().toLowerCase() === key)
      : data.cryptoLots.filter(l => l.symbol === c.symbol && (l.broker || '').trim().toLowerCase() === key);
    let qty = 0, investedEUR = 0, investedUSD = 0;
    matches.forEach(r => {
      qty += r.quantity;
      const paid = r.amountPaid != null ? r.amountPaid : r.quantity * r.price;
      if (r.currency === 'USD') investedUSD += paid; else investedEUR += paid;
    });
    if (qty > 0) {
      const blendedCostEUR = investedEUR + investedUSD / rate;
      rows.push({
        id: 'cryptoexch_' + c.symbol, brokerId: null, ticker: c.symbol, name: c.name, logo: c.logo,
        assetType: 'Crypto', quantity: qty, avgPrice: qty ? blendedCostEUR / qty : 0,
        currentPrice: price, manualPrice: null, currency: 'EUR', cryptoRef: c.symbol,
      });
    }
  });
  return rows.sort((a, b) => positionValue(b) - positionValue(a));
}
function toggleCryptoExchangeExpand(name) { ui.openCryptoExchange = ui.openCryptoExchange === name ? null : name; render(); }
function deleteCryptoExchange(name) {
  const holdings = cryptoHoldingsAtExchange(name);
  if (!confirm(`Remove all crypto holdings at ${name} (${holdings.length} coin${holdings.length !== 1 ? 's' : ''})? You can undo for 10 seconds.`)) return;
  const key = name.trim().toLowerCase();
  data.cryptoAssets.forEach(c => { if (c.snapshots) c.snapshots = c.snapshots.filter(r => (r.broker || '').trim().toLowerCase() !== key); });
  data.cryptoLots = data.cryptoLots.filter(l => (l.broker || '').trim().toLowerCase() !== key);
  save(); render();
}
function saveEurUsdRateInline() {
  const el = document.getElementById('eurusd-rate-input');
  if (!el) return;
  ui.eurUsdRateEditOpen = false;
  setEurUsdRateManual(el.value);
}
function dashboardBrokerBreakdown() {
  const cryptoNames = cryptoBrokerNames();
  const stockRows = data.brokers.map(b => {
    const matchingCrypto = cryptoNames.find(n => n.trim().toLowerCase() === b.name.trim().toLowerCase());
    return { name: b.name, logo: b.logo, value: brokerValue(b.id) + (matchingCrypto ? cryptoValueForBrokerName(matchingCrypto) : 0) };
  });
  const stockNamesLower = new Set(data.brokers.map(b => b.name.trim().toLowerCase()));
  const cryptoOnlyRows = cryptoNames.filter(n => !stockNamesLower.has(n.trim().toLowerCase()))
    .map(n => ({ name: n, logo: cryptoBrokerLogo(n), value: cryptoValueForBrokerName(n) }));
  return stockRows.concat(cryptoOnlyRows).filter(x => x.value > 0).sort((a, b) => b.value - a.value);
}

// A few well-known exchanges whose logo is already bundled in assets/logos, for when a crypto
// lot/snapshot's free-text broker name isn't also a registered Stocks/ETFs broker.
const COMMON_EXCHANGE_LOGOS = {
  binance: 'assets/logos/Binance.png',
  coinbase: 'assets/logos/Coinbase.png',
  bitstack: 'assets/logos/Bitstack.png',
};
/* Crypto lots/snapshots store their exchange as free text, not a broker-record FK — so looking
   up a logo for one means: reuse a registered broker's logo if the names match (you also added
   that exchange as a broker), else fall back to the small built-in map above for exchanges we
   already ship a logo for. Never fabricates one — anything else just falls back to the usual
   neutral bank-icon placeholder wherever this is rendered. */
function cryptoBrokerLogo(name) {
  if (!name) return '';
  const key = name.trim().toLowerCase();
  if (!key) return '';
  if (data.exchangeLogos && data.exchangeLogos[key]) return data.exchangeLogos[key];   // set in the exchange's Edit form
  const matchingBroker = data.brokers.find(b => b.name.trim().toLowerCase() === key);
  if (matchingBroker && matchingBroker.logo) return matchingBroker.logo;
  return COMMON_EXCHANGE_LOGOS[key] || builtinLogoFor(name);
}
/* Live path: swaps the small logo icon next to a broker/exchange text field as the user types,
   without a full render() (which would drop focus mid-typing) — same pattern already used for
   the row's other fields (onSnapRowInput/onLotInput). */
function updateCryptoBrokerLogoPreview(elId, name) {
  const el = document.getElementById(elId);
  if (el) el.innerHTML = logoImg(cryptoBrokerLogo(name), 20);
}

/* ===================== Crypto (purchase-lot model) ===================== */
function lotsFor(symbol) { return data.cryptoLots.filter(l => l.symbol === symbol); }
function cryptoAssetBySymbol(symbol) { return data.cryptoAssets.find(c => c.symbol === symbol); }

/* Resolves the current market price for a coin, in whichever currency is asked for.
   Never fabricated: manual override (if set) wins, otherwise the live-fetched price;
   if neither is available yet, returns null so the UI can say so instead of showing 0. */
function cryptoMarketPrice(symbol, currency) {
  const a = cryptoAssetBySymbol(symbol);
  if (!a) return null;
  const rate = eurUsd();
  if (a.manualPrice != null) {
    if (a.manualPriceCurrency === currency) return a.manualPrice;
    return currency === 'USD' ? a.manualPrice * rate : a.manualPrice / rate;
  }
  if (currency === 'USD') return a.currentPriceUSD != null ? a.currentPriceUSD : (a.currentPriceEUR != null ? a.currentPriceEUR * rate : null);
  return a.currentPriceEUR != null ? a.currentPriceEUR : (a.currentPriceUSD != null ? a.currentPriceUSD / rate : null);
}
function cryptoHasPrice(symbol) { return cryptoMarketPrice(symbol, 'EUR') != null; }
function cryptoPriceIsManual(symbol) { const a = cryptoAssetBySymbol(symbol); return a ? a.manualPrice != null : false; }

function cryptoAssetStats(symbol) {
  const asset = cryptoAssetBySymbol(symbol);
  const rate = eurUsd();
  let lots = [], snapshots = [], quantity, qtyEUR, qtyUSD, investedEUR, investedUSD, avgPriceEUR, avgPriceUSD;

  if (asset && asset.mode === 'snapshot') {
    snapshots = asset.snapshots || [];
    const eurRows = snapshots.filter(r => r.currency === 'EUR');
    const usdRows = snapshots.filter(r => r.currency === 'USD');
    qtyEUR = eurRows.reduce((s, r) => s + r.quantity, 0);
    qtyUSD = usdRows.reduce((s, r) => s + r.quantity, 0);
    investedEUR = eurRows.reduce((s, r) => s + r.quantity * r.price, 0);
    investedUSD = usdRows.reduce((s, r) => s + r.quantity * r.price, 0);
    quantity = qtyEUR + qtyUSD;
    avgPriceEUR = qtyEUR ? investedEUR / qtyEUR : null;
    avgPriceUSD = qtyUSD ? investedUSD / qtyUSD : null;
  } else {
    lots = lotsFor(symbol);
    const eurLots = lots.filter(l => l.currency === 'EUR');
    const usdLots = lots.filter(l => l.currency === 'USD');
    qtyEUR = eurLots.reduce((s, l) => s + l.quantity, 0);
    qtyUSD = usdLots.reduce((s, l) => s + l.quantity, 0);
    investedEUR = eurLots.reduce((s, l) => s + l.amountPaid, 0);
    investedUSD = usdLots.reduce((s, l) => s + l.amountPaid, 0);
    quantity = qtyEUR + qtyUSD;
    avgPriceEUR = qtyEUR ? investedEUR / qtyEUR : null;
    avgPriceUSD = qtyUSD ? investedUSD / qtyUSD : null;
  }

  // investedEUR/investedUSD above only total the rows *denominated* in that currency — useful
  // on their own, but showing them as "Invested EUR" / "Invested USD" is misleading for an
  // asset held entirely in the other currency (e.g. an all-USD coin showed "€0.00 · —" here,
  // even though it has a real EUR-equivalent cost basis). blendedCost{EUR,USD} are the true
  // fully-converted totals — the whole cost basis, expressed in each currency — and are what
  // the UI should actually display, matching what P&L is computed from below.
  const blendedCostEUR = investedEUR + investedUSD / rate;
  const blendedCostUSD = investedUSD + investedEUR * rate;
  const blendedAvgPriceEUR = quantity ? blendedCostEUR / quantity : null;
  const blendedAvgPriceUSD = quantity ? blendedCostUSD / quantity : null;

  const marketPriceEUR = cryptoMarketPrice(symbol, 'EUR') || 0;
  const marketValueEUR = quantity * marketPriceEUR;
  const plEUR = marketValueEUR - blendedCostEUR;
  const plPct = blendedCostEUR ? (plEUR / blendedCostEUR * 100) : 0;

  return { symbol, lots, snapshots, quantity, qtyEUR, qtyUSD, investedEUR, investedUSD, avgPriceEUR, avgPriceUSD, blendedCostEUR, blendedCostUSD, blendedAvgPriceEUR, blendedAvgPriceUSD, marketPriceEUR, marketValueEUR, plEUR, plPct, hasPrice: cryptoHasPrice(symbol) };
}

/* Same shape as derivedAssetPositions() (see below) — including cryptoRef, the crypto
   equivalent of assetRef — so crypto coins can be rendered with the exact same row component
   (positionRowHtml) as Stocks/ETFs/other assets instead of a bespoke layout. */
function derivedCryptoPositions() {
  return data.cryptoAssets.map(c => cryptoAssetStats(c.symbol)).filter(s => s.quantity > 0).map(s => {
    const a = cryptoAssetBySymbol(s.symbol) || {};
    return {
      id: 'crypto_' + s.symbol, brokerId: null, ticker: s.symbol, name: a.name || s.symbol, logo: a.logo,
      assetType: 'Crypto', quantity: s.quantity, avgPrice: s.blendedAvgPriceEUR || 0, currentPrice: s.marketPriceEUR, manualPrice: null, currency: 'EUR',
      cryptoRef: s.symbol,
    };
  });
}

/* Holdings whose market price can be overridden, spanning both the classic
   position model and crypto assets — used by Manual Prices and Asset List Export. */
function allPriceableHoldings() {
  const positions = data.assets.map(a => ({
    kind: 'asset', key: a.id, ticker: a.ticker, name: a.name, assetType: a.assetType, currency: a.priceCurrency, logo: a.logo,
    livePrice: a.currentPrice, manualPrice: a.manualPrice,
    // Sort key only (never displayed raw) — must be EUR-converted since it's compared directly
    // against crypto's already-EUR value below; otherwise a USD asset's raw dollar figure would
    // be sorted as if it were the same-magnitude euro figure.
    value: toEUR(assetStats(a.id).value, a.priceCurrency),
    setManual: v => { a.manualPrice = v; },
  }));
  const crypto = data.cryptoAssets.map(c => ({
    kind: 'crypto', key: c.symbol, ticker: c.symbol, name: c.name, assetType: 'Crypto', currency: 'EUR', logo: c.logo,
    livePrice: c.currentPriceEUR != null ? c.currentPriceEUR : cryptoMarketPrice(c.symbol, 'EUR'), manualPrice: c.manualPrice != null ? cryptoMarketPrice(c.symbol, 'EUR') : null,
    value: cryptoAssetStats(c.symbol).marketValueEUR,
    setManual: v => { c.manualPrice = v; c.manualPriceCurrency = 'EUR'; },
  }));
  return positions.concat(crypto).sort((a, b) => b.value - a.value);
}

/* 'YYYY-MM' of a transaction (read from the text, no date maths: this runs for every transaction
   of every month drawn). A recurring payment that came a few days early counts for the month it
   was planned for (t.forMonth, 22 Dec 2026, the user's choice): its balance still moves on its day. */
const TX_YM_RE = /^\d{4}-\d{2}$/;
function txMonthKey(t) {
  if (t.forMonth && TX_YM_RE.test(t.forMonth)) return t.forMonth;
  const s = String(t.date || '');
  if (s.length >= 7 && s[4] === '-') return s.slice(0, 7);
  const d = ymdToDate(s);
  return isNaN(d) ? '' : d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
}
/* During one redraw only (render() sets it, then clears it): every month's transactions, sorted
   into months once, so a page that draws many months doesn't read every transaction each time. */
/* The date a transaction counts on in Budget's totals: its own, or the 1st of the month it was planned for. */
function txBudgetDate(t) {
  const d = String(t.date || ''), k = t.forMonth;
  return k && TX_YM_RE.test(k) && k !== d.slice(0, 7) ? k + '-01' : d;
}
let monthTxIndex = null;
function monthTransactions(monthDate) {
  const key = monthDate.getFullYear() + '-' + String(monthDate.getMonth() + 1).padStart(2, '0');
  // A recurring entry only shows from its day on (see runRecurring) — even one typed in ahead.
  const today = todayYmd();
  const all = data.budgetTransactions;
  const shown = t => !(t.nature === 'Fixed' && t.date > today);
  if (monthTxIndex) {
    if (monthTxIndex.all !== all || monthTxIndex.n !== all.length || monthTxIndex.today !== today) {
      const by = new Map();
      all.forEach(t => { if (!shown(t)) return; const k = txMonthKey(t); const l = by.get(k); if (l) l.push(t); else by.set(k, [t]); });
      Object.assign(monthTxIndex, { all, n: all.length, today, by });
    }
    return (monthTxIndex.by.get(key) || []).slice();
  }
  return all.filter(t => shown(t) && txMonthKey(t) === key);
}
// Each transaction can carry its own currency (t.currency) — same mixed-currency summing bug
// as accounts/positions applies here too, so each amount is converted to EUR before totaling.
function monthIncome(monthDate) { return monthTransactions(monthDate).filter(t => t.type === 'income').reduce((s, t) => s + txEUR(t), 0); }
function monthExpenses(monthDate) { return monthTransactions(monthDate).filter(t => t.type === 'expense').reduce((s, t) => s + txEUR(t), 0); }

function categoryById(kind, id) { return (data.categories[kind] || []).find(c => c.id === id); }
function paymentMethodById(id) { return data.paymentMethods.find(p => p.id === id); }
function brokerById(id) { return data.brokers.find(b => b.id === id); }
function accountById(id) { return data.accounts.find(a => a.id === id); }

/* ===================== SVG chart helpers ===================== */
function svgDonut(segments, opts) {
  opts = opts || {};
  const size = opts.size || 160, stroke = opts.stroke || 20;
  const r = (size - stroke) / 2, c = size / 2;
  const circumference = 2 * Math.PI * r;
  const total = segments.reduce((s, x) => s + x.value, 0) || 1;
  let offset = 0;
  // opts.animate: the ring fills in one continuous clockwise sweep — each segment grows from its
  // own start (dashoffset dash → 0, with a gap longer than the ring so nothing repeats), starting
  // exactly when the previous one finishes.
  const sweepMs = opts.sweepMs || 900;
  // A 2px gap of the card's colour between slices, so two colours never touch.
  const sep = segments.filter(s => s.value > 0).length > 1 ? 2 : 0;
  const arcs = segments.filter(s => s.value > 0).map(seg => {
    const frac = seg.value / total;
    const dash = Math.max(0.5, frac * circumference - sep);
    const gap = circumference - dash;
    const rotation = (offset / total) * 360 - 90;
    const startFrac = offset / total;
    offset += seg.value;
    const anim = opts.animate
      ? ` class="donut-seg-anim" style="--seg-off:${dash};animation-duration:${Math.max(40, frac * sweepMs)}ms;animation-delay:${startFrac * sweepMs}ms;"`
      : '';
    const cat = 'id' in seg ? ` data-cat="${escHtml(seg.id || '')}"` : '';
    return `<circle${cat} cx="${c}" cy="${c}" r="${r}" fill="none" stroke="${seg.color}" stroke-width="${stroke}"
      stroke-dasharray="${opts.animate ? `${dash} ${circumference}` : `${dash} ${gap}`}" transform="rotate(${rotation} ${c} ${c})" stroke-linecap="butt"${anim}/>`;
  }).join('');
  return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"${opts.animate ? ' class="donut-anim"' : ''}>${arcs}</svg>`;
}

/* Line chart used by "Spending trend" (Budget) and "Portfolio Performance" (Dashboard).
   Drawn in black (the page's text color) with a soft fill, a value scale on the left gridlines,
   first/last labels underneath, a marker on the latest point, and the exact date + value wherever
   you hover or touch. The SVG stretches to the card's width; strokes use non-scaling-stroke so
   the line stays evenly thin instead of distorting, and the round markers are HTML so they stay
   round. points: [{x, value, label}]. opts: {h, xMin, xMax, zeroBase, compare: [{x, value}],
   compareLabel, valueSuffix}. */
window.__lineCharts = window.__lineCharts || {};
function niceStep(range) {
  const raw = range / 4 || 1;
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const f = raw / mag;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * mag;
}
/* Monotone cubic (Fritsch–Carlson): smooth, but never overshoots — a running total never appears
   to dip, and a peak is drawn exactly where the real value is. */
function monotonePath(pts) {
  const n = pts.length;
  if (n < 2) return '';
  if (n === 2) return `M${pts[0][0]},${pts[0][1]}L${pts[1][0]},${pts[1][1]}`;
  const dx = [], dy = [], m = [];
  for (let i = 0; i < n - 1; i++) { dx[i] = pts[i + 1][0] - pts[i][0]; dy[i] = (pts[i + 1][1] - pts[i][1]) / (dx[i] || 1); }
  m[0] = dy[0]; m[n - 1] = dy[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = dy[i - 1] * dy[i] <= 0 ? 0 : (dy[i - 1] + dy[i]) / 2;
  for (let i = 0; i < n - 1; i++) {
    if (dy[i] === 0) { m[i] = 0; m[i + 1] = 0; continue; }
    const a = m[i] / dy[i], b = m[i + 1] / dy[i], s = a * a + b * b;
    if (s > 9) { const t = 3 / Math.sqrt(s); m[i] = t * a * dy[i]; m[i + 1] = t * b * dy[i]; }
  }
  let d = `M${pts[0][0].toFixed(2)},${pts[0][1].toFixed(2)}`;
  for (let i = 0; i < n - 1; i++) {
    const h = dx[i] / 3;
    d += `C${(pts[i][0] + h).toFixed(2)},${(pts[i][1] + m[i] * h).toFixed(2)} ${(pts[i + 1][0] - h).toFixed(2)},${(pts[i + 1][1] - m[i + 1] * h).toFixed(2)} ${pts[i + 1][0].toFixed(2)},${pts[i + 1][1].toFixed(2)}`;
  }
  return d;
}
/* Short amounts for the chart scale: no cents, thousands as "k" from 10k up. */
function fmtAxisMoney(v) {
  if (privacyOn()) return '•••';
  const sym = CURRENCY_SYMBOL[data.settings.defaultCurrency] || data.settings.defaultCurrency;
  const a = Math.abs(v);
  const body = a >= 10000 ? (+(a / 1000).toFixed(a >= 100000 ? 0 : 1)).toLocaleString('en-IE') + 'k' : Math.round(a).toLocaleString('en-IE');
  return (v < 0 ? '-' : '') + sym + body;
}
function lineChartHtml(points, opts) {
  opts = opts || {};
  const H = opts.h || 120;
  const plotH = H - 18;            // room for the x labels underneath, inside the same height
  const padT = 8, padB = 6;
  const W = 1000;                  // viewBox width; stretched to the card
  const compare = opts.compare || [];
  const xs = points.map(p => p.x).concat(compare.map(p => p.x));
  const xMin = opts.xMin != null ? opts.xMin : Math.min(...xs);
  const xMax = opts.xMax != null ? opts.xMax : Math.max(...xs);
  const vals = points.map(p => p.value).concat(compare.map(p => p.value));
  let lo = Math.min(...vals), hi = Math.max(...vals);
  if (opts.zeroBase) lo = Math.min(0, lo);
  if (hi === lo) { hi += Math.abs(hi) * 0.05 || 1; lo -= opts.zeroBase ? 0 : (Math.abs(lo) * 0.05 || 1); }
  const step = niceStep(hi - lo);
  lo = Math.floor(lo / step) * step;
  hi = Math.ceil(hi / step) * step;
  const ticks = [];
  for (let v = lo; v <= hi + step / 2; v += step) ticks.push(v);
  const fx = x => (xMax === xMin ? 0.5 : (x - xMin) / (xMax - xMin));
  const fy = v => padT + (1 - (v - lo) / (hi - lo)) * (plotH - padT - padB);
  const main = points.map(p => [fx(p.x) * W, fy(p.value)]);
  const cmp = compare.map(p => [fx(p.x) * W, fy(p.value)]);
  const line = monotonePath(main);
  const area = line + `L${main[main.length - 1][0].toFixed(2)},${plotH - padB}L${main[0][0].toFixed(2)},${plotH - padB}Z`;
  const id = 'lc' + Math.random().toString(36).slice(2, 8);
  window.__lineCharts[id] = { points, fx, fy, compare, compareLabel: opts.compareLabel || '', suffix: opts.valueSuffix || '' };
  const last = points[points.length - 1];
  return `
  <div class="lc" style="height:${H}px;">
    ${ticks.map(v => `<span class="lc-y" style="top:${(fy(v) - 6).toFixed(1)}px;">${fmtAxisMoney(v)}</span>`).join('')}
    <div class="lc-plot" id="${id}" onpointermove="lineChartHover(event,'${id}')" onpointerdown="lineChartHover(event,'${id}')" onpointerleave="lineChartHover(null,'${id}')">
    <svg class="lc-svg" width="100%" height="${plotH}" viewBox="0 0 ${W} ${plotH}" preserveAspectRatio="none" aria-hidden="true">
      <defs><linearGradient id="${id}-g" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="currentColor" stop-opacity="0.10"/>
        <stop offset="100%" stop-color="currentColor" stop-opacity="0"/>
      </linearGradient></defs>
      ${ticks.map(v => `<line x1="0" x2="${W}" y1="${fy(v).toFixed(2)}" y2="${fy(v).toFixed(2)}" stroke="currentColor" stroke-opacity="0.08" vector-effect="non-scaling-stroke"/>`).join('')}
      <path d="${area}" fill="url(#${id}-g)"/>
      ${cmp.length > 1 ? `<path d="${monotonePath(cmp)}" fill="none" stroke="currentColor" stroke-opacity="0.3" stroke-width="1.25" stroke-dasharray="4 4" vector-effect="non-scaling-stroke"/>` : ''}
      <path d="${line}" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/>
    </svg>
    <span class="lc-dot" style="left:${(fx(last.x) * 100).toFixed(3)}%;top:${fy(last.value).toFixed(1)}px;"></span>
    <span class="lc-cross" style="display:none;height:${plotH - padB}px;"></span>
    <span class="lc-dot lc-hdot" style="display:none;"></span>
    <div class="lc-tip" style="display:none;"></div>
    <div class="lc-x"><span>${escHtml(points[0].label)}</span><span>${escHtml(opts.endLabel || last.label)}</span></div>
    </div>
  </div>`;
}
function lineChartHover(ev, id) {
  const root = document.getElementById(id), c = window.__lineCharts[id];
  if (!root || !c) return;
  const cross = root.querySelector('.lc-cross'), dot = root.querySelector('.lc-hdot'), tip = root.querySelector('.lc-tip');
  if (!ev) { cross.style.display = dot.style.display = tip.style.display = 'none'; return; }
  const rect = root.getBoundingClientRect();
  const frac = Math.min(1, Math.max(0, (ev.clientX - rect.left) / rect.width));
  let best = c.points[0];
  c.points.forEach(p => { if (Math.abs(c.fx(p.x) - frac) < Math.abs(c.fx(best.x) - frac)) best = p; });
  const left = c.fx(best.x) * rect.width, top = c.fy(best.value);
  cross.style.display = dot.style.display = tip.style.display = 'block';
  cross.style.left = left + 'px';
  dot.style.left = left + 'px'; dot.style.top = top + 'px';
  const cmp = c.compare.length ? c.compare.reduce((a, p) => Math.abs(p.x - best.x) < Math.abs(a.x - best.x) ? p : a, c.compare[0]) : null;
  tip.innerHTML = `<div class="lc-tip-l">${escHtml(best.label)}</div><div class="lc-tip-v">${fmtMoney(best.value)}${c.suffix}</div>${cmp && c.compareLabel ? `<div class="lc-tip-c">${escHtml(c.compareLabel)}: ${fmtMoney(cmp.value)}</div>` : ''}`;
  const tw = tip.offsetWidth;
  tip.style.left = Math.min(rect.width - tw, Math.max(0, left - tw / 2)) + 'px';
}

/* ===================== Root render ===================== */
/* Wraps the actual render in a try/catch so a bug anywhere in a page renderer (today's or a
   future one) shows a recoverable screen instead of a blank/stuck page — your data in
   localStorage (and Supabase, if connected) is untouched either way, since rendering never
   writes anything back; this only guards against a display crash, not a data-loss one. */
/* For updates that arrive by themselves (prices, exchange rates…): never redraw while you're typing
   or a window is open — a redraw rebuilds the form and loses what you typed. The update is shown
   as soon as you close the window or leave the field. */
/* Smoothness (overhaul, 19 Dec 2026): several updates arriving together (prices, rates, sync…)
   make one redraw in the next frame, and none while the page is scrolling (it waits until the
   scroll stops), so a redraw never lands mid-scroll. */
// Only the page's own scroll counts (a strip or a ticker scrolling sideways doesn't), and it never
// waits more than 1.2 s.
let renderIdleQueued = false, lastScrollAt = 0;
addEventListener('scroll', () => { lastScrollAt = performance.now(); }, { passive: true }); // a clock that always runs
function renderWhenIdle() {
  if (typeof syncUserIsEditing === 'function' && syncUserIsEditing()) { ui.renderDeferred = true; return; }
  if (renderIdleQueued) return;
  renderIdleQueued = true;
  const since = performance.now();
  const go = () => {
    if (performance.now() - lastScrollAt < 300 && performance.now() - since < 1200) { setTimeout(go, 150); return; }
    renderIdleQueued = false;
    if (typeof syncUserIsEditing === 'function' && syncUserIsEditing()) { ui.renderDeferred = true; return; }
    render();
  };
  requestAnimationFrame(go);
}
document.addEventListener('focusout', () => setTimeout(() => {
  if (ui.renderDeferred && !syncUserIsEditing()) render();
}, 0));
/* Phone keyboard: the window (a sheet at the bottom) follows the part of the screen the keyboard
   leaves visible, instead of being pushed around by it, and the page behind stays still. */
function syncVisualViewport() {
  const vv = window.visualViewport, root = document.documentElement;
  if (!vv) return;
  root.style.setProperty('--vv-h', vv.height + 'px');
  root.style.setProperty('--vv-top', vv.offsetTop + 'px');
}
let vvQueued = false;
const vvSoon = () => { if (vvQueued) return; vvQueued = true; requestAnimationFrame(() => { vvQueued = false; syncVisualViewport(); }); };
if (window.visualViewport) { visualViewport.addEventListener('resize', vvSoon, { passive: true }); visualViewport.addEventListener('scroll', vvSoon, { passive: true }); syncVisualViewport(); }
/* A redraw rebuilds the whole screen. So that it never throws you back to the top, it keeps
   where you were: the page's scroll, the scroll inside a window or a list, and the field you were
   typing in (with the cursor), as long as you're still on the same page and window. A page change
   or a newly opened window starts at its top as before. */
const scrollKeyOf = el => el.tagName + '.' + (String(el.className && el.className.baseVal != null ? el.className.baseVal : el.className).trim().split(/\s+/)[0] || '');
const focusKeyOf = el => [el.tagName, el.id, el.getAttribute('name'), el.getAttribute('aria-label'), el.getAttribute('placeholder'), el.getAttribute('type')].join('|');
let renderedWhere = null; // the page and window last drawn: ui.page has already changed when a redraw starts
/* The page, and on Budget the view opened from its dashboard (a new view starts at its top too). */
const pageKey = () => ui.page + (ui.page === 'budget' ? ':' + (ui.budgetTab || 'transactions') : '');
const whereNow = () => { const p = ui.modal && ui.modal.payload; return pageKey() + '|' + (ui.modal ? ui.modal.type + ':' + (p && typeof p === 'object' ? p.id || p.txId || p.goalId || p.title || '' : '') : ''); };
function renderKeep(app) {
  if (!app) return null;
  const where = renderedWhere;
  const scrolled = [], seen = {};
  app.querySelectorAll('*').forEach(el => {
    if (el.scrollTop === 0 && el.scrollLeft === 0) return;
    const k = scrollKeyOf(el), n = seen[k] = (seen[k] || 0) + 1;
    scrolled.push({ k, n, top: el.scrollTop, left: el.scrollLeft });
  });
  let focus = null;
  const act = document.activeElement;
  if (act && act !== document.body && app.contains(act) && /^(INPUT|TEXTAREA|SELECT|BUTTON)$/.test(act.tagName) && (act.tagName !== 'BUTTON' || act.id || act.getAttribute('aria-label'))) {
    const k = focusKeyOf(act), same = Array.from(app.querySelectorAll(act.tagName)).filter(x => focusKeyOf(x) === k);
    let sel = null;
    try { if (typeof act.selectionStart === 'number') sel = [act.selectionStart, act.selectionEnd]; } catch (e) { /* number inputs have no cursor */ }
    focus = { tag: act.tagName, k, i: same.indexOf(act), sel };
  }
  return { where, x: window.scrollX, y: window.scrollY, scrolled, focus };
}
function renderRestore(app, kept) {
  const now = whereNow();
  const was = renderedWhere;
  renderedWhere = now;
  if (!app || !kept || !was) return;
  if (was.split('|')[0] !== now.split('|')[0]) { window.scrollTo(0, 0); return; } // another page (or Budget view) starts at its top
  if (kept.where !== now) return;
  if (kept.scrolled.length) {
    const seen = {};
    app.querySelectorAll('*').forEach(el => {
      const k = scrollKeyOf(el); if (!kept.scrolled.some(s => s.k === k)) return;
      const n = seen[k] = (seen[k] || 0) + 1, s = kept.scrolled.find(x => x.k === k && x.n === n);
      if (s) { el.scrollTop = s.top; el.scrollLeft = s.left; }
    });
  }
  if (kept.focus && (!document.activeElement || document.activeElement === document.body)) {
    const f = kept.focus, el = Array.from(app.querySelectorAll(f.tag)).filter(x => focusKeyOf(x) === f.k)[f.i];
    if (el) {
      try { el.focus({ preventScroll: true }); } catch (e) { el.focus(); }
      if (f.sel) { try { el.setSelectionRange(f.sel[0], f.sel[1]); } catch (e) { /* not a text field */ } }
    }
  }
  if (window.scrollY !== kept.y || window.scrollX !== kept.x) window.scrollTo(kept.x, kept.y);
}
/* Leaving a text field (its change) as you tap something else used to redraw the screen under
   your finger: the tap landed on nothing and was lost, and the next field never got the focus. A
   redraw asked for by a text field's change now waits until the tap is over (the tap lands
   first), or, from the keyboard, until the focus has moved on. */
let pointerDownAt = 0, renderAfterTap = false;
document.addEventListener('pointerdown', () => { pointerDownAt = Date.now(); }, true);
const tapOver = () => {
  if (!pointerDownAt) return;
  pointerDownAt = 0;
  if (renderAfterTap) { renderAfterTap = false; setTimeout(render, 0); }
};
document.addEventListener('pointerup', tapOver, true);
document.addEventListener('pointercancel', tapOver, true);
function renderShouldWait() {
  const ev = window.event, t = ev && ev.target;
  if (!ev || !/^(change|blur|focusout)$/.test(ev.type) || !t || !t.tagName) return false;
  const textField = t.tagName === 'TEXTAREA' || (t.tagName === 'INPUT' && !/^(checkbox|radio|range|file|color|date|month|week|time|datetime-local|button|submit)$/i.test(t.type));
  if (!textField) return false;
  if (pointerDownAt && Date.now() - pointerDownAt < 4000) { renderAfterTap = true; return true; }
  if (!render.queued) { render.queued = true; setTimeout(() => { render.queued = false; render(); }, 0); }
  return true;
}
function render() {
  if (window.__quietBatch) return;
  if (renderShouldWait()) return;
  ui.renderDeferred = false;
  window.__lineCharts = {}; // the charts drawn below register again (it used to grow at every redraw)
  const app = document.getElementById('app');
  // The live price bar keeps scrolling through redraws: the same bar (same holdings) is put back.
  const keepTicker = app && app.querySelector('.ticker');
  let kept = null;
  try { kept = renderKeep(app); } catch (e) { kept = null; }
  monthTxIndex = {}; // filled on first use, dropped at the end of this redraw
  try {
    renderApp(app);
    try { renderRestore(app, kept); } catch (e) { /* keeping the place is a nicety, never a crash */ }
    const newTicker = keepTicker && app.querySelector('.ticker');
    if (newTicker && newTicker.dataset.sig === keepTicker.dataset.sig) newTicker.replaceWith(keepTicker);
    dimBigCents(app);
    document.documentElement.classList.toggle('modal-open', !!ui.modal);
    document.documentElement.classList.toggle('compact', !!data.settings.compactMode);
    document.documentElement.classList.toggle('no-perf', data.settings.showPerformanceIndicators === false);
    if (typeof afterRenderMotion === 'function') afterRenderMotion(app);
    if (typeof notifyAfterRender === 'function') notifyAfterRender();
    if (typeof navAfterRender === 'function') navAfterRender(app);
    if (typeof tapAfterRender === 'function') tapAfterRender(app);
    if (typeof cardsAfterRender === 'function') cardsAfterRender(app);
    if (typeof budgetLiveAfterRender === 'function') budgetLiveAfterRender(app);
    if (typeof splitDonutAfterRender === 'function') splitDonutAfterRender();
    if (typeof incomePlanAfterRender === 'function') incomePlanAfterRender();
  } catch (e) {
    console.error('Render failed', e);
    renderCrashScreen(app, e);
  } finally { monthTxIndex = null; }
  hideSplash();
}
/* The loading screen (index.html) fades out after the first page is drawn — never earlier than
   half a second after opening, so the logo's turn reads as an animation rather than a flash. */
function hideSplash() {
  const el = document.getElementById('splash');
  if (!el || el.dataset.leaving) return;
  el.dataset.leaving = '1';
  const wait = Math.max(0, 500 - performance.now());
  setTimeout(() => {
    el.classList.add('done');
    setTimeout(() => el.remove(), 500);
  }, wait);
}
/* Big amounts show their cents a little lighter (€12,480.50), so the euros read first. */
function dimBigCents(root) {
  root.querySelectorAll('.big-number, .loan-stat-value').forEach(el => {
    if (el.children.length) return;
    el.innerHTML = el.innerHTML.replace(/([.,]\d{2})(?!\d)(?=[^\d]*$)/, '<span class="cents">$1</span>');
  });
}
function renderApp(app) {
  const pageRenderers = {
    dashboard: renderDashboard,
    accounts: renderAccounts,
    budget: renderBudget,
    investments: renderInvestments,
    settings: renderSettings,
    wealth: () => (typeof renderWealth === 'function' ? renderWealth() : ''),
    goals: () => (typeof renderGoals === 'function' ? renderGoals() : ''),
    analysis: () => (typeof renderAnalysis === 'function' ? renderAnalysis() : ''),
    watchlist: () => (typeof renderWatchlist === 'function' ? renderWatchlist() : ''),
    investAccount: () => (typeof renderInvestAccount === 'function' ? renderInvestAccount() : renderInvestments()),
    'manual-prices': renderManualPrices,
    'positions-import': () => (typeof renderPositionsImport === 'function' ? renderPositionsImport() : ''),
  };
  // Pages from their own files register in window.__pageRenderers (allocation.js, inbox.js…).
  // A page that was removed (Freelance, Yearly bills…): Home instead of an empty screen.
  if (!pageRenderers[ui.page] && !(window.__pageRenderers && window.__pageRenderers[ui.page])) ui.page = 'dashboard';
  const extraPage = window.__pageRenderers && window.__pageRenderers[ui.page];
  const pageHtml = pageRenderers[ui.page] ? pageRenderers[ui.page]() : extraPage ? extraPage() : '';
  // Settings → Display → "New navigation (beta)" groups the same pages differently (nav.js).
  const navItems = typeof currentNavItems === 'function' ? currentNavItems() : NAV_ITEMS;
  const navActive = typeof navItemActive === 'function' ? navItemActive : item => ui.page === item.id || (item.id === 'investments' && ui.page === 'investAccount');

  app.innerHTML = `
    <div class="shell">
      <div class="sidebar">
        <button class="sidebar-logo" onclick="goPage('dashboard')" aria-label="Trackr, home"><img class="brand-mark" src="assets/icons/icon-48.png" alt="" width="26" height="26"><span>Trackr</span></button>
        ${typeof newNavOn === 'function' && newNavOn() ? navTreeHtml() : ''}
        <ul class="nav-list ${typeof newNavOn === 'function' && newNavOn() ? 'nav-bar' : ''}">
          ${navItems.map(item => `
            <li class="${item.phone ? 'nav-phone' : 'nav-desk'}">
              <button class="nav-item ${navActive(item) ? 'active' : ''}" onclick="${item.id === 'settings' ? settingsNavItemOnClick() : `goPage('${item.id}')`}">
                <span class="nav-icon">${ic(item.icon, 19)}${item.id === 'settings' ? navSyncBadgeHtml() : typeof navGroupCountHtml === 'function' ? navGroupCountHtml(item.id) : ''}</span><span class="label">${item.label}</span>
              </button>
            </li>`).join('')}
          <li class="nav-more">
            <button class="nav-item ${navItems.some(i => !i.phone && navActive(i)) ? 'active' : ''}" onclick="openMoreNav()">
              <span class="nav-icon">${ic('dots', 19)}${navSyncBadgeHtml()}</span><span class="label">More</span>
            </button>
          </li>
        </ul>
        <div class="sidebar-footer">
          ${syncStatusIndicatorHtml()}
          <button class="privacy-toggle ${privacyOn() ? 'on' : ''}" onclick="togglePrivacy()" title="${privacyOn() ? 'Show the amounts' : 'Hide every amount (e.g. in public)'} — only on this device">
            <span class="pv-icon">${ic(privacyOn() ? 'eyeOff' : 'eye', 18)}</span><span class="pv-long">${privacyOn() ? 'Amounts hidden' : 'Amounts visible'}</span><span class="pv-short">${privacyOn() ? 'Hidden' : 'Shown'}</span>
          </button>
        </div>
      </div>
      <div class="main">
        ${typeof topbarHtml === 'function' ? topbarHtml() : ''}
        ${syncGlobalBannerHtml()}
        ${typeof sectionTabsHtml === 'function' ? sectionTabsHtml() : ''}
        ${pageHtml}
      </div>
    </div>
    ${renderModal()}
  `;
}
function renderCrashScreen(app, e) {
  app.innerHTML = `
    <div style="max-width:520px;margin:60px auto;padding:28px;text-align:center;font-family:inherit;">
      
      <h2 style="margin:0 0 10px;">Something went wrong</h2>
      <p style="opacity:.7;font-size:14px;line-height:1.6;margin:0 0 20px;">
        Trackr hit an unexpected error while displaying this page. Nothing was lost — your data
        is still safe in this browser${loadSupabaseSyncConfig() ? ' and in Supabase' : ''}.
      </p>
      <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-bottom:18px;">
        <button class="btn primary" onclick="location.reload()">Reload</button>
        <button class="btn" onclick="ui.page='dashboard';ui.modal=null;render();">Go to Dashboard</button>
        <button class="btn" onclick="downloadRawDataBackup()">Download a backup of my data</button>
      </div>
      <pre style="text-align:left;font-size:11px;opacity:.5;background:rgba(128,128,128,.1);padding:10px;border-radius:8px;overflow:auto;max-height:160px;">${escHtml(String((e && e.stack) || e))}</pre>
    </div>`;
}
function downloadRawDataBackup() {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = 'trackr-backup.json'; a.click();
  URL.revokeObjectURL(url);
}

function goPage(page) { ui.page = page; ui.modal = null; ui.txSelect = null; if (page === 'budget') ui.investedAnimate = true; if (typeof fxViewTransition === 'function') fxViewTransition(render); else render(); }
/* Hiding the amounts is a choice for the screen in front of you (e.g. on the phone in public), so
   it's kept on this device only — it used to be part of the synced data, which hid the amounts
   on every device at once and sent a sync each time. */
const PRIVACY_KEY = 'trackr-privacy';
let privacyCache; // read once (every amount drawn asks); cleared when the eye changes (19 Dec 2026)
function privacyOn() {
  if (privacyCache !== undefined && privacyCache !== null) return privacyCache;
  let v = null;
  try { v = localStorage.getItem(PRIVACY_KEY); } catch (e) {}
  if (v !== null) { privacyCache = v === '1'; return privacyCache; }
  if (v === null) return !!(data && data.settings && data.settings.privacyMode);
  return v === '1';
}
function togglePrivacy() {
  try { localStorage.setItem(PRIVACY_KEY, privacyOn() ? '0' : '1'); } catch (e) {}
  privacyCache = null;
  render();
}
/* Security (6 Dec 2026): amounts hide by themselves when you leave the app (this device only). */
const PRIVACY_LEAVE_KEY = 'trackr-privacy-leave';
function privacyOnLeave() { try { return localStorage.getItem(PRIVACY_LEAVE_KEY) === '1'; } catch (e) { return false; } }
function togglePrivacyOnLeave() { try { localStorage.setItem(PRIVACY_LEAVE_KEY, privacyOnLeave() ? '0' : '1'); } catch (e) {} render(); }
function privacyHideOnLeave() {
  if (!privacyOnLeave() || privacyOn()) return;
  try { localStorage.setItem(PRIVACY_KEY, '1'); } catch (e) {}
  privacyCache = null;
  // Drawn at once (not when idle): the app switcher takes its picture now.
  try { render(); } catch (e) {}
}
document.addEventListener('visibilitychange', () => { if (document.hidden) privacyHideOnLeave(); });
window.addEventListener('pagehide', privacyHideOnLeave);
function closeModal() { ui.modal = null; render(); }

/* ===================== Modal dispatcher (filled in per-page) ===================== */
function renderModal() {
  if (!ui.modal) return '';
  const renderers = window.__modalRenderers || {};
  const fn = renderers[ui.modal.type];
  if (!fn) return '';
  const wide = ui.modal.type === 'goalView' ? ' modal-wide modal-flush' : ui.modal.type === 'palette' ? ' modal-palette' : '';
  return `<div class="modal-backdrop" onclick="if(event.target===this) closeModal()"><div class="modal${wide}">${fn(ui.modal.payload)}</div></div>`;
}
window.__modalRenderers = {};
/* Registries the feature files add to: pages, Action required lines, notifications, the Add menu,
   the palette, sheets for Export for AI, Overview cards and the transaction form. */
window.__pageRenderers = window.__pageRenderers || {};
['__attention', '__notifiers', '__addMenu', '__palette', '__aiSheets', '__overviewCards', '__txFormBlocks'].forEach(k => { window[k] = window[k] || []; });
function runHooks(name, fn) { (window[name] || []).forEach(h => { try { fn(h); } catch (e) { console.warn(name, e); } }); }

/* ===================== Dashboard ===================== */
function renderDashboard() {
  const now = appToday();
  const total = bankTotal();
  const avail = bankAvailable();
  const pockets = pocketsTotal();
  const invested = portfolioValue();
  const pl = portfolioPL(), plPct = portfolioPLPct();
  const netWorth = netWorthTotal();

  const accountChips = data.accounts.filter(a => a.visibleInTotals).slice().sort((a, b) => toEUR(accountTotal(b), b.currency) - toEUR(accountTotal(a), a.currency)).map(a => `
    <button class="chip" onclick="${typeof openStatement === 'function' && typeof balancesFromTx === 'function' && balancesFromTx() ? `openStatement('acc:${a.id}')` : `goPage('accounts')`}">${accountIconHtml(a, 16)} ${escHtml(a.name)} <span class="${accountTotal(a) >= 0 ? 'positive' : 'negative'}">${fmtMoney(accountTotal(a), a.currency)}</span></button>
  `).join('');

  const income = monthIncome(now), expenses = monthExpenses(now), balance = income - expenses;
  // Before overview-hero.js (or if it's missing): the plain cards.
  const classicNetWorthCard = `
    <div class="card stack-gap-16" style="margin-bottom:20px;">
      <div>
        <div class="eyebrow">Total net worth</div>
        <div class="big-number">${fmtMoney(netWorth)}</div>
      </div>
      <div class="grid-3">
        <div class="card-nested"><div class="eyebrow">Available</div><div style="font-size:19px;font-weight:700;" class="${avail >= 0 ? '' : 'negative'}">${fmtMoney(avail)}</div></div>
        <div class="card-nested"><div class="eyebrow">Pockets</div><div style="font-size:19px;font-weight:700;color:var(--light-accent-1)">${fmtMoney(pockets)}</div></div>
        <div class="card-nested"><div class="eyebrow">Invested</div><div style="font-size:19px;font-weight:700;color:var(--light-accent-2)">${fmtMoney(invested)}</div></div>
      </div>
      <div class="card-nested perf" style="background:${pl >= 0 ? 'rgba(34,181,115,0.10)' : 'rgba(229,72,77,0.08)'};">
        <div class="eyebrow">P&amp;L</div>
        <div style="font-size:19px;font-weight:700;" class="${pl >= 0 ? 'positive' : 'negative'}">${fmtMoney(pl)} <span style="font-weight:500;font-size:14px;">(${fmtPct(plPct)})</span></div>
      </div>
      ${typeof newNavOn === 'function' && newNavOn()
        ? `<button class="chip" style="cursor:pointer;" onclick="goPage('accounts')">${ic('bank', 15)} Cash in ${data.accounts.filter(a => a.visibleInTotals).length} account${data.accounts.filter(a => a.visibleInTotals).length === 1 ? '' : 's'} · <strong>${fmtMoney(bankTotal())}</strong> ${ic('chevronRight', 14)}</button>`
        : `<div class="chip-scroll" tabindex="0" role="group" aria-label="Filters">${accountChips || '<span style="opacity:.5;font-size:13px;">No accounts yet</span>'}</div>`}
    </div>

`;
  const classicMonthCards = `
    <div class="grid-3" style="margin-bottom:20px;">
      <div class="card"><div class="row-flex"><div><div class="eyebrow">Income</div><div style="font-size:20px;font-weight:700;" class="positive">${fmtMoney(income)}</div></div></div></div>
      <div class="card"><div class="row-flex"><div><div class="eyebrow">Expenses</div><div style="font-size:20px;font-weight:700;" class="negative">${fmtMoney(expenses)}</div></div></div></div>
      <div class="card"><div class="row-flex"><div><div class="eyebrow">Balance</div><div style="font-size:20px;font-weight:700;color:var(--light-accent-2)">${fmtMoney(balance)}</div></div></div></div>
    </div>

`;



  return `
  <div class="page surface-light">
    <div class="page-head">
      <div>
        <h1 class="page-title"><img class="brand-mark ov-brand" src="assets/icons/icon-48.png" alt="" width="30" height="30">Overview</h1>
        <div class="page-subtitle">${monthLabel(now)}</div>
      </div>
    </div>

    ${typeof overviewHeroHtml === 'function' && typeof homeLayoutHtml === 'function' ? `<div class="ov2 ov2-one">
      <div class="ov2-main">${homeLayoutHtml({
        // One column you fold, hide and order (home-layout.js, 19 Dec 2026). News left Home.
        ticker: typeof liveTickerHtml === 'function' ? liveTickerHtml() : '',
        notes: `${recapBannerHtml()}${typeof weekSummaryBannerHtml === 'function' ? weekSummaryBannerHtml() : ''}${typeof insightsHtml === 'function' ? insightsHtml() : ''}`,
        networth: overviewHeroHtml(),
        tiles: typeof overviewTilesHtml === 'function' ? overviewTilesHtml() : '',
        extras: (() => { let h = ''; runHooks('__overviewCards', f => { h += f() || ''; }); return h; })(),
        month: overviewMonthHtml(),
        recent: typeof overviewRecentHtml === 'function' ? overviewRecentHtml() : '',
        accounts: accountChips ? `<div class="chip-scroll ov-accounts" tabindex="0" role="group" aria-label="Your accounts">${accountChips}</div>` : '',
      })}</div>
    </div>` : `${classicNetWorthCard}${classicMonthCards}`}

  </div>`;
}
function setPfPeriod(p) { ui.dashboardPortfolioPeriod = p; render(); }

function periodToDays(p) { return { '1D': 1, '1W': 7, '1M': 30, '3M': 90, '6M': 182, '1Y': 365, 'All': null }[p] ?? null; }
function historyPoints(days, key) {
  // Net worth: worked out again from the transactions (nwhistory.js), today live.
  const hist = key === 'netWorth' && typeof netWorthSeries === 'function' ? netWorthSeries().map(p => ({ date: p.date, netWorth: p.v })) : (typeof historyLive === 'function' ? historyLive() : data.history || []);
  const filtered = days ? hist.filter(h => new Date(h.date).getTime() >= Date.now() - days * 86400000) : hist;
  return filtered.filter(h => typeof h[key] === 'number').map(h => ({ x: new Date(h.date).getTime(), label: shortDay(h.date), value: h[key] }));
}
function trendChartOrPlaceholder(points, height, opts, emptyText) {
  if (points.length < 2) {
    return `<div style="text-align:center;padding:${Math.max(20, height / 2 - 20)}px 10px;opacity:.5;font-size:12.5px;">${emptyText || 'Not enough history yet — check back tomorrow to see a trend.'}</div>`;
  }
  return lineChartHtml(points, Object.assign({ h: height }, opts));
}
const shortDay = d => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

function accountIconHtml(acc, size) {
  size = size || 20;
  if (acc.logoKind === 'image' && acc.logo) return logoImg(acc.logo, size);
  return `<span style="font-size:${size - 4}px;">${acc.icon || '🏦'}</span>`;
}
function logoImg(src, size) {
  if (!src) return `<span class="institution-icon emoji" style="width:${size}px;height:${size}px;">🏛️</span>`;
  return `<img class="institution-icon" src="${escHtml(src)}" style="width:${size}px;height:${size}px;" onerror="this.style.display='none'">`;
}

/* ---- Built-in logo library ----
   Every image in the project's assets/logos folder, listed in assets/logos/logos.js (generated
   by tools/update-logos.sh — a static site can't read a folder at runtime, so the folder's
   contents are written into a script). This is the one place the app's own logos live: they ship
   with the app, work offline, and never depend on another website staying up. */
function builtinLogoItems() { return (window.LOCAL_LOGOS || []).map(l => ({ name: l.name, type: 'Built-in', logo: l.file })); }
const logoKey = s => (s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
/* Finds the built-in logo for a name, or '' — exact match first, then one name containing the
   other ("Trading 212" for "Trading 212 Invest"), longest library name winning. Too-short names
   never match, so a stray "T" can't grab a logo. Never invents one. */
function builtinLogoFor(name) {
  const k = logoKey(name);
  if (k.length < 3) return '';
  const lib = builtinLogoItems().map(it => ({ it, key: logoKey(it.name) }));
  const exact = lib.find(x => x.key === k);
  if (exact) return exact.it.logo;
  const partial = lib.filter(x => x.key.includes(k) || (x.key.length >= 4 && k.includes(x.key))).sort((a, b) => b.key.length - a.key.length)[0];
  return partial ? partial.it.logo : '';
}
const isRemoteLogo = src => /^https?:\/\//i.test(src || '');

/* Every logo URL already in use anywhere in the app (bank accounts, brokers, stocks/ETFs/other
   assets, crypto, and transaction payees), deduped by URL — the single source of truth behind
   both the Settings "Logos & Images" library and the "choose from used logos" picker attached
   to every Logo URL field, so a logo only ever needs to be typed once. */
function allLogoItems() {
  const items = [
    ...data.accounts.filter(a => a.logoKind === 'image' && a.logo).map(a => ({ name: a.name, type: 'Bank', logo: a.logo })),
    ...data.brokers.filter(b => b.logo).map(b => ({ name: b.name, type: 'Broker', logo: b.logo })),
    ...data.assets.filter(a => a.logo).map(a => ({ name: a.name || a.ticker, type: a.assetType || 'Asset', logo: a.logo })),
    ...data.cryptoAssets.filter(c => c.logo).map(c => ({ name: c.name || c.symbol, type: 'Crypto', logo: c.logo })),
    ...data.budgetTransactions.filter(t => t.logo).map(t => ({ name: t.comment || 'Transaction', type: 'Transaction', logo: t.logo })),
    ...builtinLogoItems(),
  ];
  const seen = new Set();
  return items.filter(it => { if (seen.has(it.logo)) return false; seen.add(it.logo); return true; }).sort((a, b) => a.name.localeCompare(b.name));
}
/* The small 🖼 button that goes next to any Logo URL input, plus its popover — kept as two
   separate pieces so the button can sit inline with the input while the popover (which needs
   to be full-width) can be placed below it, inside the same <label>. Toggling only touches the
   DOM directly (no render()), so it never disturbs unsaved values in any other field on
   whatever form/modal it's attached to. */
function logoPickerButtonHtml(inputId) {
  return `<button type="button" class="icon-btn-round" style="width:30px;height:30px;background:none;border:none;flex:none;" title="Choose an image from your files" aria-label="Choose a logo from your files" onclick="this.nextElementSibling.click()">${ic('folder')}</button><input type="file" accept="image/*,.svg" style="display:none;" onchange="logoFromFile('${inputId}', this)">` +
    `<button type="button" class="icon-btn-round" style="width:30px;height:30px;background:none;border:none;flex:none;" title="Choose from logos already used in Trackr" aria-label="Choose from logos already used" onclick="toggleLogoPicker('${inputId}')">${ic('photo')}</button>`;
}
function logoPickerPopoverHtml(inputId) {
  const items = allLogoItems();
  return `<div id="logo-picker-${inputId}" style="display:none;flex-wrap:wrap;gap:8px;margin-top:8px;padding:10px;background:rgba(128,128,128,0.06);border-radius:var(--radius-sm);max-height:170px;overflow:auto;">
    ${items.map(it => `<span style="cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:2px;width:54px;" title="${escHtml(it.name)} (${escHtml(it.type)})" onclick="pickLogoInto('${inputId}','${escHtml(it.logo).replace(/'/g, "\\'")}')">${logoImg(it.logo, 28)}<span style="font-size:9px;opacity:.6;max-width:54px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escHtml(it.name)}</span></span>`).join('') || '<span style="opacity:.5;font-size:12px;">No logos used yet — type a URL instead.</span>'}
  </div>`;
}
function toggleLogoPicker(inputId) {
  const pop = document.getElementById('logo-picker-' + inputId);
  if (!pop) return;
  pop.style.display = pop.style.display === 'none' ? 'flex' : 'none';
}
function pickLogoInto(inputId, url) {
  const el = document.getElementById(inputId);
  if (el) { el.value = url; el.dispatchEvent(new Event('change')); el.dispatchEvent(new Event('input')); }
  const pop = document.getElementById('logo-picker-' + inputId);
  if (pop) pop.style.display = 'none';
}
/* A logo chosen from your own files (Finder, the Files app, your Logos folder…). It's shrunk to
   at most 128 px and kept inside your data as an image "data:" link, so it works offline, syncs
   like everything else and never depends on another website. Small SVGs are kept as they are. */
const LOGO_FILE_MAX = 128;
function logoFromFile(inputId, fileInput) {
  const file = fileInput.files && fileInput.files[0];
  fileInput.value = '';
  if (!file) return;
  const bad = "This image can't be read here. Use a PNG, JPG, WebP or SVG file.";
  if (!/^image\//.test(file.type) && !/\.(png|jpe?g|webp|gif|svg|avif|bmp|ico)$/i.test(file.name)) { alert(bad); return; }
  const reader = new FileReader();
  reader.onerror = () => alert(bad);
  reader.onload = () => {
    const src = reader.result;
    if (/svg/i.test(file.type || file.name) && file.size < 40000) { pickLogoInto(inputId, src); return; }
    const img = new Image();
    img.onerror = () => alert(bad);
    img.onload = () => {
      const w0 = img.naturalWidth || LOGO_FILE_MAX, h0 = img.naturalHeight || LOGO_FILE_MAX;
      const k = Math.min(1, LOGO_FILE_MAX / Math.max(w0, h0));
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(w0 * k)); c.height = Math.max(1, Math.round(h0 * k));
      const g = c.getContext('2d');
      g.imageSmoothingQuality = 'high';
      g.drawImage(img, 0, 0, c.width, c.height);
      let out = c.toDataURL('image/webp', 0.9);
      if (!out.startsWith('data:image/webp')) out = c.toDataURL('image/png'); // browsers that can't write WebP
      pickLogoInto(inputId, out);
    };
    img.src = src;
  };
  reader.readAsDataURL(file);
}

/* Logo for an individual asset (position or crypto coin) — falls back to an asset-type emoji
   badge if no logo URL is set, or if the URL fails to load. Used everywhere a ticker is shown,
   so setting a logo once (Edit position / Edit crypto) updates every place it's mentioned. */
function assetLogoHtml(logo, assetType, size) {
  size = size || 24;
  const emoji = assetTypeEmoji(assetType);
  const bg = assetTypeColor(assetType) + '22';
  const fallback = `<span style="display:${logo ? 'none' : 'inline-flex'};align-items:center;justify-content:center;width:${size}px;height:${size}px;border-radius:6px;background:${bg};font-size:${Math.round(size * 0.55)}px;flex:none;">${emoji}</span>`;
  if (!logo) return fallback;
  return `<img src="${escHtml(logo)}" style="width:${size}px;height:${size}px;border-radius:6px;object-fit:cover;flex:none;" onerror="this.style.display='none';this.nextElementSibling.style.display='inline-flex';">${fallback}`;
}

/* ===================== Accounts ===================== */
function renderAccounts() {
  const active = data.accounts.filter(a => a.visibleInTotals).length;
  const hidden = data.accounts.length - active;
  const total = bankTotal(), avail = bankAvailable(), pockets = pocketsTotal();
  const wallet = typeof cashWallet === 'function' ? cashWallet() : null;
  const sortedAccounts = data.accounts.slice().sort((a, b) => toEUR(accountTotal(b), b.currency) - toEUR(accountTotal(a), a.currency));
  const chips = sortedAccounts.map(a => `<span class="chip">${accountIconHtml(a, 16)} ${escHtml(a.name)} <span>${fmtMoney(accountTotal(a), a.currency)}</span></span>`).join('');

  return `
  <div class="page surface-dark">
    <div class="page-head">
      <div>
        <h1 class="page-title">Accounts</h1>
        <div class="page-subtitle">${active} active · ${hidden} hidden</div>
      </div>
    </div>

    ${typeof cardsHtml === 'function' ? cardsHtml() : ''}

    <div class="card-dark stack-gap-16" style="margin-bottom:20px;">
      <div class="row-flex">
        <div>
          <div class="eyebrow">${wallet ? 'Bank &amp; cash total' : 'Bank total'}</div>
          <div class="big-number">${fmtMoney(total)}</div>
        </div>
        
      </div>
      <div class="grid-2">
        <div class="card-nested drill" onclick="drillBalances('main')"><div class="eyebrow">Main balances <span style="opacity:.6;font-weight:500;">(outside pockets)</span></div><div style="font-size:18px;font-weight:700;" class="${avail >= 0 ? 'positive' : 'negative'}">${fmtMoney(avail)}</div></div>
        <div class="card-nested drill" onclick="drillBalances('pockets')"><div class="eyebrow">In pockets</div><div style="font-size:18px;font-weight:700;color:var(--accent-1);">${fmtMoney(pockets)}</div></div>
      </div>
      <div class="chip-scroll" tabindex="0" role="group" aria-label="Filters">${chips || '<span style="opacity:.5;font-size:13px;">No accounts yet</span>'}</div>
    </div>

    <button class="btn primary full" style="margin-bottom:22px;" onclick="openAccountForm()">+ &nbsp;Add account</button>

    <div class="stack-gap-16">
      ${typeof walletSectionHtml === 'function' ? walletSectionHtml() : ''}
      ${sortedAccounts.filter(a => !(typeof isCashWallet === 'function' && isCashWallet(a))).map(accountCardHtml).join('') || `<div class="empty-state"><div class="emoji">🏦</div><div class="title">No accounts yet</div><div class="sub">Add your first account to get started.</div></div>`}
    </div>
  </div>`;
}

function accountCardHtml(acc) {
  const expanded = ui.openAccountId === acc.id;
  const pocketsTot = pocketsTotalFor(acc);
  return `
  <div class="card-dark" style="border-bottom:3px solid ${acc.color}; padding-bottom:19px;">
    <div class="row-flex">
      <div style="display:flex;align-items:center;gap:12px;">
        ${accountIconHtml(acc, 30)}
        <div>
          <div style="font-weight:700;font-size:15px;">${escHtml(acc.name)} <span class="badge" style="background:var(--dark-card-2);color:var(--dark-text-dim);margin-left:4px;">${acc.currency}</span></div>
        </div>
      </div>
      <div style="display:flex;gap:2px;align-items:center;">
        <button class="icon-btn-round" style="width:32px;height:32px;background:none;border:none;" onclick="toggleAccountExpand('${acc.id}')" aria-label="${expanded ? 'Hide pockets' : 'Show pockets'}" aria-expanded="${expanded ? 'true' : 'false'}">${expanded ? '⌃' : '⌄'}</button>
        <button class="icon-btn-round" style="width:32px;height:32px;background:none;border:none;" onclick="openAccountForm('${acc.id}')" aria-label="Edit">${ic('edit')}</button>
        <button class="icon-btn-round" style="width:32px;height:32px;background:none;border:none;" onclick="deleteAccount('${acc.id}')" aria-label="Delete">${ic('trash')}</button>
      </div>
    </div>
    ${(acc.pockets || []).length ? `<div class="acc-split ${typeof openStatement === 'function' && balancesFromTx() ? 'drill' : ''}" ${typeof openStatement === 'function' && balancesFromTx() ? `onclick="openStatement('acc:${acc.id}')" title="Every move and the balance after it"` : ''}>
      <div><div class="eyebrow">${escHtml(mainBalanceName(acc))}</div><div class="v">${fmtMoney(acc.balance, acc.currency)}</div></div>
      <div><div class="eyebrow">In pockets</div><div class="v pk">${fmtMoney(pocketsTot, acc.currency)}</div></div>
      <div><div class="eyebrow">Total</div><div class="v">${fmtMoney(accountTotal(acc), acc.currency)}</div></div>
    </div>` : `<div style="margin-top:14px;" ${typeof openStatement === 'function' && balancesFromTx() ? `class="drill" onclick="openStatement('acc:${acc.id}')" title="Every move and the balance after it"` : ''}><div class="eyebrow">Balance</div><div style="font-weight:700;font-size:17px;">${fmtMoney(acc.balance, acc.currency)}</div></div>`}
    ${expanded ? accountExpandedHtml(acc) : ''}
  </div>`;
}

function accountExpandedHtml(acc) {
  const pocketsTot = pocketsTotalFor(acc);
  const hasPk = (acc.pockets || []).length > 0;
  const totalMode = hasPk && ui.balanceInputTotal === acc.id;
  return `
    <div style="margin-top:18px;padding-top:18px;border-top:1px solid var(--dark-border);">
      ${accountSinceCheckHtml(acc)}
      <div style="margin-bottom:16px;">
        ${balancesFromTx() ? `<div class="row-flex" style="gap:10px;margin-bottom:6px;"><span style="font-size:12.5px;opacity:.75;flex:1;">Only Budget moves this balance. Bank shows something else?</span><button class="btn small primary" onclick="openStatement('acc:${acc.id}')">Statement</button><button class="btn small" onclick="openBalanceFix('acc:${acc.id}')">Fix in Budget</button></div>` : `
        <div class="row-flex" style="gap:10px;margin-bottom:8px;"><span style="font-size:12.5px;opacity:.75;flex:1;">Balance doesn't follow your bank?</span><button class="btn small" onclick="openStatement('acc:${acc.id}')">Statement</button></div>
        <label class="field"><span class="label-text">${hasPk ? (totalMode ? 'Correct the total (main balance + pockets), as your bank shows it' : 'Correct the main balance (outside pockets), as your bank shows it') : 'Correct the balance, as your bank shows it'}</span>
          <div style="display:flex;gap:8px;">
            <input type="number" step="0.01" id="quickbal-${acc.id}" placeholder="${totalMode ? accountTotal(acc) : acc.balance}" inputmode="decimal">
            <button class="btn primary" onclick="quickUpdateBalance('${acc.id}', ${totalMode})">Set</button>
          </div>
        </label>
        ${hasPk ? `<button class="link-btn" style="font-size:12px;padding:4px 0;text-align:left;" onclick="ui.balanceInputTotal=${totalMode ? 'null' : `'${acc.id}'`};render()">${totalMode ? 'Type the main balance instead' : 'My bank shows the total with pockets — type that instead'}</button>` : ''}`}
        <div class="row-flex" style="margin-top:6px;gap:10px;flex-wrap:nowrap;"><span style="font-size:12.5px;opacity:.75;flex:1;">Main account: new incomes and expenses go here unless you pick another</span><div class="toggle ${data.settings.mainAccountId === acc.id ? 'on' : ''}" role="switch" aria-label="Main account" onclick="setMainAccount('${acc.id}')" style="flex:none;"></div></div>
      </div>
      <div class="row-flex" style="margin-bottom:10px;">
        <div style="font-weight:700;font-size:13.5px;">Pockets · ${fmtMoney(pocketsTot, acc.currency)} allocated</div>
        <button class="btn small" onclick="openPocketForm('${acc.id}')">+ Add pocket</button>
      </div>
      <div class="stack-gap-8">
        ${(acc.pockets || []).filter(p => !p.finishedAt).sort((a, b) => b.amountSaved - a.amountSaved).map(p => pocketRowHtml(acc, p)).join('') || '<div style="opacity:.5;font-size:13px;">No pockets yet.</div>'}
        ${pocketsFinishedHtml(acc)}
      </div>
    </div>`;
}
/* Finished pockets, out of the way. What they still hold is shown, so nothing seems to vanish. */
function pocketsFinishedHtml(acc) {
  const done = (acc.pockets || []).filter(p => p.finishedAt), open = !!(ui.pocketsDone || {})[acc.id];
  if (!done.length) return '';
  const held = done.reduce((s, p) => s + (+p.amountSaved || 0), 0);
  return `<button class="pk-done" aria-expanded="${open}" onclick="ui.pocketsDone=ui.pocketsDone||{};ui.pocketsDone['${acc.id}']=${!open};render()"><span>Finished · ${done.length}${held ? ` · ${fmtMoney(held, acc.currency)}` : ''}</span>${ic(open ? 'chevronDown' : 'chevronRight', 14)}</button>
    ${open ? done.map(p => pocketRowHtml(acc, p)).join('') : ''}`;
}

function pocketRowHtml(acc, p) {
  const pct = p.targetAmount ? Math.min(100, (p.amountSaved / p.targetAmount * 100)) : null;
  const moves = typeof pocketMoves === 'function' ? pocketMoves(`pk:${acc.id}:${p.id}`).slice(0, 3) : [];
  return `
  <div class="card-nested">
    <div class="row-flex">
      <div style="display:flex;align-items:center;gap:10px;">
        <span style="font-size:15px;">${p.icon || '🎯'}</span>
        <div>
          <div style="font-weight:600;font-size:13.5px;">${escHtml(p.name)}</div>
          <div style="font-size:12px;opacity:.6;">${fmtMoney(p.amountSaved, acc.currency)}${p.targetAmount ? ' / ' + fmtMoney(p.targetAmount, acc.currency) + ' · ' + pct.toFixed(0) + '%' : ''}</div>
          ${(() => { const g = typeof goalForPocket === 'function' && goalForPocket(acc.id, p.id); return g ? `<button class="pk-goal" onclick="event.stopPropagation();goPage('goals');openGoalView('${g.id}')">${ic('target', 12)} Goal: ${escHtml(g.name)}</button>` : ''; })()}
          ${typeof pocketInterestLineHtml === 'function' ? pocketInterestLineHtml(acc, p) : ''}
        </div>
      </div>
      <div style="display:flex;gap:2px;">
        ${p.finishedAt ? `<button class="btn small" onclick="${p.closed && typeof reopenClosedPocket === 'function' ? 'reopenClosedPocket' : 'reopenPocket'}('${acc.id}','${p.id}')">Bring back</button>` : `<button class="icon-btn-round" style="width:28px;height:28px;background:none;border:none;" onclick="${typeof openPocketClose === 'function' ? 'openPocketClose' : 'finishPocket'}('${acc.id}','${p.id}')" aria-label="Close ${escHtml(p.name)}" title="Close: say where its money goes, keep its story">${ic('check')}</button>`}
        <button class="icon-btn-round" style="width:28px;height:28px;background:none;border:none;" onclick="openPocketForm('${acc.id}','${p.id}')" aria-label="Edit">${ic('edit')}</button>
        <button class="icon-btn-round" style="width:28px;height:28px;background:none;border:none;" onclick="deletePocket('${acc.id}','${p.id}')" aria-label="Delete">${ic('trash')}</button>
      </div>
    </div>
    ${pct !== null ? `<div style="height:5px;border-radius:4px;background:var(--dark-border);overflow:hidden;margin-top:9px;"><div style="height:100%;width:${pct}%;background:${p.color};"></div></div>` : ''}
    ${typeof pocketReachedHtml === 'function' ? pocketReachedHtml(acc, p) : ''}
    ${moves.length ? `<div class="pk-moves">${moves.map(m => `<div${m.id ? ` class="pk-move" onclick="openTxForm('${m.id}')" title="Change this move"` : ''}><span>${escHtml(shortDay(m.date))} · ${escHtml(m.comment || m.other || 'Move')}</span><b>${m.amount >= 0 ? '+' : '−'}${fmtMoney(Math.abs(m.amount))}</b></div>`).join('')}
      <button class="link-btn pk-all" onclick="goPockets('pk:${acc.id}:${p.id}')">All moves of ${escHtml(p.name)}</button></div>` : ''}
  </div>`;
}

/* ---- Main balance, moved by Budget ----
   Incomes and expenses linked to an account, and transfers to / from it or its pockets, move its
   main balance by themselves (applyTxToAccountBalance). This shows what moved it since you last
   checked it, and offers to link the transactions since then that have no account (they then
   move it too). The main account (Settings: one at most) is picked by default in new transactions. */
function accountMovesSince(acc) {
  const since = acc.balanceCheckedAt ? dateToYmd(new Date(acc.balanceCheckedAt)) : null;
  const out = { since, in: 0, out: 0, pockets: 0, other: 0, n: 0, unlinked: [] };
  if (!since) return out;
  const today = todayYmd(), acRef = 'acc:' + acc.id, pkRef = 'pk:' + acc.id + ':';
  (data.budgetTransactions || []).forEach(t => {
    if (!(t.date > since && t.date <= today)) return;
    const v = convertCurrency(+t.amount || 0, t.currency, acc.currency);
    if (t.type === 'transfer') {
      const from = t.from === acRef, to = t.to === acRef;
      if (!from && !to) return;
      const other = from ? t.to : t.from;
      const d = to ? v : -v;
      if (String(other).startsWith(pkRef)) out.pockets += d; else out.other += d;
      out.n++;
    } else if (t.accountId === acc.id) { if (t.pocketId) return; if (t.type === 'income') out.in += v; else out.out += v; out.n++; }
    else if (!t.accountId && (t.type === 'income' || t.type === 'expense')) out.unlinked.push(t);
  });
  return out;
}
function accountSinceCheckHtml(acc) {
  const m = accountMovesSince(acc);
  if (!m.since) return '';
  const c = v => fmtMoney(Math.abs(v), acc.currency), sg = v => (v >= 0 ? '+' : '−');
  const rows = [['Came in', m.in], ['Went out', -m.out], ['To / from its pockets', m.pockets], ['Other transfers', m.other]].filter(r => Math.abs(r[1]) >= 0.005);
  const net = m.in - m.out + m.pockets + m.other;
  const ul = m.unlinked, ulNet = ul.reduce((s, t) => s + (t.type === 'income' ? 1 : -1) * convertCurrency(+t.amount || 0, t.currency, acc.currency), 0);
  return `<div class="acc-since">
    <div style="font-weight:600;margin-bottom:4px;">Since you checked it on ${escHtml(shortDay(m.since))}</div>
    ${rows.length ? rows.map(([l, v]) => `<div class="row"><span>${l}</span><b class="${v >= 0 ? 'positive' : 'negative'}">${sg(v)}${c(v)}</b></div>`).join('') + `<div class="row" style="margin-top:2px;"><span>Moved by Budget</span><b>${sg(net)}${c(net)}</b></div>`
      : '<div style="opacity:.7;">No transaction linked to it since — the main balance is what you typed.</div>'}
    ${ul.length ? `<div class="acc-link"><span>${ul.length} income${ul.length === 1 ? '' : 's'} / expense${ul.length === 1 ? '' : 's'} since then ${ul.length === 1 ? 'has' : 'have'} no account (${sg(ulNet)}${c(ulNet)}), so ${ul.length === 1 ? 'it doesn\'t' : 'they don\'t'} move any balance.</span><button class="btn small" onclick="linkUnlinkedTo('${acc.id}')">Link to ${escHtml(acc.name)}</button></div>` : ''}
  </div>`;
}
function linkUnlinkedTo(accId) {
  const acc = accountById(accId); if (!acc) return;
  const list = accountMovesSince(acc).unlinked;
  if (!list.length || !confirm(`Link ${list.length} transaction${list.length === 1 ? '' : 's'} to ${acc.name}? Its main balance moves by them. You can undo for 10 seconds.`)) return;
  list.forEach(t => linkTxAccount(t, acc.id));
  save(); render();
}
/* Every income / expense with no account (older imports, older versions of the app). */
function unlinkedTransactions() {
  return (data.budgetTransactions || []).filter(t => (t.type === 'income' || t.type === 'expense') && !accountById(t.accountId) && !t.pocketInterest)
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
}
/* Where it most likely went: the account of the last one with the same name, else the default. */
function guessTxAccount(t) {
  const name = String(t.comment || '').trim().toLowerCase();
  const past = name && (data.budgetTransactions || []).filter(x => x !== t && x.type === t.type && accountById(x.accountId) && String(x.comment || '').trim().toLowerCase() === name).sort((a, b) => (a.date < b.date ? 1 : -1))[0];
  return past ? past.accountId : defaultMoneyAccountId();
}
function openLinkUnlinked() {
  const picks = {};
  unlinkedTransactions().forEach(t => { picks[t.id] = guessTxAccount(t); });
  ui.modal = { type: 'linkUnlinked', payload: { picks } }; render();
}
window.__modalRenderers.linkUnlinked = function (p) {
  const list = unlinkedTransactions();
  if (!list.length) return `<div class="modal-head"><div class="modal-title">Every transaction has an account</div><button class="close-x" aria-label="Close" onclick="closeModal()">✕</button></div>
    <div class="modal-actions"><button class="btn primary" onclick="closeModal()">Done</button></div>`;
  const opts = sel => data.accounts.map(a => `<option value="${escHtml(a.id)}" ${sel === a.id ? 'selected' : ''}>${escHtml(a.name)}</option>`).join('');
  // What each balance would do: only the ones after its last check move it.
  const moves = {};
  list.forEach(t => {
    const acc = accountById(p.picks[t.id]); if (!acc) return;
    const checked = acc.balanceCheckedAt ? dateToYmd(new Date(acc.balanceCheckedAt)) : '';
    if (checked && t.date <= checked) return;
    moves[acc.id] = (moves[acc.id] || 0) + (t.type === 'income' ? 1 : -1) * convertCurrency(+t.amount || 0, t.currency, acc.currency);
  });
  const sg = v => (v >= 0 ? '+' : '−');
  return `
    <div class="modal-head"><div class="modal-title">Where did this money go?</div><button class="close-x" aria-label="Close" onclick="closeModal()">✕</button></div>
    <p class="dim" style="font-size:13px;margin:0 0 12px;">${list.length} income${list.length === 1 ? '' : 's'} / expense${list.length === 1 ? '' : 's'} ${list.length === 1 ? 'has' : 'have'} no account, so ${list.length === 1 ? 'it moves' : 'they move'} no balance. Each one is matched to the account used last time for the same name, or your main account. Ones dated before you last checked a balance are already in it, so they don't move it again.</p>
    <div class="row-flex" style="gap:8px;margin-bottom:10px;"><span style="font-size:13px;flex:1;">All to</span><select class="mini-select" onchange="linkUnlinkedAll(this.value)"><option value="">Choose…</option>${opts('')}</select></div>
    <div class="lu-list">${list.map(t => `<div class="lu-row"><div class="lu-txt"><b>${escHtml(t.comment || (categoryById(t.type, t.categoryId) || {}).name || 'Transaction')}</b><span class="dim">${escHtml(shortDay(t.date))}</span></div>
      <b class="num ${t.type === 'income' ? 'positive' : 'negative'}">${fmtEurFirst(t, t.type === 'income' ? '+' : '−')}</b>
      <select class="mini-select" aria-label="Account" onchange="ui.modal.payload.picks['${t.id}']=this.value;render();">${opts(p.picks[t.id])}</select></div>`).join('')}</div>
    ${Object.keys(moves).length ? `<div class="lu-moves">${Object.entries(moves).map(([id, v]) => `<div class="row-flex"><span>${escHtml(accountById(id).name)}</span><b>${sg(v)}${fmtMoney(Math.abs(v), accountById(id).currency)}</b></div>`).join('')}</div>` : '<p class="dim" style="font-size:12.5px;">No balance changes: they are all older than your last balance checks.</p>'}
    <div class="modal-actions"><button class="btn" onclick="closeModal()">Later</button><button class="btn primary" onclick="linkUnlinkedApply()">Link ${list.length}</button></div>`;
};
function linkUnlinkedAll(id) { if (!id) return; Object.keys(ui.modal.payload.picks).forEach(k => { ui.modal.payload.picks[k] = id; }); render(); }
function linkUnlinkedApply() {
  const picks = ui.modal.payload.picks;
  let n = 0;
  unlinkedTransactions().forEach(t => { if (accountById(picks[t.id])) { linkTxAccount(t, picks[t.id]); n++; } });
  closeModal(); save(); render();
  if (typeof fxSuccess === 'function') fxSuccess(`${n} linked`);
}
window.__attention.push(() => {
  const n = data.accounts.length ? unlinkedTransactions().length : 0;
  return n ? [{ key: 'unlinked:' + n, icon: `<span class="add-ic" style="width:30px;height:30px;">${ic('bank', 16)}</span>`,
    name: `${n} transaction${n === 1 ? '' : 's'} with no account`, detail: 'Their money goes nowhere, so no balance follows them. Link each one to its account.',
    actions: [{ label: 'Link them', onclick: 'closeModal();openLinkUnlinked()', primary: true }] }] : [];
});
function setMainAccount(id) { data.settings.mainAccountId = data.settings.mainAccountId === id ? null : id; save(); render(); }

function toggleAccountExpand(id) { ui.openAccountId = ui.openAccountId === id ? null : id; render(); }
function toggleBrokerExpand(id) { ui.openBrokerId = ui.openBrokerId === id ? null : id; render(); }
function quickUpdateBalance(id, total) {
  const el = document.getElementById('quickbal-' + id);
  const v = parseFloat(String(el.value).replace(',', '.'));
  if (isNaN(v)) return;
  const acc = accountById(id);
  // Typed as the total the bank shows: the pockets are taken off to get the main balance.
  acc.balance = round2(total ? v - pocketsTotalFor(acc) : v);
  acc.balanceCheckedAt = new Date().toISOString(); // typing the balance = you just checked it
  save(); render();
}
function deleteAccount(id) { data.accounts = data.accounts.filter(a => a.id !== id); save(); render(); }
function deletePocket(accId, pkId) { const acc = accountById(accId); acc.pockets = acc.pockets.filter(p => p.id !== pkId); save(); render(); }

/* ---- Account form modal ---- */
function openAccountForm(id) { ui.modal = { type: 'account', payload: { id: id || null } }; render(); }
window.__modalRenderers.account = function (payload) {
  const acc = payload.id ? accountById(payload.id) : null;
  return `
    <div class="modal-head"><div class="modal-title">${acc ? 'Edit account' : 'New account'}</div><button class="close-x" aria-label="Close" onclick="closeModal()">✕</button></div>
    <div class="stack-gap-12">
      <label class="field"><span class="label-text">Icon</span><input id="af-icon" value="${escHtml(acc ? acc.icon : '🏦')}" maxlength="4"></label>
      <label class="field"><span class="label-text">Account name</span><input id="af-name" placeholder="Account name (e.g. Revolut, BNP...)" value="${escHtml(acc ? acc.name : '')}"></label>
      <div class="form-grid">
        <label class="field"><span class="label-text">${acc && balancesFromTx() ? 'Balance (moved by Budget only)' : 'Current balance'}</span><input id="af-balance" type="number" step="0.01" value="${acc ? acc.balance : ''}" ${acc && balancesFromTx() ? 'disabled' : ''}>${acc && balancesFromTx() ? `<button type="button" class="link-btn" style="font-size:12px;padding:4px 0;text-align:left;" onclick="openBalanceFix('acc:${acc.id}')">Fix in Budget</button>` : ''}</label>
        <label class="field"><span class="label-text">Currency</span><select id="af-currency">${CURRENCIES.map(c => `<option ${acc && acc.currency === c ? 'selected' : (!acc && c === 'EUR' ? 'selected' : '')}>${c}</option>`).join('')}</select></label>
      </div>
      ${acc && linkedBrokerForAccount(acc) ? `<div style="font-size:12px;opacity:.65;margin-top:-4px;">This balance is also the cash at your <strong>${escHtml(linkedBrokerForAccount(acc).name)}</strong> broker (Investments) — they always stay the same.</div>` : ''}
      <label class="field"><span class="label-text">Description / note</span><input id="af-desc" value="${escHtml(acc ? acc.description || '' : '')}"></label>
      ${acc && (acc.pockets || []).length ? `<label class="field"><span class="label-text">Name of the main balance <span style="opacity:.6;">(what your bank calls it, optional)</span></span><input id="af-main" placeholder="Main balance" value="${escHtml(acc.mainName || '')}"></label>` : ''}
      <label class="field"><span class="label-text">Logo / image <span style="opacity:.6;">(a link, or a file from your folders)</span></span>
        <div style="display:flex;gap:6px;align-items:center;"><input id="af-logo" style="flex:1;" value="${escHtml(acc ? (acc.logoKind === 'image' ? acc.logo : '') : '')}" placeholder="Paste a link, or pick a file">${logoPickerButtonHtml('af-logo')}</div>
        ${logoPickerPopoverHtml('af-logo')}
      </label>
      <div>
        <span class="label-text" style="font-size:12px;opacity:.7;">Card color</span>
        ${colorPickerHtml(acc ? acc.color : ACCOUNT_COLORS[0])}
      </div>
      <div class="row-flex" style="padding-top:4px;">
        <span class="label-text" style="font-size:13px;">Visible in totals &amp; dashboard</span>
        <div class="toggle ${!acc || acc.visibleInTotals ? 'on' : ''}" id="af-visible" onclick="this.classList.toggle('on')"></div>
      </div>
    </div>
    <div class="modal-actions">
      <button class="btn primary" onclick="saveAccountForm('${acc ? acc.id : ''}')">Save</button>
      <button class="btn ghost" onclick="closeModal()">Cancel</button>
    </div>`;
};
/* Full palette selector: a curated color grid plus a "more colors" custom swatch backed by a
   native <input type="color">. Selection state lives entirely in the DOM (a .selected class +
   data-color), read back by the form's save function — same contract the old fixed-swatch
   picker used, so callers didn't need to change. */
function colorPickerHtml(current) {
  const flat = FULL_COLOR_PALETTE.flat();
  const isCustom = !flat.includes(current);
  return `
    <div class="color-picker" style="margin-top:6px;">
      ${FULL_COLOR_PALETTE.map(row => `<div class="color-picker-row">${row.map(c => `<span class="swatch-dot ${current === c ? 'selected' : ''}" data-color="${c}" style="background:${c};" title="${c}" onclick="selectSwatch(this)"></span>`).join('')}</div>`).join('')}
      <div class="color-picker-row">
        <label class="swatch-dot swatch-custom ${isCustom ? 'selected' : ''}" data-color="${isCustom ? current : '#6C63FF'}" style="${isCustom ? `background:${current};` : ''}" title="More colors…">
          <input type="color" value="${isCustom ? current : '#6C63FF'}" oninput="selectCustomSwatch(this)">
        </label>
        <span style="font-size:11px;opacity:.65;align-self:center;">More colors…</span>
      </div>
    </div>`;
}
function selectSwatch(el) {
  const container = el.closest('.color-picker') || el.parentElement;
  container.querySelectorAll('.swatch-dot').forEach(d => d.classList.remove('selected'));
  el.classList.add('selected');
}
function selectCustomSwatch(input) {
  const label = input.parentElement;
  label.dataset.color = input.value;
  label.style.background = input.value;
  selectSwatch(label);
}
function saveAccountForm(id) {
  const name = document.getElementById('af-name').value.trim();
  if (!name) return;
  const balance = parseFloat(document.getElementById('af-balance').value);
  if (isNaN(balance)) return;
  const icon = document.getElementById('af-icon').value.trim() || '🏦';
  const currency = document.getElementById('af-currency').value;
  const description = document.getElementById('af-desc').value.trim();
  const logo = document.getElementById('af-logo').value.trim();
  const selectedSwatch = document.querySelector('#app .modal .swatch-dot.selected');
  const color = selectedSwatch ? selectedSwatch.dataset.color : ACCOUNT_COLORS[0];
  const visibleInTotals = document.getElementById('af-visible').classList.contains('on');

  if (id) {
    const acc = accountById(id);
    acc.balanceCheckedAt = new Date().toISOString(); // saving the form = you just looked at this balance
    Object.assign(acc, { name, icon, currency, description, color, visibleInTotals }, balancesFromTx() ? {} : { balance });
    const mainEl = document.getElementById('af-main');
    if (mainEl) { if (mainEl.value.trim()) acc.mainName = mainEl.value.trim(); else delete acc.mainName; }
    if (logo) { acc.logo = logo; acc.logoKind = 'image'; } else { acc.logoKind = 'emoji'; }
  } else {
    const newLogo = logo || builtinLogoFor(name); // a brand-new account picks up its bundled logo automatically
    data.accounts.push({ id: uid('acc'), icon, name, currency, balance, description, logo: newLogo || '', logoKind: newLogo ? 'image' : 'emoji', color, visibleInTotals, pockets: [], balanceCheckedAt: new Date().toISOString() });
  }
  save(); closeModal();
}

/* ---- Pocket form modal ---- */
function openPocketForm(accId, pkId) { ui.modal = { type: 'pocket', payload: { accId, pkId: pkId || null } }; render(); }
window.__modalRenderers.pocket = function (payload) {
  const acc = accountById(payload.accId);
  const pk = payload.pkId ? acc.pockets.find(p => p.id === payload.pkId) : null;
  return `
    <div class="modal-head"><div class="modal-title">${pk ? 'Edit pocket' : 'Add pocket'}</div><button class="close-x" aria-label="Close" onclick="closeModal()">✕</button></div>
    <div class="stack-gap-12">
      <label class="field"><span class="label-text">Icon</span><input id="pf-icon" value="${escHtml(pk ? pk.icon : '🎯')}" maxlength="4"></label>
      <label class="field"><span class="label-text">Pocket name</span><input id="pf-name" value="${escHtml(pk ? pk.name : '')}"></label>
      <div class="form-grid">
        <label class="field"><span class="label-text">Amount saved</span><input id="pf-saved" type="number" step="0.01" min="0" inputmode="decimal" placeholder="0" value="${pk ? pk.amountSaved : ''}" ${pk && balancesFromTx() ? 'disabled' : ''}>${pk && balancesFromTx() ? `<button type="button" class="link-btn" style="font-size:12px;padding:4px 0;text-align:left;" onclick="openBalanceFix('pk:${payload.accId}:${pk.id}')">Moved by Budget only · Fix in Budget</button>` : ''}</label>
        <label class="field"><span class="label-text">Target amount</span><input id="pf-target" type="number" step="0.01" value="${pk && pk.targetAmount ? pk.targetAmount : ''}"></label>
      </div>
      <div>
        <span class="label-text" style="font-size:12px;opacity:.7;">Color</span>
        ${colorPickerHtml(pk ? pk.color : POCKET_COLORS[0])}
      </div>
      ${typeof pocketInterestFormHtml === 'function' ? pocketInterestFormHtml(acc, pk) : ''}
    </div>
    <div class="modal-actions">
      <button class="btn primary" onclick="savePocketForm('${payload.accId}','${payload.pkId || ''}')">Save</button>
      <button class="btn ghost" onclick="closeModal()">Cancel</button>
    </div>`;
};
function savePocketForm(accId, pkId) {
  const name = document.getElementById('pf-name').value.trim();
  const savedRaw = document.getElementById('pf-saved').value.trim();
  const amountSaved = savedRaw === '' ? 0 : parseFloat(savedRaw.replace(',', '.'));
  if (!name) { alert('Give the pocket a name.'); return; }
  if (isNaN(amountSaved) || amountSaved < 0) { alert('The amount saved can\'t be below zero.'); return; }
  const targetRaw = document.getElementById('pf-target').value;
  const targetAmount = targetRaw === '' ? null : parseFloat(targetRaw);
  const icon = document.getElementById('pf-icon').value.trim() || '🎯';
  const selectedSwatch = document.querySelector('#app .modal .swatch-dot.selected');
  const color = selectedSwatch ? selectedSwatch.dataset.color : POCKET_COLORS[0];
  const acc = accountById(accId);
  // Interest (interest.js): kept as it was when that part of the form isn't there.
  const old = pkId ? acc.pockets.find(p => p.id === pkId) : null;
  const int = typeof readPocketInterestForm === 'function' ? readPocketInterestForm(acc, old && old.interest) : { interest: old ? old.interest : undefined };
  if (int.error) { alert(int.error); return; }
  if (old) {
    Object.assign(old, { name, targetAmount, icon, color }, balancesFromTx() ? {} : { amountSaved });
    if (int.interest) old.interest = int.interest; else delete old.interest;
  } else {
    acc.pockets.push(Object.assign({ id: uid('pk'), icon, name, amountSaved, targetAmount, color, createdAt: new Date().toISOString() }, int.interest ? { interest: int.interest } : {}));
  }
  save(); closeModal();
}
/* ===================== Budget ===================== */
/* Four sections: Transactions, Totals, Planning (recurring, forecast, budgets) and
   Setup (categories & rules, import). Every old tab id still works with setBudgetTab(). */
function budgetGroups() {
  return [
    { id: 'transactions', label: 'Transactions', tabs: [{ id: 'transactions', label: 'Transactions' }] },
    { id: 'totals', label: 'Totals', tabs: [{ id: 'totals', label: 'Totals' }] },
    { id: 'planning', label: 'Planning', tabs: [
      { id: 'recurring', label: 'Recurring' },
      ...(typeof budgetForecastTab === 'function' ? [{ id: 'forecast', label: 'Forecast' }] : []),
      ...(budgetLimitsOn() ? [{ id: 'budgets', label: 'Budgets' }] : []),
    ] },
    { id: 'shops', label: 'Where you shop', tabs: [{ id: 'shops', label: 'Where you shop' }] },
    { id: 'close', label: 'Accounts & close', tabs: [{ id: 'close', label: 'Accounts & close' }] },
    { id: 'setup', label: 'Setup', tabs: [{ id: 'categories', label: 'Categories & rules' }, { id: 'import', label: 'Imports' }] },
  ];
}
function budgetGroupOf(tab) { return budgetGroups().find(g => g.tabs.some(t => t.id === tab)) || budgetGroups()[0]; }
function setBudgetGroup(id) {
  const g = budgetGroups().find(x => x.id === id);
  if (!g) return;
  ui.budgetLastTab = ui.budgetLastTab || {};
  const last = ui.budgetLastTab[id];
  setBudgetTab(g.tabs.some(t => t.id === last) ? last : g.tabs[0].id);
}
function renderBudget() {
  if (ui.budgetTab === 'budgets' && !budgetLimitsOn()) ui.budgetTab = 'transactions';
  if (!ui.budgetTab || !budgetGroups().some(g => g.tabs.some(t => t.id === ui.budgetTab))) ui.budgetTab = 'transactions';
  const group = budgetGroupOf(ui.budgetTab);
  return `
  <div class="page surface-light">
    <div class="page-head">
      <div><h1 class="page-title">Budget</h1><div class="page-subtitle">${data.budgetTransactions.length} transaction${data.budgetTransactions.length !== 1 ? 's' : ''} logged${typeof inboxCount === 'function' && inboxCount() ? ` · <button class="link-btn bt-inbox" onclick="openInbox()">${inboxCount()} in the inbox to review</button>` : ''}</div></div>
    </div>
    ${typeof budgetCleanOn === 'function' && budgetCleanOn() ? '' : `${typeof cardsHtml === 'function' ? cardsHtml() : ''}
    ${typeof completedGoalsHtml === 'function' ? completedGoalsHtml() : ''}`}
    ${ui.budgetTab === 'transactions'
      ? (typeof budgetHubHtml === 'function' && !(typeof budgetCleanOn === 'function' && budgetCleanOn()) ? budgetHubHtml() : '') // the clean layout puts it under the month
      : typeof budgetViewHeadHtml === 'function' ? budgetViewHeadHtml(group) : ''}
    ${ui.budgetTab === 'transactions' ? budgetTransactionsTab() : ''}
    ${ui.budgetTab === 'shops' && typeof shopsViewHtml === 'function' ? shopsViewHtml() : ''}
    ${ui.budgetTab === 'close' && typeof monthCloseViewHtml === 'function' ? monthCloseViewHtml() : ''}
    ${ui.budgetTab === 'recurring' ? budgetRecurringTab() : ''}
    ${ui.budgetTab === 'forecast' && typeof budgetForecastTab === 'function' ? budgetForecastTab() : ''}
    ${ui.budgetTab === 'totals' ? budgetTotalsTab() : ''}
    ${ui.budgetTab === 'budgets' && budgetLimitsOn() ? budgetLimitsTab() : ''}
    ${ui.budgetTab === 'categories' ? `<div class="card">${categoryEditorHtml()}</div>${typeof rulesCardHtml === 'function' ? rulesCardHtml() : ''}` : ''}
    ${ui.budgetTab === 'import' ? (typeof budgetImportTab === 'function' ? budgetImportTab() : '') : ''}
  </div>`;
}
function toggleHideTransfers() { data.settings.hideTransfers = !data.settings.hideTransfers; save(); render(); }
function togglePocketMoves() { data.settings.showPocketMoves = !data.settings.showPocketMoves; save(); render(); }
function setBudgetTab(t) {
  if (t === 'plan') { goPage('income'); return; } // the Income plan is its own page (Money → Income plan) since 2 Nov 2026
  ui.budgetTab = t === 'budgets' && !budgetLimitsOn() ? 'transactions' : t;
  ui.txSelect = null;
  ui.budgetLastTab = ui.budgetLastTab || {};
  ui.budgetLastTab[budgetGroupOf(ui.budgetTab).id] = ui.budgetTab;
  render();
}

function budgetTransactionsTab() {
  const m = ui.budgetMonth;
  const allTxs = monthTransactions(m).slice().sort((a, b) => new Date(b.date) - new Date(a.date));
  // "Hide transfers": money moved between your own places drops out of the list (totals never
  // counted it anyway). Saved with your settings, so every device shows the list the same way.
  const hideTransfers = !!data.settings.hideTransfers;
  const transferCount = allTxs.filter(t => t.type === 'transfer').length;
  // Moves between the pockets of one account stay out of the list unless you ask for them.
  const pocketMoveCount = allTxs.filter(isPocketMove).length;
  const showPocketMoves = !!data.settings.showPocketMoves;
  const txs = hideTransfers ? allTxs.filter(t => t.type !== 'transfer') : showPocketMoves ? allTxs : allTxs.filter(t => !isPocketMove(t));
  const income = monthIncome(m), expenses = monthExpenses(m), balance = income - expenses;
  // A slice of a category chart picked: only that category (budget-live.js).
  const shown = typeof budgetFilterTxs === 'function' ? budgetFilterTxs(txs) : txs;
  const dayGroups = groupTransactionsByDay(shown);
  const picking = typeof bulkSelecting === 'function' && bulkSelecting(); // bulk.js: tick many, change them at once
  const trend = monthSpendTrend(m);
  // Read before investedCardHtml() consumes it: the category donuts animate on the same
  // occasions as the Invested card (arriving on the page, changing month).
  const animateCharts = !!ui.investedAnimate;
  const expenseSegments = categorySpendingSegments(m, 'expense');
  const incomeSegments = categorySpendingSegments(m, 'income');
  const minMonth = budgetMinMonth();
  const atMin = m.getFullYear() === minMonth.getFullYear() && m.getMonth() === minMonth.getMonth();
  const investedCardHtmlStr = investedCardHtml(m);
  const monthName = m.toLocaleDateString('en-GB', { month: 'long' });
  const invested = monthInvested(m).net;
  const chartsOpen = budgetChartsOpen();
  // The parts of the tab, drawn in your order (Arrange, budget-live.js).
  const charts = {
    category: categoryFoldHtml(m, expenseSegments, incomeSegments, animateCharts),
    invested: investedCardHtmlStr,
    trend: `<div class="card" style="margin-bottom:20px;">
        <div class="eyebrow">Spending trend</div>
        <div style="font-size:12px;opacity:.6;">${fmtMoney(trend.total)} ${trend.isCurrentMonth ? 'so far' : 'spent'}${trend.compare.length ? ` · last month ${fmtMoney(trend.compareAtSameDay)}${trend.isCurrentMonth ? ' by this day' : ''}` : ''}</div>
        ${trendChartOrPlaceholder(trend.points, 120, { xMin: 1, xMax: trend.daysInMonth, zeroBase: true, compare: trend.compare, compareLabel: 'Last month', valueSuffix: ' spent', endLabel: trend.endLabel }, 'No spending logged yet this month.')}
      </div>`,
    cashflow: `<div class="card" style="margin-bottom:20px;">
        <div class="eyebrow" style="margin-bottom:14px;">Income vs expenses</div>
        ${cashflowBarsHtml(m)}
      </div>`,
  };
  const inOrder = (parts, kind) => (typeof budgetLayoutHtml === 'function' ? budgetLayoutHtml(parts, kind) : Object.values(parts).join(''));
  const filtered = !!ui.txCatFilter;
  const parts = {
    months: budgetTimelineHtml(m),
    glance: typeof budgetGlanceHtml === 'function' ? budgetGlanceHtml(m) : '',
    summary: `
    <div class="card bt-summary">
      <div class="drill" onclick="drillMonth('in')"><div class="eyebrow">In</div><b class="positive">${fmtMoney(income)}</b></div>
      <div class="drill" onclick="drillMonth('out')"><div class="eyebrow">Out</div><b class="negative">${fmtMoney(expenses)}</b></div>
      <div class="drill" onclick="drillMonth('net')"><div class="eyebrow">Balance</div><b class="${balance >= 0 ? 'positive' : 'negative'}">${fmtMoney(balance)}</b></div>
      <div class="drill" onclick="drillMonth('invested')"><div class="eyebrow">Invested</div><b style="color:var(--accent-1);">${fmtMoney(invested)}</b></div>
    </div>`,
    budgets: budgetsGlanceHtml(m),
    review: toReviewBannerHtml(),
    actions: `
    <div class="bt-actions">
      <button class="btn primary" onclick="openTxForm()">${ic('plus', 15)} Add transaction</button>
      <button class="btn" onclick="setBudgetTab('import')" title="Add many income &amp; expenses at once from an Excel or CSV file">Import</button>
      <button class="btn" onclick="exportBudgetTransactionsExcel()" title="Every logged transaction — date, type, category, sub-category, amount, and more">Export</button>
      ${typeof openBudgetArrange === 'function' ? `<button class="btn" onclick="openBudgetArrange()" title="Put the parts of this page in your order">${ic('grip', 15)} Layout</button>` : ''}
    </div>`,
    charts: `
    <div class="card bt-charts ${chartsOpen ? 'open' : ''}">
      <button class="bt-charts-head" onclick="toggleBudgetCharts()" aria-expanded="${chartsOpen}">
        <span style="min-width:0;"><span class="eyebrow" style="margin:0;">Charts for ${escHtml(monthName)}</span><span class="bt-charts-sub">By category, spending trend, invested, income vs expenses · tap a category or a month</span></span>
        <span aria-hidden="true">${chartsOpen ? '⌃' : '⌄'}</span>
      </button>
      ${chartsOpen ? `<div class="bt-charts-body">${inOrder(charts, 'charts')}</div>` : ''}
    </div>`,
    list: `
    <div class="tx-list-tools">
      <div class="eyebrow" style="margin:0;">${shown.length} transaction${shown.length === 1 ? '' : 's'}${hideTransfers && transferCount ? ` · ${transferCount} transfer${transferCount === 1 ? '' : 's'} hidden` : !hideTransfers && !showPocketMoves && pocketMoveCount ? ` · ${pocketMoveCount} pocket move${pocketMoveCount === 1 ? '' : 's'} hidden` : ''}</div>
      <div class="row-flex" style="gap:14px;">
        <button class="btn small" onclick="bulkToggleMode()">${picking ? 'Done' : 'Select'}</button>
        ${pocketMoveCount && !hideTransfers ? `<label class="switch-row"><span>Show pocket moves</span><button class="toggle ${showPocketMoves ? 'on' : ''}" onclick="togglePocketMoves()" aria-label="Show pocket moves"></button></label>` : ''}
        <label class="switch-row"><span>Show transfers</span><button class="toggle ${hideTransfers ? '' : 'on'}" onclick="toggleHideTransfers()" aria-label="Show transfers"></button></label>
      </div>
    </div>
    ${filtered && typeof budgetFilterChipHtml === 'function' ? budgetFilterChipHtml(shown.length) : ''}
    ${dayGroups.length ? dayGroups.map(g => dayGroupHtml(g, picking)).join('') : filtered ? `
      <div class="card" style="margin-bottom:20px;"><div class="empty-state"><div class="title">Nothing in this category this month</div><div class="sub"><button class="link-btn" onclick="budgetFilterCat(ui.txCatFilter.kind, ui.txCatFilter.id)">Show every category</button></div></div></div>` : hideTransfers && transferCount ? `
      <div class="card" style="margin-bottom:20px;"><div class="empty-state"><div class="title">Only transfers this month</div><div class="sub">${transferCount} transfer${transferCount === 1 ? ' is' : 's are'} hidden. <button class="link-btn" onclick="toggleHideTransfers()">Show them</button></div></div></div>` : pocketMoveCount ? `
      <div class="card" style="margin-bottom:20px;"><div class="empty-state"><div class="title">Only pocket moves this month</div><div class="sub">${pocketMoveCount} move${pocketMoveCount === 1 ? ' is' : 's are'} hidden. <button class="link-btn" onclick="togglePocketMoves()">Show them</button></div></div></div>` : `
      <div class="card" style="margin-bottom:20px;"><div class="empty-state"><div class="emoji">📭</div><div class="title">No transactions yet for this month</div><div class="sub">Start tracking your finances by adding your first transaction.</div></div></div>`}`,
  };
  // The clean page (budget-live.js, the default since 5 Dec 2026); Layout → Classic keeps every part in your order.
  const body = typeof budgetCleanOn === 'function' && budgetCleanOn() ? budgetCleanHtml(m, parts) : inOrder(parts, 'sections');
  return `${body}
    ${picking ? bulkBarHtml(shown) : ''}`;
}
/* The month's charts sit in one fold under the summary; it remembers whether you left it open. */
const BUDGET_CHARTS_KEY = 'trackr-budget-charts';
// Kept with your data since 19 Dec 2026 (layout.js), so every device shows the same; this device's
// old choice (BUDGET_CHARTS_KEY) moved there once.
function budgetChartsOpen() { return typeof layoutIsCollapsed === 'function' ? !layoutIsCollapsed('budget:charts', true) : !!ui.budgetChartsOpen; }
function toggleBudgetCharts() {
  const open = !budgetChartsOpen();
  ui.budgetChartsOpen = open;
  if (typeof layoutSetCollapsed === 'function') layoutSetCollapsed('budget:charts', !open);
  render();
}

/* ===================== Learned categories =====================
   The category you gave a name before is reused: an exact name match first ("albert heijn"),
   otherwise a past name found inside a longer bank label ("ALBERT HEIJN 1234 AMSTERDAM"). The
   newest matching transaction wins, so re-categorising once is enough to change the habit. */
function learnedTxFor(name, type) {
  const k = txNameKey(name);
  if (!k) return null;
  const pool = data.budgetTransactions
    .filter(t => t.type === type && t.categoryId && !['inc_other', 'exp_other'].includes(t.categoryId) && t.comment)
    .sort((a, b) => (a.date < b.date ? 1 : -1));
  const exact = pool.find(t => txNameKey(t.comment) === k);
  if (exact) return exact;
  let best = null, bestLen = 0;
  pool.forEach(t => { const pk = txNameKey(t.comment); if (pk.length >= 4 && pk.length > bestLen && k.includes(pk)) { best = t; bestLen = pk.length; } });
  return best;
}

/* ===================== To review =====================
   Transactions whose category is only a guess: imported with a category learned from a similar
   name (part of the name matched) or with none at all ("Other"), plus anything left in "Other"
   over the last 90 days. Changing the category, or "Looks right", takes it off the list — and
   the category you pick is the one learned for that name next time. */
const REVIEW_OTHER_DAYS = 90;
function isToReview(t) {
  if (!t || t.type === 'transfer' || t.reviewed) return false;
  if (t.toReview) return true;
  if (!['exp_other', 'inc_other'].includes(t.categoryId)) return false;
  return t.date >= dateToYmd(new Date(appToday().getTime() - REVIEW_OTHER_DAYS * 86400000)) && t.date <= todayYmd();
}
function toReviewList() {
  return (data.budgetTransactions || []).filter(isToReview).sort((a, b) => (a.date < b.date ? 1 : -1));
}
function openToReview() { ui.modal = { type: 'toReview' }; render(); }
function reviewSetCategory(id, catId) {
  const t = data.budgetTransactions.find(x => x.id === id); if (!t || !catId) return;
  t.categoryId = catId; t.subCategoryId = null;
  delete t.toReview; t.reviewed = true;
  save(); render();
}
function reviewLooksRight(id) {
  const t = data.budgetTransactions.find(x => x.id === id); if (!t) return;
  delete t.toReview; t.reviewed = true;
  save(); render();
}
function reviewAllRight() {
  toReviewList().forEach(t => { delete t.toReview; t.reviewed = true; });
  save(); closeModal();
}
window.__modalRenderers.toReview = function () {
  const list = toReviewList();
  const why = t => t.toReview === 'partial' ? 'Guessed from a similar name' : t.toReview === 'none' ? 'No category found' : 'In "Other"';
  return `
    <div class="modal-head"><div class="modal-title">To review</div><button class="close-x" aria-label="Close" onclick="closeModal()">✕</button></div>
    ${list.length ? `<div style="font-size:13px;opacity:.7;margin-bottom:12px;">Categories Trackr wasn't sure about. Pick the right one, or keep it. Next time, that name gets the category you chose.</div>
    <div class="stack-gap-12">${list.slice(0, 60).map(t => `<div class="review-row">
      ${txAvatarHtml(t)}
      <div class="nm"><div class="nm-1">${escHtml(t.comment || '—')}</div><div class="nm-2">${escHtml(shortDay(t.date))} · <span class="${t.type === 'income' ? 'positive' : 'negative'}">${t.type === 'income' ? '+' : '−'}${fmtMoney(Math.abs(t.amount), t.currency)}</span> · ${why(t)}</div></div>
      <div class="review-acts">
        <select class="mini-select" aria-label="Category for ${escHtml(t.comment || 'this transaction')}" onchange="reviewSetCategory('${t.id}', this.value)">${(data.categories[t.type] || []).map(c => `<option value="${escHtml(c.id)}" ${c.id === t.categoryId ? 'selected' : ''}>${escHtml((c.icon ? c.icon + ' ' : '') + c.name)}</option>`).join('')}</select>
        <button class="btn small" onclick="reviewLooksRight('${t.id}')">Looks right</button>
      </div>
    </div>`).join('')}</div>
    ${list.length > 60 ? `<div class="dim" style="margin-top:10px;">And ${list.length - 60} more.</div>` : ''}
    <div class="modal-actions"><button class="btn ghost" onclick="closeModal()">Later</button><button class="btn primary" onclick="reviewAllRight()">All look right</button></div>`
    : '<div class="empty-state"><div class="title">Nothing to review</div><div class="sub">Every category is one you chose or confirmed.</div></div>'}`;
};
function toReviewBannerHtml() {
  const n = toReviewList().length;
  return n ? `<button class="review-banner" onclick="openToReview()"><span>${n} transaction${n > 1 ? 's' : ''} to review</span><span class="dim">Categories Trackr wasn't sure about</span>${ic('chevronRight', 15)}</button>` : '';
}

/* ===================== Budgets per category =====================
   A monthly limit per expense category (data.budgetLimits = { categoryId: euros }). The Budget
   page shows how much of each is used, the pace for the rest of the month, and warns when a new
   expense takes a category past 80 % or 100 %. */
/* Budget → Budgets (monthly limits per category) is on unless you switch it off in
   Settings → Display → "Category budgets" (it was a beta until 2 Nov 2026). On, it shows the tab and everything that
   uses the limits (the summary on the Transactions tab, "left under the target" in Totals, the
   over-budget alerts, the recap's budget lines). The limits you set stay saved either way. */
function budgetLimitsOn() { return !!(data && data.settings) && data.settings.categoryBudgets !== false; }
function budgetLimits() { if (!data.budgetLimits || typeof data.budgetLimits !== 'object') data.budgetLimits = {}; return data.budgetLimits; }
function monthSpentByCategory(monthDate) {
  const out = {};
  monthTransactions(monthDate).filter(t => t.type === 'expense').forEach(t => { out[t.categoryId || '_none'] = (out[t.categoryId || '_none'] || 0) + txEUR(t); });
  return out;
}
/* Average monthly spending of a category over the 3 full months before this one — the suggested limit. */
function suggestedLimit(catId, monthDate) {
  let total = 0, months = 0;
  for (let i = 1; i <= 3; i++) {
    const d = new Date(monthDate.getFullYear(), monthDate.getMonth() - i, 1);
    if (d < budgetMinMonth()) break;
    months++;
    total += monthSpentByCategory(d)[catId] || 0;
  }
  if (!months || !total) return null;
  return Math.max(5, Math.ceil(total / months / 5) * 5);
}
function budgetStatus(catId, monthDate) {
  if (!budgetLimitsOn()) return null;
  const limit = parseFloat(budgetLimits()[catId]);
  if (!(limit > 0)) return null;
  const spent = monthSpentByCategory(monthDate)[catId] || 0;
  const today = appToday();
  const isCurrent = monthDate.getFullYear() === today.getFullYear() && monthDate.getMonth() === today.getMonth();
  const days = new Date(monthDate.getFullYear(), monthDate.getMonth() + 1, 0).getDate();
  const pace = isCurrent && today.getDate() > 2 ? spent / today.getDate() * days : null;
  const pct = spent / limit * 100;
  return { limit, spent, left: limit - spent, pct, pace, level: pct >= 100 ? 'over' : pct >= 80 ? 'near' : 'ok', isCurrent };
}
function setBudgetLimit(catId, value) {
  const v = parseFloat(String(value).replace(',', '.'));
  if (v > 0) budgetLimits()[catId] = Math.round(v * 100) / 100; else delete budgetLimits()[catId];
  save(); render();
}
function suggestAllBudgets() {
  const m = ui.budgetMonth;
  let n = 0;
  (data.categories.expense || []).forEach(c => { if (budgetLimits()[c.id]) return; const s = suggestedLimit(c.id, m); if (s) { budgetLimits()[c.id] = s; n++; } });
  if (!n) { alert('Not enough spending in the last 3 months to suggest limits yet — set them by hand.'); return; }
  save(); render();
}
const budgetBarColor = level => (level === 'over' ? 'var(--negative)' : level === 'near' ? '#E8963C' : 'var(--positive)');
function budgetRowHtml(c, st) {
  const pctW = Math.min(100, st.pct);
  const status = st.level === 'over' ? `<span class="negative">${fmtMoney(-st.left)} over</span>` : `${fmtMoney(st.left)} left`;
  const pace = st.pace != null && st.level !== 'over' && st.pace > st.limit ? ` · <span style="color:#E8963C;">on pace for ${fmtMoney(st.pace)}</span>` : '';
  return `
    <div class="bl-row">
      <span class="totals-icon">${c.icon || ''}</span>
      <div style="flex:1;min-width:0;">
        <div class="row-flex" style="gap:8px;"><span class="totals-name ${typeof budgetFilterCat === 'function' ? 'bl-see' : ''}" ${typeof budgetFilterCat === 'function' ? `onclick="budgetFilterCat('expense','${c.id}')" title="See its transactions"` : ''}>${escHtml(c.name)}</span><span style="font-size:13px;white-space:nowrap;"><strong>${fmtMoney(st.spent)}</strong> <span style="opacity:.65;">of</span> <input class="bl-input" inputmode="decimal" value="${st.limit}" onchange="setBudgetLimit('${c.id}',this.value)" onkeydown="if(event.key==='Enter')this.blur();else if(event.key==='Escape'){this.value=this.defaultValue;this.blur();}" aria-label="Monthly limit for ${escHtml(c.name)}"></span></div>
        <div class="totals-bar" style="height:7px;"><span style="width:${pctW.toFixed(1)}%;background:${budgetBarColor(st.level)};"></span></div>
        <div class="totals-sub">${Math.round(st.pct)}% used · ${status}${pace}</div>
      </div>
      ${typeof removeBudget === 'function' ? `<button class="icon-btn-round bl-remove" aria-label="Remove the budget for ${escHtml(c.name)}" title="Remove this budget" onclick="removeBudget('${c.id}')">${ic('x', 13)}</button>` : ''}
    </div>`;
}
function budgetLimitsTab() {
  const m = ui.budgetMonth;
  const cats = data.categories.expense || [];
  const withLimit = cats.map(c => ({ c, st: budgetStatus(c.id, m) })).filter(x => x.st).sort((a, b) => b.st.pct - a.st.pct);
  const without = cats.filter(c => !budgetLimits()[c.id]);
  const planned = withLimit.reduce((s, x) => s + x.st.limit, 0), spent = withLimit.reduce((s, x) => s + x.st.spent, 0);
  const over = withLimit.filter(x => x.st.level === 'over').length;
  const minMonth = budgetMinMonth();
  const atMin = m.getFullYear() === minMonth.getFullYear() && m.getMonth() === minMonth.getMonth();
  return `
    ${budgetTimelineHtml(m)}
    ${withLimit.length ? `
    <div class="card" style="margin-bottom:16px;">
      <div class="row-flex" style="align-items:baseline;"><div class="eyebrow">Planned this month</div><div style="font-size:13px;opacity:.7;">${over ? `<span class="negative">${over} over</span>` : 'all on track'}</div></div>
      <div style="font-size:24px;font-weight:800;margin-top:4px;">${fmtMoney(spent)} <span style="font-size:15px;font-weight:500;opacity:.65;">of ${fmtMoney(planned)}</span></div>
      <div class="totals-bar" style="height:8px;margin-top:8px;"><span style="width:${Math.min(100, planned ? spent / planned * 100 : 0).toFixed(1)}%;background:${budgetBarColor(spent > planned ? 'over' : spent > planned * 0.8 ? 'near' : 'ok')};"></span></div>
      <div class="totals-sub" style="margin-top:4px;">${planned - spent >= 0 ? `${fmtMoney(planned - spent)} left to spend in these categories` : `${fmtMoney(spent - planned)} over your plan`}</div>
    </div>
    <div class="card" style="margin-bottom:16px;"><div class="row-flex" style="margin-bottom:8px;"><div class="eyebrow">Your budgets</div>${typeof openBudgetPick === 'function' ? `<button class="btn small" onclick="openBudgetPick()">Choose categories</button>` : ''}</div><div class="totals-list">${withLimit.map(x => budgetRowHtml(x.c, x.st)).join('')}</div>
      <div style="font-size:11.5px;opacity:.65;margin-top:8px;">Tap an amount to change it; × removes the budget (the category stays). Orange from 80%, red past 100%.</div></div>` : `
    <div class="card" style="margin-bottom:16px;"><div class="empty-state"><div class="emoji">🎯</div><div class="title">Set your monthly budgets</div>
      <div class="sub">Give a category a limit (e.g. €250 for groceries) and see how much is left as the month goes on.</div>
      ${typeof openBudgetPick === 'function' ? `<button class="btn primary" style="margin-top:14px;" onclick="openBudgetPick()">Choose categories</button><br>` : ''}<button class="btn ${typeof openBudgetPick === 'function' ? 'ghost small' : 'primary'}" style="margin-top:10px;" onclick="suggestAllBudgets()">Suggest budgets for every category</button></div></div>`}
    ${without.length ? `
    <div class="card">
      <div class="row-flex" style="margin-bottom:10px;"><div class="eyebrow">Add a budget</div>${withLimit.length && typeof openBudgetPick === 'function' ? `<button class="btn small" onclick="openBudgetPick()">Choose…</button>` : ''}</div>
      <div class="tx-chips">${without.map(c => { const sg = suggestedLimit(c.id, m); return `<button type="button" class="chip" style="cursor:pointer;" onclick="addBudgetFor('${c.id}', ${sg || 0})">${c.icon || ''} ${escHtml(c.name)}${sg ? ` <span style="opacity:.65;font-weight:500;">~${fmtMoney(sg)}</span>` : ''}</button>`; }).join('')}</div>
      <div style="font-size:11.5px;opacity:.65;margin-top:8px;">The amount shown is your average over the last 3 months.</div>
    </div>` : ''}`;
}
function addBudgetFor(catId, suggested) {
  const c = (data.categories.expense || []).find(x => x.id === catId);
  const v = prompt(`Monthly budget for ${c ? c.name : 'this category'} (€)`, suggested ? String(suggested) : '');
  if (v == null) return;
  setBudgetLimit(catId, v);
}
/* A small card on the Transactions tab: the budgets closest to their limit. */
function budgetsGlanceHtml(m) {
  const list = (data.categories.expense || []).map(c => ({ c, st: budgetStatus(c.id, m) })).filter(x => x.st).sort((a, b) => b.st.pct - a.st.pct).slice(0, 3);
  if (!list.length) return '';
  return `
    <div class="card" style="margin-bottom:20px;cursor:pointer;" onclick="setBudgetTab('budgets')">
      <div class="row-flex" style="margin-bottom:8px;"><div class="eyebrow">Budgets</div><span style="font-size:12px;opacity:.65;">all budgets ›</span></div>
      ${list.map(x => `<div style="margin-top:8px;"><div class="row-flex" style="font-size:13px;"><span>${x.c.icon || ''} ${escHtml(x.c.name)}</span><span><strong>${fmtMoney(x.st.spent)}</strong> <span style="opacity:.65;">/ ${fmtMoney(x.st.limit)}</span></span></div>
        <div class="totals-bar" style="height:6px;margin-bottom:0;"><span style="width:${Math.min(100, x.st.pct).toFixed(1)}%;background:${budgetBarColor(x.st.level)};"></span></div></div>`).join('')}
    </div>`;
}
/* After saving an expense: a heads-up when it takes its category past 80 % or 100 %. */
function budgetCheckAfterSave(record, before) {
  if (!record || record.type !== 'expense' || typeof safetyToast !== 'function') return;
  if (!(data.settings.notifications || {}).budgetLimitAlerts) return;
  const d = ymdToDate(record.date);
  const st = budgetStatus(record.categoryId, new Date(d.getFullYear(), d.getMonth(), 1));
  if (!st) return;
  const prevPct = st.limit ? (st.spent - (before || 0)) / st.limit * 100 : 0;
  const c = categoryById('expense', record.categoryId);
  const ym = String(record.date).slice(0, 7);
  if (typeof notifyLog === 'function') {
    if (st.pct >= 100 && prevPct < 100) notifyLog({ key: `budget:${record.categoryId}:${ym}:100`, kind: 'budget', category: c ? c.name : 'Budget', spent: st.spent, limit: st.limit, pct: st.pct, over: true });
    else if (st.pct >= 80 && prevPct < 80) notifyLog({ key: `budget:${record.categoryId}:${ym}:80`, kind: 'budget', category: c ? c.name : 'Budget', spent: st.spent, limit: st.limit, pct: st.pct, over: false });
  }
  if (st.pct >= 100 && prevPct < 100) safetyToast(`<span>${escHtml(c ? c.name : 'Budget')}: ${fmtMoney(st.spent)} of ${fmtMoney(st.limit)} — over budget this month.</span>`, { ms: 6000 });
  else if (st.pct >= 80 && prevPct < 80) safetyToast(`<span>${escHtml(c ? c.name : 'Budget')}: ${Math.round(st.pct)}% of your ${fmtMoney(st.limit)} budget used — ${fmtMoney(st.left)} left.</span>`, { ms: 6000 });
}

/* ===================== Monthly recap =====================
   One screen per month: what came in, what went out, what you kept, compared with the month
   before; the top categories, the biggest expense, the budgets, the change in net worth, and
   the recurring payments coming up. Offered on the Dashboard in the first days of a month. */
const RECAP_SEEN_KEY = 'trackr-recap-seen';
function monthRecapData(monthDate) {
  const txs = monthTransactions(monthDate);
  const sum = type => txs.filter(t => t.type === type).reduce((s, t) => s + txEUR(t), 0);
  const income = sum('income'), expenses = sum('expense');
  const prev = new Date(monthDate.getFullYear(), monthDate.getMonth() - 1, 1);
  const prevExp = prev >= budgetMinMonth() ? monthTransactions(prev).filter(t => t.type === 'expense').reduce((s, t) => s + txEUR(t), 0) : null;
  const top = categorySpendingSegments(monthDate, 'expense').slice(0, 3);
  const biggest = txs.filter(t => t.type === 'expense').sort((a, b) => toEUR(b.amount, b.currency) - toEUR(a.amount, a.currency))[0] || null;
  const budgets = (data.categories.expense || []).map(c => ({ c, st: budgetStatus(c.id, monthDate) })).filter(x => x.st);
  const ym = `${monthDate.getFullYear()}-${String(monthDate.getMonth() + 1).padStart(2, '0')}`;
  const hist = (typeof historyLive === 'function' ? historyLive() : data.history || []).filter(h => h.date.startsWith(ym));
  const nwChange = hist.length >= 2 ? hist[hist.length - 1].netWorth - hist[0].netWorth : null;
  const next = new Date(monthDate.getFullYear(), monthDate.getMonth() + 1, 1);
  const nextYm = `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, '0')}`;
  const upcoming = typeof activeRecurringSeries === 'function'
    ? activeRecurringSeries().map(x => ({ x, date: recurringDueDate(nextYm, x.st.day) })).filter(u => u.date >= todayYmd() || u.date.startsWith(nextYm)).filter(u => u.date.startsWith(nextYm) && !(u.x.st.until && u.date > u.x.st.until))
    : [];
  return { monthDate, income, expenses, saved: income - expenses, rate: income ? (income - expenses) / income * 100 : null, prevExp, top, biggest, budgets, nwChange, upcoming, count: txs.length };
}
function openRecap(year, month) {
  const d = year != null ? new Date(year, month, 1) : (() => { const t = appToday(); return new Date(t.getFullYear(), t.getMonth() - 1, 1); })();
  try { localStorage.setItem(RECAP_SEEN_KEY, `${d.getFullYear()}-${d.getMonth()}`); } catch (e) {}
  ui.modal = { type: 'recap', payload: { y: d.getFullYear(), m: d.getMonth() } };
  render();
}
window.__modalRenderers.recap = function (p) {
  const R = monthRecapData(new Date(p.y, p.m, 1));
  const next = new Date(p.y, p.m + 1, 1);
  const cmp = R.prevExp ? (R.expenses - R.prevExp) / R.prevExp * 100 : null;
  const kept = R.budgets.filter(b => b.st.level !== 'over'), over = R.budgets.filter(b => b.st.level === 'over');
  const upcomingTotal = R.upcoming.reduce((s, u) => s + (u.x.model.type === 'expense' ? toEUR(u.x.model.amount, u.x.model.currency) : 0), 0);
  return `
    <div class="modal-head"><div class="modal-title">${monthLabel(R.monthDate)}</div><button class="close-x" aria-label="Close" onclick="closeModal()">✕</button></div>
    ${!R.count ? '<div style="opacity:.6;">Nothing logged that month.</div>' : `
    <div class="recap-stats">
      <div><div class="eyebrow">Received</div><div class="recap-num positive">${fmtMoney(R.income)}</div></div>
      <div><div class="eyebrow">Spent</div><div class="recap-num negative">${fmtMoney(R.expenses)}</div></div>
      <div><div class="eyebrow">Kept</div><div class="recap-num ${R.saved >= 0 ? 'positive' : 'negative'}">${fmtMoney(R.saved)}</div>${R.rate != null ? `<div class="recap-sub">${Math.round(R.rate)}% of what came in</div>` : ''}</div>
    </div>
    ${cmp != null ? `<div class="recap-line">You spent <strong class="${cmp <= 0 ? 'positive' : 'negative'}">${Math.abs(Math.round(cmp))}% ${cmp <= 0 ? 'less' : 'more'}</strong> than in ${new Date(p.y, p.m - 1, 1).toLocaleDateString('en-GB', { month: 'long' })}.</div>` : ''}
    ${R.top.length ? `<div class="tx-label" style="margin-top:14px;">Where the money went</div>
      ${R.top.map(s => `<div style="margin-top:8px;"><div class="row-flex" style="font-size:13.5px;"><span>${s.icon || ''} ${escHtml(s.label)}</span><strong>${fmtMoney(s.value)}</strong></div><div class="totals-bar" style="height:6px;margin-bottom:0;"><span style="width:${(R.expenses ? s.value / R.expenses * 100 : 0).toFixed(1)}%;background:${s.color};"></span></div></div>`).join('')}` : ''}
    ${R.biggest ? `<div class="recap-line">Biggest expense: <strong>${escHtml(R.biggest.comment || 'an expense')}</strong> — ${fmtMoney(toEUR(R.biggest.amount, R.biggest.currency))} on ${ymdToDate(R.biggest.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}.</div>` : ''}
    ${R.budgets.length ? `<div class="recap-line">Budgets: <strong>${kept.length} of ${R.budgets.length} kept</strong>${over.length ? ` · over in ${over.map(b => escHtml(b.c.name)).join(', ')}` : ''}.</div>` : ''}
    ${R.nwChange != null ? `<div class="recap-line">Net worth ${R.nwChange >= 0 ? 'up' : 'down'} <strong class="${R.nwChange >= 0 ? 'positive' : 'negative'}">${fmtMoney(Math.abs(R.nwChange))}</strong> over the month.</div>` : ''}`}
    ${R.upcoming.length ? `<div class="tx-label" style="margin-top:14px;">Coming up in ${next.toLocaleDateString('en-GB', { month: 'long' })}</div>
      ${R.upcoming.sort((a, b) => (a.date < b.date ? -1 : 1)).map(u => `<div class="row-flex" style="font-size:13px;margin-top:6px;"><span>${ymdToDate(u.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })} · ${escHtml(u.x.model.comment || 'Recurring')}</span><span class="${u.x.model.type === 'income' ? 'positive' : ''}">${u.x.model.type === 'income' ? '+' : '−'}${fmtMoney(toEUR(u.x.model.amount, u.x.model.currency))}</span></div>`).join('')}
      ${upcomingTotal ? `<div class="totals-sub" style="margin-top:6px;">${fmtMoney(upcomingTotal)} of fixed costs to plan for.</div>` : ''}` : ''}
    <div class="modal-actions">
      <button class="btn" onclick="openRecap(${new Date(p.y, p.m - 1, 1).getFullYear()},${new Date(p.y, p.m - 1, 1).getMonth()})">← ${new Date(p.y, p.m - 1, 1).toLocaleDateString('en-GB', { month: 'short' })}</button>
      <button class="btn primary" onclick="closeModal()">Done</button>
    </div>`;
};
/* On the Dashboard during the first 10 days of a month, until it's been opened. */
function recapBannerHtml() {
  const t = appToday();
  if (t.getDate() > 10) return '';
  const last = new Date(t.getFullYear(), t.getMonth() - 1, 1);
  if (last < budgetMinMonth()) return '';
  let seen = null;
  try { seen = localStorage.getItem(RECAP_SEEN_KEY); } catch (e) {}
  if (seen === `${last.getFullYear()}-${last.getMonth()}`) return '';
  if (!monthTransactions(last).length) return '';
  return `<div class="card recap-banner" onclick="openRecap()"><div style="flex:1;"><div style="font-weight:700;">Your ${last.toLocaleDateString('en-GB', { month: 'long' })} recap is ready</div><div style="font-size:12.5px;opacity:.65;">What came in, what went out, and what's coming up.</div></div><span style="opacity:.6;">›</span></div>`;
}

/* ---- Budget → Totals: how much went to / came from each category ----
   For the month on screen, the last 3 months, this year or everything, with each category's
   sub-categories one tap away. Transfers are left out (they move your own money). */
function budgetTotalsRange() {
  const p = ui.budgetTotalsPeriod || 'month';
  const m = ui.budgetMonth, today = todayYmd();
  const ym = (y, mo) => `${y}-${String(mo + 1).padStart(2, '0')}`;
  if (p === 'month') { const k = ym(m.getFullYear(), m.getMonth()); return { from: k + '-01', to: k + '-31', label: monthLabel(m), months: 1 }; }
  if (p === '3m') { const s0 = new Date(m.getFullYear(), m.getMonth() - 2, 1); return { from: ym(s0.getFullYear(), s0.getMonth()) + '-01', to: ym(m.getFullYear(), m.getMonth()) + '-31', label: `${s0.toLocaleDateString('en-GB', { month: 'short' })} – ${m.toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })}`, months: 3 }; }
  if (p === 'year') { const y = m.getFullYear(); return { from: `${y}-01-01`, to: `${y}-12-31`, label: String(y), months: y === appToday().getFullYear() ? appToday().getMonth() + 1 : 12 }; }
  const dates = data.budgetTransactions.map(t => t.date).filter(Boolean).sort();
  const first = dates[0] || today;
  const months = Math.max(1, (appToday().getFullYear() - ymdToDate(first).getFullYear()) * 12 + appToday().getMonth() - ymdToDate(first).getMonth() + 1);
  return { from: '0000-01-01', to: '9999-12-31', label: 'All time', months };
}
function budgetTotalsData(kind) {
  const r = budgetTotalsRange(), today = todayYmd();
  const txs = data.budgetTransactions.filter(t => t.type === kind && t.date >= r.from && t.date <= r.to && !(t.nature === 'Fixed' && t.date > today));
  const cats = {};
  txs.forEach(t => {
    const cat = categoryById(kind, t.categoryId);
    const key = cat ? cat.id : '_none';
    const c = cats[key] || (cats[key] = { id: key, name: cat ? cat.name : 'Uncategorized', icon: cat ? cat.icon : '❓', total: 0, count: 0, subs: {} });
    const eur = txEUR(t);
    c.total += eur; c.count++;
    const sub = cat ? (cat.subcategories || []).find(x => x.id === t.subCategoryId) : null;
    const sk = sub ? sub.id : '_none';
    const sc = c.subs[sk] || (c.subs[sk] = { name: sub ? sub.name : 'No sub-category', icon: sub ? sub.icon : '·', total: 0, count: 0 });
    sc.total += eur; sc.count++;
  });
  const list = Object.values(cats).sort((a, b) => b.total - a.total);
  return { list, total: list.reduce((s, c) => s + c.total, 0), range: r };
}
function setBudgetTotalsPeriod(p) { ui.budgetTotalsPeriod = p; render(); }
function toggleBudgetTotalsCat(key) { ui.budgetTotalsOpen = ui.budgetTotalsOpen || {}; ui.budgetTotalsOpen[key] = !ui.budgetTotalsOpen[key]; render(); }
function budgetTotalsSectionHtml(kind) {
  const d = budgetTotalsData(kind);
  const open = ui.budgetTotalsOpen || {};
  const isInc = kind === 'income';
  const perMonth = d.range.months > 1 ? ` · ${fmtMoney(d.total / d.range.months)}/month on average` : '';
  return `
    <div class="card" style="margin-bottom:20px;">
      <div class="row-flex" style="margin-bottom:12px;align-items:baseline;">
        <div class="eyebrow">${isInc ? 'Received' : 'Spent'} by category</div>
        <div style="font-weight:700;" class="${isInc ? 'positive' : 'negative'}">${isInc ? '+' : '−'}${fmtMoney(d.total)}<span style="font-weight:500;font-size:12px;opacity:.6;color:var(--light-text);">${perMonth}</span></div>
      </div>
      ${d.list.length ? `<div class="totals-list">${d.list.map(c => {
        const key = kind + ':' + c.id, pct = d.total ? c.total / d.total * 100 : 0;
        const subs = Object.entries(c.subs).map(([id, sc]) => Object.assign({ id }, sc)).sort((a, b) => b.total - a.total);
        return `
          <div class="totals-row" onclick="toggleBudgetTotalsCat('${key}')">
            <div class="totals-main">
              <span class="totals-icon">${c.icon || ''}</span>
              <div style="min-width:0;flex:1;">
                <div class="row-flex" style="gap:8px;"><span class="totals-name">${escHtml(c.name)}</span><strong>${fmtMoney(c.total)}</strong></div>
                <div class="totals-bar"><span style="width:${pct.toFixed(1)}%;background:${categoryChartColor(kind, c.id === '_none' ? null : c.id)};"></span></div>
                <div class="totals-sub">${pct.toFixed(0)}% · ${c.count} transaction${c.count === 1 ? '' : 's'}${d.range.months > 1 ? ` · ${fmtMoney(c.total / d.range.months)}/month` : ''} <span style="opacity:.7;">${open[key] ? '▴' : '▾'}</span></div>
                ${!isInc && typeof categoryTargetNote === 'function' ? categoryTargetNote(c.id, c.total, d.range.months) : ''}
              </div>
            </div>
            ${open[key] ? `<div class="totals-subs">${subs.map(sc => `<div class="row-flex drill-link" onclick="event.stopPropagation();drillCategory('${kind}','${c.id}','${sc.id}')"><span>${sc.icon || ''} ${escHtml(sc.name)} <span style="opacity:.5;">· ${sc.count}</span></span><span>${fmtMoney(sc.total)} <span style="opacity:.5;">${c.total ? (sc.total / c.total * 100).toFixed(0) : 0}%</span></span></div>`).join('')}<button class="link-btn" onclick="event.stopPropagation();drillCategory('${kind}','${c.id}')">See the ${c.count} transaction${c.count === 1 ? '' : 's'}</button></div>` : ''}
          </div>`;
      }).join('')}</div>` : `<div style="opacity:.5;font-size:13px;">Nothing ${isInc ? 'received' : 'spent'} in this period.</div>`}
    </div>`;
}
function budgetTotalsTab() {
  const p = ui.budgetTotalsPeriod || 'month';
  const r = budgetTotalsRange();
  const inc = budgetTotalsData('income').total, exp = budgetTotalsData('expense').total;
  const periods = [['month', 'Month'], ['3m', '3 months'], ['year', 'Year'], ['all', 'All time']];
  return `
    <div class="row-flex" style="margin-bottom:12px;flex-wrap:wrap;gap:10px;">
      <div class="chip-scroll" style="margin:0;">${periods.map(([k, l]) => `<span class="chip" style="cursor:pointer;${p === k ? 'background:var(--light-accent-1);border-color:var(--light-accent-1);color:var(--on-accent-1);' : ''}" onclick="setBudgetTotalsPeriod('${k}')">${l}</span>`).join('')}</div>
      ${p !== 'all' ? `<div style="display:flex;align-items:center;gap:8px;"><button class="icon-btn-round" onclick="shiftBudgetMonth(${p === 'year' ? -12 : p === '3m' ? -3 : -1})" aria-label="Previous">‹</button><div style="font-weight:700;">${escHtml(r.label)}</div><button class="icon-btn-round" onclick="shiftBudgetMonth(${p === 'year' ? 12 : p === '3m' ? 3 : 1})" aria-label="Next">›</button></div>` : `<div style="font-weight:700;">All time</div>`}
    </div>
    <div class="grid-3" style="margin-bottom:20px;">
      <div class="card drill" onclick="drillTotals('in')"><div class="eyebrow">Received</div><div style="font-size:20px;font-weight:700;" class="positive">${fmtMoney(inc)}</div></div>
      <div class="card drill" onclick="drillTotals('out')"><div class="eyebrow">Spent</div><div style="font-size:20px;font-weight:700;" class="negative">${fmtMoney(exp)}</div></div>
      <div class="card drill" onclick="drillTotals('net')"><div class="eyebrow">Left over</div><div style="font-size:20px;font-weight:700;" class="${inc - exp >= 0 ? 'positive' : 'negative'}">${fmtMoney(inc - exp)}</div></div>
    </div>
    ${p === 'year' && typeof openYearReview === 'function' ? `<button class="btn full" style="margin-bottom:16px;" onclick="openYearReview(${ui.budgetMonth.getFullYear()})">Your ${ui.budgetMonth.getFullYear()} in review</button>` : ''}
    ${p === 'month' ? `<button class="btn full" style="margin-bottom:16px;" onclick="openRecap(${ui.budgetMonth.getFullYear()},${ui.budgetMonth.getMonth()})">${escHtml(monthLabel(ui.budgetMonth))} recap</button>` : ''}
    ${typeof cashflowCardHtml === 'function' ? cashflowCardHtml() : ''}
    ${typeof budgetTotalsTabsHtml === 'function' ? budgetTotalsTabsHtml() : budgetTotalsSectionHtml('expense') + budgetTotalsSectionHtml('income')}
    <div style="font-size:12px;opacity:.65;">Tap a category to see its sub-categories. Transfers between your own accounts aren't counted.</div>`;
}
/* "By category" on the Budget page: closed by default to a single line (the biggest spending
   category), and rolls down to the two donuts when you tap it. Open/closed is remembered on this
   device. Toggling only touches this card (no full re-render), so the roll-down animates and the
   donuts sweep in each time it opens. */
const CAT_FOLD_KEY = 'trackr-cat-fold';
// Synced since 19 Dec 2026 (layout.js); this device's old choice (CAT_FOLD_KEY) moved there once.
function catFoldOpen() { return typeof layoutIsCollapsed === 'function' ? !layoutIsCollapsed('budget:categories', true) : false; }
function categoryFoldBodyHtml(expenseSegments, incomeSegments, animate) {
  return `<div class="donut-pair">
      ${categoryDonutCardHtml('Spending', expenseSegments, 'No expenses yet this month.', animate, 'expense')}
      ${categoryDonutCardHtml('Income', incomeSegments, 'No income yet this month.', animate, 'income')}
    </div>`;
}
function categoryFoldHtml(m, expenseSegments, incomeSegments, animate) {
  const open = catFoldOpen();
  const top = expenseSegments.slice().sort((a, b) => b.value - a.value)[0];
  const summary = top ? `Most spent: ${escHtml(top.label)} · ${fmtMoney(top.value)}` : 'No spending yet this month';
  return `
    <div class="card cat-fold ${open ? 'open' : ''}" id="cat-fold" style="margin-bottom:20px;">
      <button class="cat-fold-head" onclick="toggleCategoryFold()" aria-expanded="${open}">
        <span style="min-width:0;"><span class="eyebrow" style="display:block;">By category</span><span class="cat-fold-sum">${summary}</span></span>
        <span class="cat-fold-chev">${ic('chevronDown', 18)}</span>
      </button>
      <div class="cat-fold-body"><div class="cat-fold-inner" id="cat-fold-inner">${open ? categoryFoldBodyHtml(expenseSegments, incomeSegments, animate) : ''}</div></div>
    </div>`;
}
function toggleCategoryFold() {
  const open = !catFoldOpen();
  if (typeof layoutStore === 'function') { layoutStore().collapsed['budget:categories'] = !open; save(); } // no redraw: the fold animates below
  const card = document.getElementById('cat-fold'), inner = document.getElementById('cat-fold-inner');
  if (!card || !inner) { render(); return; }
  if (open) {
    const m = ui.budgetMonth;
    inner.innerHTML = categoryFoldBodyHtml(categorySpendingSegments(m, 'expense'), categorySpendingSegments(m, 'income'), true);
    if (typeof dimBigCents === 'function') dimBigCents(inner);
  }
  card.classList.toggle('open', open);
  card.querySelector('.cat-fold-head').setAttribute('aria-expanded', String(open));
}
/* kind: tap a slice or a line and the list below shows that category only (budget-live.js). */
function categoryDonutCardHtml(title, segments, emptyText, animate, kind) {
  const total = segments.reduce((s, x) => s + x.value, 0) || 1;
  const tap = kind && typeof budgetFilterCat === 'function';
  const picked = tap && ui.txCatFilter && ui.txCatFilter.kind === kind;
  const isOn = s => picked && budgetCatFilterOn(kind, s.id);
  const limit = s => { const st = kind === 'expense' && s.id ? budgetStatus(s.id, ui.budgetMonth) : null; return st ? ` <span class="${st.level === 'over' ? 'negative' : 'dim'}">of ${fmtMoney(st.limit)}</span>` : ''; };
  return `
    <div class="card donut-card ${animate ? 'donut-card-anim' : ''} ${picked ? 'donut-picked' : ''}">
      <div class="eyebrow" style="margin-bottom:14px;">${title}</div>
      ${segments.length ? `
        <div class="donut-body">
          <div class="donut-tap" ${tap ? `onclick="budgetDonutTap(event,'${kind}')" data-plain` : ''}>${svgDonut(picked ? segments.map(s => (isOn(s) ? s : Object.assign({}, s, { color: `color-mix(in srgb, ${s.color} 25%, transparent)` }))) : segments, { size: 140, stroke: 22, animate })}</div>
          <div class="stack-gap-8 donut-legend">
            ${segments.map((s, i) => `<div class="donut-legend-row ${isOn(s) ? 'on' : ''}" style="animation-delay:${150 + i * 55}ms;" title="${escHtml(s.label)} · ${fmtMoney(s.value)}"${tap ? ` onclick="budgetFilterCat('${kind}', ${s.id ? `'${escHtml(s.id)}'` : 'null'})" aria-pressed="${isOn(s)}"` : ''}><span class="donut-swatch" style="background:${s.color};"></span><span>${escHtml(s.label)} · <strong>${fmtMoney(s.value)}</strong>${limit(s)} · ${(s.value / total * 100).toFixed(0)}%</span></div>`).join('')}
          </div>
        </div>` : `<div style="opacity:.5;font-size:13px;">${emptyText}</div>`}
    </div>`;
}

/* ---- Invested this month ----
   Money that went to an investing place during the month: transfers into a stock broker or crypto
   exchange (net of anything taken back out to a bank/pocket), plus any expense you filed under
   Savings → Investment Contribution / Crypto Purchases. Broker-to-broker moves don't count — the
   money was already invested. (Stock/ETF holdings have no purchase date in this app, so buys
   themselves can't be dated; the money you send to the broker is the honest monthly signal.) */
const INVESTED_SUBCATEGORY_IDS = ['sc_investmentcontrib', 'sc_cryptobuy'];
/* What counts as invested: ONLY the transactions you tick "Count as investing" on (t.invest),
   one by one. Nothing is assumed from where the money went (a broker, an exchange, an account) or
   from its category (the user's rule, 18 Nov 2026). Old marks (an account's countsAsInvestment,
   the sub-categories above) stay in the data but no longer count by themselves. */
function isInvestingEndpoint(ref) {
  const p = parseTransferRef(ref) || {};
  return p.kind === 'brk' || p.kind === 'cx';
}
/* +1 money put into investing, −1 money taken back out of it, 0 not ticked. A ticked transfer
   that comes out of a broker or an exchange (and doesn't go to another) is money taken back. */
function txInvestSign(t) {
  if (!t || !t.invest) return 0;
  if (t.type === 'expense') return 1;
  if (t.type !== 'transfer') return 0;
  return isInvestingEndpoint(t.from) && !isInvestingEndpoint(t.to) ? -1 : 1;
}
/* In the transfer and expense forms: count this one transaction as investing? */
function txInvestToggleHtml(p) {
  if (p.type !== 'transfer' && p.type !== 'expense') return '';
  const on = p._invest != null ? !!p._invest : !!p.invest;
  const back = p.type === 'transfer' && txInvestSign({ type: 'transfer', invest: true, from: p.from, to: p.to }) < 0;
  return `<div class="tx-toggle-row" role="switch" aria-checked="${on}" aria-label="Count as investing" onclick="updateTxField('_invest', ${on ? 'false' : 'true'})">
    <div><div style="font-weight:600;">Count as investing</div><div style="font-size:12px;opacity:.65;">${back ? 'Only this transfer, as money taken back from investing' : 'Only this ' + (p.type === 'transfer' ? 'transfer' : 'expense') + ', as money invested'} (Budget, Totals, exports).</div></div>
    <div class="toggle ${on ? 'on' : ''}"></div>
  </div>`;
}
function monthInvested(monthDate) {
  let sent = 0, withdrawn = 0;
  monthTransactions(monthDate).forEach(t => {
    const k = txInvestSign(t);
    if (k > 0) sent += txEUR(t);
    else if (k < 0) withdrawn += txEUR(t);
  });
  return { sent, withdrawn, contributions: 0, net: sent - withdrawn };
}
function animateCountUp(elId, target, ms) {
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) { const e = document.getElementById(elId); if (e) e.textContent = fmtMoney(target); return; }
  const start = performance.now();
  const step = now => {
    const el = document.getElementById(elId);
    if (!el) return; // page was re-rendered away mid-animation
    const t = Math.min(1, (now - start) / ms);
    el.textContent = fmtMoney(target * (1 - Math.pow(1 - t, 3)));
    if (t < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
/* Minimalist: one big number and six slim bars. The entrance animation (count-up + bars growing
   in) plays only when you arrive at the page or change month — ui.investedAnimate is consumed
   here, so ordinary re-renders (opening a form, saving) never replay it. */
function investedCardHtml(monthDate) {
  const anim = !!ui.investedAnimate;
  ui.investedAnimate = false;
  const cur = monthInvested(monthDate);
  const months = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(monthDate.getFullYear(), monthDate.getMonth() - i, 1);
    if (d >= budgetMinMonth()) months.push(d);
  }
  const series = months.map(d => ({ d, v: Math.max(0, monthInvested(d).net) }));
  const maxV = Math.max(...series.map(x => x.v), 1);
  const caption = cur.sent || cur.withdrawn || cur.contributions
    ? [cur.sent + cur.contributions ? `${fmtMoney(cur.sent + cur.contributions)} sent` : '', cur.withdrawn ? `${fmtMoney(cur.withdrawn)} taken back` : ''].filter(Boolean).join(' · ')
    : 'Nothing counted as investing this month. Tick "Count as investing" on a transfer or an expense to see it here.';
  if (anim) setTimeout(() => animateCountUp('inv-num', cur.net, 900), 0);
  return `
    <div class="card inv-card ${anim ? 'anim' : ''}" style="margin-bottom:20px;">
      <div class="row-flex" style="align-items:flex-end;gap:24px;">
        <div class="inv-fade" style="min-width:0;">
          <div class="eyebrow">Invested · ${monthLabel(monthDate)}</div>
          <div id="inv-num" class="drill" onclick="drillMonth('invested')" style="font-size:30px;font-weight:700;letter-spacing:-.02em;line-height:1.15;">${fmtMoney(anim ? 0 : cur.net)}</div>
          <div style="font-size:12px;opacity:.65;margin-top:2px;">${caption}</div>
        </div>
        <div class="inv-bars">
          ${series.map((x, i) => {
            const active = x.d.getFullYear() === monthDate.getFullYear() && x.d.getMonth() === monthDate.getMonth();
            return `<div class="inv-col" title="${monthLabel(x.d)} · ${fmtMoney(x.v)}" style="cursor:pointer;" onclick="setBudgetMonthTo(${x.d.getFullYear()},${x.d.getMonth()})">
              <div class="inv-track"><div class="inv-bar" style="height:${x.v ? Math.max(6, x.v / maxV * 100) : 4}%;opacity:${active ? 1 : .28};animation-delay:${i * 70}ms;"></div></div>
              <div class="inv-lbl">${x.d.toLocaleDateString('en-US', { month: 'short' })}</div>
            </div>`;
          }).join('')}
        </div>
      </div>
    </div>`;
}

/* Rolling 6-month strip ending at the currently-viewed month (slides as you navigate further
   forward — never earlier than budgetMinMonth(), since no data exists before it) — click any
   pill to jump straight to that month, Revolut-style. Always includes every future month you
   page into, so the timeline naturally keeps extending as time passes. */
/* ---- Month timeline (Budget → Transactions) ----
   Every month from your first transaction to today, side by side: two small bars per month — what
   came in and what went out, on one scale for the whole strip — so the busy and the quiet months
   show at a glance. Tap a month to open it; ‹ › step one month; "This month" comes back to today.
   The strip scrolls by itself so the open month sits in the middle. Bars are sizes only: with the
   eye off, the amounts in the tooltips are hidden like everywhere else. */
function budgetMaxMonth() {
  const t = appToday();
  let max = new Date(t.getFullYear(), t.getMonth(), 1);
  (data.budgetTransactions || []).forEach(x => {
    if (x.nature === 'Fixed' && x.date > todayYmd()) return;   // an automatic entry that isn't due yet
    const d = ymdToDate(x.date);
    if (!isNaN(d)) { const m = new Date(d.getFullYear(), d.getMonth(), 1); if (m > max) max = m; }
  });
  return max;
}
function budgetTimelineHtml(m) {
  const min = budgetMinMonth(), max = budgetMaxMonth(), now = appToday();
  const months = [];
  for (let d = new Date(min); d <= max && months.length < 240; d = new Date(d.getFullYear(), d.getMonth() + 1, 1)) months.push(d);
  const sums = months.map(d => {
    const txs = monthTransactions(d);
    const sum = type => txs.filter(t => t.type === type).reduce((s, t) => s + txEUR(t), 0);
    return { d, inc: sum('income'), exp: sum('expense'), n: txs.length };
  });
  const top = Math.max(1, ...sums.map(x => Math.max(x.inc, x.exp)));
  const same = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth();
  const isNow = same(m, now), atMin = same(m, min) || m < min, atMax = same(m, max) || m > max;
  const cur = sums.find(x => same(x.d, m)) || { inc: 0, exp: 0, n: 0 };
  const daysLeft = isNow ? new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate() - now.getDate() : null;
  const h = v => (v > 0 ? Math.max(3, Math.round(v / top * 38)) : 0);
  setTimeout(budgetTimelineScroll, 0);
  return `
    <div class="bt card">
      <div class="bt-head">
        <button class="icon-btn-round" onclick="shiftBudgetMonth(-1)" ${atMin ? 'disabled' : ''} aria-label="Previous month">${ic('chevronLeft', 16)}</button>
        <div class="bt-title">
          <div class="bt-month">${escHtml(monthLabel(m))}</div>
          <div class="bt-sub">${[cur.n ? `${cur.n} transaction${cur.n === 1 ? '' : 's'}` : 'Nothing logged yet', daysLeft != null ? `${daysLeft} day${daysLeft === 1 ? '' : 's'} left` : ''].filter(Boolean).join(' · ')}</div>
        </div>
        <button class="icon-btn-round" onclick="shiftBudgetMonth(1)" ${atMax ? 'disabled' : ''} aria-label="Next month">${ic('chevronRight', 16)}</button>
      </div>
      <div class="bt-strip" id="bt-strip" role="tablist" aria-label="Months">
        ${sums.map((x, i) => {
          const on = same(x.d, m), first = i === 0 || x.d.getMonth() === 0;
          const tip = `${monthLabel(x.d)} — in ${fmtMoney(x.inc)}, out ${fmtMoney(x.exp)}`;
          return `<button class="bt-m ${on ? 'on' : ''} ${same(x.d, now) ? 'now' : ''} ${x.n ? '' : 'empty'}" role="tab" aria-selected="${on}" title="${escHtml(tip)}" onclick="setBudgetMonthTo(${x.d.getFullYear()},${x.d.getMonth()})">
            <span class="bt-y">${first ? x.d.getFullYear() : ''}</span>
            <span class="bt-bars"><i class="in" style="height:${h(x.inc)}px"></i><i class="out" style="height:${h(x.exp)}px"></i></span>
            <span class="bt-l">${x.d.toLocaleDateString('en-US', { month: 'short' })}</span>
          </button>`;
        }).join('')}
      </div>
      <div class="bt-foot">
        <span class="bt-key"><i class="in"></i>In</span><span class="bt-key"><i class="out"></i>Out</span>
        ${isNow ? '' : `<button class="link-btn" onclick="setBudgetMonthTo(${now.getFullYear()},${now.getMonth()})">This month</button>`}
      </div>
    </div>`;
}
/* Keeps the open month in the middle of the strip (smoothly when you move, at once on arrival). */
let budgetTimelineLast = null;
function budgetTimelineScroll() {
  const strip = document.getElementById('bt-strip');
  const on = strip && strip.querySelector('.bt-m.on');
  if (!on) return;
  const key = on.getAttribute('title');
  const left = on.offsetLeft - strip.clientWidth / 2 + on.offsetWidth / 2;
  const reduced = typeof motionReduced === 'function' && motionReduced();
  strip.scrollTo({ left, behavior: budgetTimelineLast && budgetTimelineLast !== key && !reduced ? 'smooth' : 'auto' });
  budgetTimelineLast = key;
}
function setBudgetMonthTo(year, month) {
  const d = new Date(year, month, 1);
  ui.budgetMonth = d < budgetMinMonth() ? budgetMinMonth() : d;
  ui.investedAnimate = true;
  render();
}

/* Cumulative expenses by day of month — a real running total from actual transaction dates,
   stopping at today for the current month (the axis still spans the whole month, so you can see
   how far through it you are), with last month's running total as a dashed comparison. */
function monthCumulativeExpenses(monthDate, upToDay) {
  const dayTotals = {};
  monthTransactions(monthDate).filter(t => t.type === 'expense').forEach(t => {
    const d = ymdToDate(t.date).getDate();
    dayTotals[d] = (dayTotals[d] || 0) + txEUR(t);
  });
  let running = 0;
  const out = [];
  for (let d = 1; d <= upToDay; d++) { running += (dayTotals[d] || 0); out.push(running); }
  return out;
}
function monthSpendTrend(monthDate) {
  const y = monthDate.getFullYear(), m = monthDate.getMonth();
  const daysInMonth = new Date(y, m + 1, 0).getDate();
  const today = appToday();
  const isCurrentMonth = y === today.getFullYear() && m === today.getMonth();
  const maxDay = isCurrentMonth ? today.getDate() : daysInMonth;
  const dayLabel = d => new Date(y, m, d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  const points = monthCumulativeExpenses(monthDate, maxDay).map((v, i) => ({ x: i + 1, value: v, label: dayLabel(i + 1) }));
  const prev = new Date(y, m - 1, 1);
  const prevDays = new Date(y, m, 0).getDate();
  const hasPrev = prev >= budgetMinMonth() && monthTransactions(prev).some(t => t.type === 'expense');
  const compare = hasPrev ? monthCumulativeExpenses(prev, Math.min(prevDays, daysInMonth)).map((v, i) => ({ x: i + 1, value: v })) : [];
  return {
    points, compare, daysInMonth, isCurrentMonth,
    total: points.length ? points[points.length - 1].value : 0,
    compareAtSameDay: compare.length ? compare[Math.min(maxDay, compare.length) - 1].value : 0,
    endLabel: dayLabel(daysInMonth),
  };
}

/* Groups (already date-sorted, descending) transactions into per-day buckets, preserving
   order — powers the Revolut-style "Today / Yesterday / 3 July" day sections. */
function groupTransactionsByDay(txs) {
  const groups = {}, order = [];
  txs.forEach(t => {
    if (!groups[t.date]) { groups[t.date] = []; order.push(t.date); }
    groups[t.date].push(t);
  });
  return order.map(date => ({ date, txs: groups[date] }));
}
function dayLabel(dateStr) {
  const d = ymdToDate(dateStr);
  const today = appToday();
  const yesterday = new Date(today); yesterday.setDate(yesterday.getDate() - 1);
  if (d.getTime() === today.getTime()) return 'Today';
  if (d.getTime() === yesterday.getTime()) return 'Yesterday';
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long' });
}
/* A transaction's amount in euros first, at the rate of its day (txEUR), with what was really paid
   in small under it when that was another currency (the user's choice, 18 Nov 2026: paying in CHF
   in Switzerland, "je lis tout en euros"). t: { amount, currency, date?, fxDay? }. sign: '+', '−',
   '-' or ''. Returns HTML. */
function fmtEurFirst(t, sign) {
  const s = sign || '', a = Math.abs(+t.amount || 0);
  if (!t.currency || t.currency === 'EUR') return s + fmtMoney(a);
  return `${s}${fmtMoney(Math.abs(txEUR(t)))}<span class="tx-orig">${s}${fmtMoney(a, t.currency)}</span>`;
}
function dayGroupHtml(group, picking) {
  const netEUR = group.txs.reduce((s, t) => s + txNetEUR(t), 0);
  return `
    <div class="row-flex" style="margin:18px 0 8px;">
      <div style="font-weight:700;font-size:14px;">${dayLabel(group.date)}</div>
      <div class="${netEUR >= 0 ? 'positive' : 'negative'}" style="font-weight:600;font-size:13px;">${netEUR >= 0 ? '+' : ''}${fmtMoney(netEUR)}</div>
    </div>
    <div class="card stack-gap-16 tx-day">
      ${group.txs.map(t => txRowDisplayHtml(t, picking)).join('')}
    </div>`;
}
/* Deterministic color from the app's existing full palette (see FULL_COLOR_PALETTE) — same
   label always gets the same color, without inventing a new ad-hoc color system. */
function hashColor(str) {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0;
  const flat = FULL_COLOR_PALETTE.flat();
  return flat[h % flat.length];
}
/* Avatar circle — shows the transaction's own logo if it has one (item 8: same img+fallback
   swap pattern as assetLogoHtml/logoImg elsewhere), else the category/sub-category's emoji
   (item 3) in a color derived from the transaction's label, plus a small income/expense badge.
   Never fabricates a merchant logo — only ever shows one the user actually set. */
/* The emoji a transfer borrows: the pocket it goes to (or comes from), else the cash wallet it
   fills or empties. null = none, so the plain ⇄ circle is shown. */
function transferEmoji(t) {
  for (const ref of [t.to, t.from]) {
    const ep = parseTransferRef(ref);
    if (ep && ep.kind === 'pk') {
      const a = accountById(ep.accountId), pk = a && (a.pockets || []).find(p => p.id === ep.pocketId);
      if (pk && pk.icon) return pk.icon;
    }
  }
  for (const ref of [t.to, t.from]) {
    const ep = parseTransferRef(ref);
    const a = ep && ep.kind === 'acc' ? accountById(ep.accountId) : null;
    if (a && isCashWallet(a)) return a.icon || '💵';
  }
  return null;
}
function txAvatarHtml(t) {
  if (t.type === 'transfer') {
    if (t.logo) return `<div style="position:relative;width:38px;height:38px;flex:none;"><img src="${escHtml(t.logo)}" alt="" style="width:38px;height:38px;border-radius:50%;object-fit:cover;background:var(--accent-soft);" onerror="this.style.visibility='hidden'"><span aria-hidden="true" style="position:absolute;right:-3px;bottom:-3px;display:flex;width:17px;height:17px;border-radius:50%;background:var(--light-accent-1);color:var(--on-accent-1);align-items:center;justify-content:center;font-size:10px;border:2px solid var(--dark-card);">⇄</span></div>`;
    const emoji = transferEmoji(t);
    if (emoji) {
      return `<div style="position:relative;width:38px;height:38px;flex:none;"><span style="display:flex;width:38px;height:38px;border-radius:50%;background:var(--accent-soft);align-items:center;justify-content:center;font-size:17px;">${escHtml(emoji)}</span><span aria-hidden="true" style="position:absolute;right:-3px;bottom:-3px;display:flex;width:17px;height:17px;border-radius:50%;background:var(--light-accent-1);color:var(--on-accent-1);align-items:center;justify-content:center;font-size:10px;border:2px solid var(--dark-card);">⇄</span></div>`;
    }
    return `<div style="position:relative;width:38px;height:38px;flex:none;"><span style="display:flex;width:38px;height:38px;border-radius:50%;background:var(--light-accent-1);color:var(--on-accent-1);align-items:center;justify-content:center;font-size:17px;">⇄</span></div>`;
  }
  const cat = categoryById(t.type === 'income' ? 'income' : 'expense', t.categoryId);
  const subcat = cat ? (cat.subcategories || []).find(s => s.id === t.subCategoryId) : null;
  const emoji = (subcat && subcat.icon) || (cat && cat.icon) || (t.type === 'income' ? '💰' : '💸');
  const label = t.comment || (cat ? cat.name : '?');
  const color = hashColor(label);
  const fallback = `<span style="display:${t.logo ? 'none' : 'flex'};width:38px;height:38px;border-radius:50%;background:${color};align-items:center;justify-content:center;font-size:17px;">${emoji}</span>`;
  const img = t.logo ? `<img src="${escHtml(t.logo)}" style="width:38px;height:38px;border-radius:50%;object-fit:cover;" onerror="this.style.display='none';this.nextElementSibling.style.display='flex';">` : '';
  return `<div style="position:relative;width:38px;height:38px;flex:none;">
    ${img}${fallback}
  </div>`;
}
function recurringTxTitle(t) {
  const st = data.recurring && data.recurring[t.recurringId];
  return st ? recurLabel(st) : 'Repeats';
}
function txRowDisplayHtml(t, picking) {
  // Selecting (bulk.js): a tap ticks the row, and there's no delete on each one.
  const tap = picking ? `bulkToggle('${t.id}')` : `openTxForm('${t.id}')`;
  const tick = picking ? bulkTickHtml(t) : '';
  const del = picking ? '' : `<button class="icon-btn-round" style="width:26px;height:26px;background:none;border:none;" aria-label="Delete this transaction" title="Delete" onclick="event.stopPropagation();deleteBudgetTx('${t.id}')">${ic('trash')}</button>`;
  // Tap the name or the amount to change it right here (budget-live.js); the rest opens the form.
  const live = !picking && typeof txInline === 'function';
  const il = (field, html, label) => (live ? `<span class="il" onclick="txInline(event,'${t.id}','${field}')" title="${label}">${html}</span>` : html);
  // Paid in another currency: shown in euros with the real amount under it; tapping it opens the form.
  const eurOnly = !t.currency || t.currency === 'EUR';
  if (t.type === 'transfer') {
    // Live labels, so a renamed pocket/broker shows its new name; falls back to the saved
    // snapshot if the place has since been deleted.
    const fromLabel = (transferEndpoint(t.from) || {}).label || t.fromLabel || '—';
    const toLabel = (transferEndpoint(t.to) || {}).label || t.toLabel || '—';
    return `
    <div class="row-flex tx-row" style="cursor:pointer;" onclick="${tap}" data-tx="${t.id}" data-tx-kind="transfer">
      <div style="display:flex;align-items:center;gap:12px;">
        ${tick}${txAvatarHtml(t)}
        <div>
          <div style="font-weight:600;font-size:14px;">${il('comment', escHtml(t.comment || 'Transfer'), 'Change the name')}${t.nature === 'Fixed' ? ` <span class="tx-rec" title="${escHtml(recurringTxTitle(t))}">↻</span>` : ''}</div>
          <div style="font-size:12px;opacity:.65;">${escHtml(fromLabel)} → ${escHtml(toLabel)}</div>
        </div>
      </div>
      <div style="display:flex;align-items:center;gap:4px;">
        <div style="font-weight:700;font-size:14.5px;color:var(--light-accent-1);text-align:right;">${eurOnly ? il('amount', fmtMoney(Math.abs(t.amount)), 'Change the amount') : fmtEurFirst(t)}</div>
        ${del}
      </div>
    </div>`;
  }
  const cat = categoryById(t.type === 'income' ? 'income' : 'expense', t.categoryId);
  const subcat = cat ? (cat.subcategories || []).find(s => s.id === t.subCategoryId) : null;
  const pm = paymentMethodById(t.paymentMethodId);
  const acc = t.accountId ? accountById(t.accountId) : null;
  const pk = txPocket(t);
  const label = t.comment || (cat ? cat.name : '—');
  const catLabel = subcat ? `${cat.name} · ${subcat.name}` : (cat ? cat.name : '');
  const subtitle = t.comment ? catLabel : (pm ? pm.name : '');
  return `
    <div class="row-flex tx-row" style="cursor:pointer;" onclick="${tap}" data-tx="${t.id}" data-tx-kind="${t.type}">
      <div style="display:flex;align-items:center;gap:12px;">
        ${tick}${txAvatarHtml(t)}
        <div>
          <div style="font-weight:600;font-size:14px;">${il('comment', escHtml(label), 'Change the name')}${t.nature === 'Fixed' ? ` <span class="tx-rec" title="${escHtml(recurringTxTitle(t))}">↻</span>` : ''}${(t.receipts || []).length ? ` <span class="tx-rec" title="Receipt attached" aria-label="Receipt attached">${ic('file', 12)}</span>` : ''}</div>
          <div style="font-size:12px;opacity:.65;">${escHtml(subtitle || '—')}${t.location ? ' · ' + escHtml(t.location) : ''}${acc ? ' · ' + escHtml(acc.name) : ''}${pk ? ' · ' + escHtml(pk.name) : ''}</div>
        </div>
      </div>
      <div style="display:flex;align-items:center;gap:4px;">
        <div class="${t.type === 'income' ? 'positive' : 'negative'}" style="font-weight:700;font-size:14.5px;text-align:right;">${eurOnly ? il('amount', `${t.type === 'income' ? '+' : '-'}${fmtMoney(Math.abs(t.amount))}`, 'Change the amount') : fmtEurFirst(t, t.type === 'income' ? '+' : '-')}</div>
        ${del}
      </div>
    </div>`;
}

/* ===================== Recurring income & expenses =====================
   A transaction marked "Fixed / Recurring" starts (or joins) a monthly series. Every month, once
   its day has arrived on this device's calendar (see todayYmd), the app adds that month's entry by
   itself — never earlier, so nothing shows up before the day it happens. The newest entry of a
   series is the model for the next ones: edit it to change the amount, day, account… from then
   on. A day that doesn't exist in a month (31st in November) falls on that month's last day.

   - Logging or importing the real entry for a month replaces the automatic one, so nothing is
     counted twice (e.g. importing the bank statement with your rent in it).
   - Deleting one month's entry doesn't bring it back (the app warns first); "Stop" in Budget →
     Recurring ends a series.
   - Series ids and automatic entries are built only from the data itself (no random ids, no
     timestamps), so two devices that both add the same month produce the identical result and
     sync without asking which version to keep.

   data.recurring[seriesId] = { day, lastMonth: 'YYYY-MM', stopped }, plus the rhythm when it isn't
   monthly (recurrence.js): an entry per date, not per month. */
function ymOf(ymd) { return String(ymd || '').slice(0, 7); }
function nextYm(ym) { const [y, m] = ym.split('-').map(Number); return m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, '0')}`; }
function recurringDueDate(ym, day) {
  const [y, m] = ym.split('-').map(Number);
  const last = new Date(y, m, 0).getDate();
  return `${ym}-${String(Math.min(day, last)).padStart(2, '0')}`;
}
function recurringSeriesKey(t) {
  // A transfer is known by where the money goes (two pockets can share a name).
  if (t.type === 'transfer') return 'rs_transfer_' + txNameKey('' + t.from + '_' + t.to) + (txNameKey(t.comment) ? '_' + txNameKey(t.comment) : '');
  return 'rs_' + t.type + '_' + (txNameKey(t.comment) || t.categoryId || 'none');
}
/* The entry a series repeats: its newest one, skipping amounts changed "for this month only". */
function recurringModel(id) {
  const occ = recurringOccurrences(id).filter(t => t.nature === 'Fixed');
  return occ.filter(t => !t.oneOff).pop() || occ.pop() || null;
}
/* One month's automatic entry, built only from the series (same result on every device). */
function recurringEntry(id, model, ym, day) {
  const entry = {
    id: `${id}_${ym}`, date: recurringDueDate(ym, day), type: model.type, categoryId: model.categoryId || null, subCategoryId: model.subCategoryId || null,
    nature: 'Fixed', paymentMethodId: model.paymentMethodId || null, accountId: model.accountId || null,
    currency: model.currency, amount: model.amount, comment: model.comment || '', location: model.location || '',
    description: model.description || '', logo: model.logo || '', impact: model.impact || '',
    recurringId: id, auto: true,
  };
  if (model.type === 'transfer') Object.assign(entry, { from: model.from, to: model.to, fromLabel: model.fromLabel || '', toLabel: model.toLabel || '' });
  if (model.pocketId) entry.pocketId = model.pocketId;
  return entry;
}
/* One date of a series that isn't monthly. More than once a month, nobody confirms each one. */
function recurringEntryOn(id, model, st, date) {
  const entry = Object.assign(recurringEntry(id, model, ymOf(date), +date.slice(8, 10)), { id: `${id}_${date}` });
  if (recurIsShort(st)) entry.confirmed = true;
  return entry;
}
/* A recurring transfer or pocket payment only happens if the pocket / broker / exchange it takes from holds enough. */
function recurringEntryFits(entry) {
  const src = txSource(entry);
  if (entry.type !== 'transfer') return !src || txSourceHolds(src, entry);
  if (!src || !transferEndpoint(entry.to)) return false;
  return txSourceHolds(src, entry);
}
function recurringOccurrences(seriesId) {
  return data.budgetTransactions.filter(t => t.recurringId === seriesId).sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : 0);
}
/* An early payment (22 Dec 2026, "si je reçois un virement en avance… que tout s'adapte"): a
   monthly item dated in the RECUR_EARLY_DAYS before next month's date, when this month already has
   its own and next month has none yet, is next month's. It then counts in that month's totals,
   that month isn't "To confirm" any more, the Forecast and payday move on to the one after. Its
   balance still moves on the day it came. Returns 'YYYY-MM' or ''. */
const RECUR_EARLY_DAYS = 10;
function txForMonthFits(forMonth, date) {
  const m = ymOf(date);
  return TX_YM_RE.test(forMonth || '') && (forMonth === m || forMonth === nextYm(m));
}
function recurringEarlyMonth(record, st, id) {
  if (!st || st.every || !record || !/^\d{4}-\d{2}-\d{2}$/.test(record.date || '')) return '';
  const m = ymOf(record.date), n = nextYm(m), due = recurringDueDate(n, st.day);
  const gap = Math.round((ymdToDate(due) - ymdToDate(record.date)) / 864e5);
  if (gap < 1 || gap > RECUR_EARLY_DAYS) return '';
  const others = data.budgetTransactions.filter(t => t.id !== record.id && t.recurringId === id);
  if (!others.some(t => txMonthKey(t) === m)) return '';
  if (others.some(t => txMonthKey(t) === n && !t.auto)) return '';
  return n;
}
/* A series ahead of this month (an early payment) goes back when that payment is deleted or put
   back in its own month, so next month is expected again (Forecast, To confirm, payday). */
function recurringTidyAhead() {
  const cur = todayYmd().slice(0, 7), ahead = Object.keys(data.recurring || {}).filter(id => data.recurring[id] && data.recurring[id].lastMonth > cur);
  if (!ahead.length) return;
  const top = {};
  data.budgetTransactions.forEach(t => { if (t.recurringId && ahead.includes(t.recurringId)) { const k = txMonthKey(t); if (!top[t.recurringId] || k > top[t.recurringId]) top[t.recurringId] = k; } });
  ahead.forEach(id => { const st = data.recurring[id], m = top[id] || ''; if (st.lastMonth > m) st.lastMonth = m > cur ? m : cur; });
}
/* The expense form: says which month an early payment counts for, and lets you pick the other one. */
function txEarlyNoteHtml(p) {
  if (!p || p.nature !== 'Fixed' || !p.date) return '';
  const id = p.recurringId || recurringSeriesKey(p), st = data.recurring && data.recurring[id];
  const cand = recurringEarlyMonth(p, st, id);
  const picked = p.forMonth && txForMonthFits(p.forMonth, p.date) ? p.forMonth : '';
  const own = ymOf(p.date), counts = picked || cand;
  if (!cand && (!picked || picked === own)) return '';
  const mName = ym => ymdToDate(ym + '-01').toLocaleDateString('en-GB', { month: 'long' });
  return counts && counts !== own
    ? `<div class="mcl-formnote tx-early" id="tx-early">${ic('calendar', 13)} <span>Came early: it counts for <b>${escHtml(mName(counts))}</b>, the month it was planned for. Your balance moves on ${escHtml(shortDay(p.date))}. <button type="button" class="link-btn" onclick="updateTxField('forMonth','${own}')">Count it in ${escHtml(mName(own))}</button></span></div>`
    : `<div class="mcl-formnote tx-early" id="tx-early">${ic('calendar', 13)} <span>Counts for ${escHtml(mName(own))}. <button type="button" class="link-btn" onclick="updateTxField('forMonth','${cand}')">It's ${escHtml(mName(cand))}'s, early</button></span></div>`;
}
/* Puts a just-saved (or imported) Fixed transaction into its series, replacing the automatic
   entry of the same month if there is one. Call after the record is in data.budgetTransactions.
   The series keeps its day (bank dates shift around weekends) unless opts.setDay — editing the
   newest entry by hand, which is how you move it to another day. */
function attachToRecurringSeries(record, opts) {
  if (!record) return;
  if (record.nature !== 'Fixed') { delete record.recurringId; delete record.auto; delete record.forMonth; return; }
  if (!data.recurring) data.recurring = {};
  const id = record.recurringId || recurringSeriesKey(record);
  record.recurringId = id;
  delete record.auto;
  const st = data.recurring[id] || (data.recurring[id] = { day: +record.date.slice(8, 10) || 1, lastMonth: ymOf(record.date), stopped: false });
  // Came a few days before next month's date, this month already paid: it's next month's, early.
  // A month you picked in the form stays while it fits the date (its own month or the next).
  if (record.forMonth && !txForMonthFits(record.forMonth, record.date)) delete record.forMonth;
  let early = '';
  if (!record.forMonth) { early = recurringEarlyMonth(record, st, id); if (early) record.forMonth = early; }
  if (record.forMonth && st.every) { delete record.forMonth; early = ''; } // monthly series only
  const month = txMonthKey(record);
  data.budgetTransactions
    .filter(t => t.id !== record.id && t.recurringId === id && t.auto && (recurIsShort(st) ? recurSameSlot(st, t.date, record.date) : txMonthKey(t) === month))
    .forEach(t => { applyTxToAccountBalance(t, -1); data.budgetTransactions = data.budgetTransactions.filter(x => x !== t); });
  const occ = recurringOccurrences(id), newest = occ[occ.length - 1];
  if (opts && opts.every) recurSet(st, opts.every, opts.days, newest.date > record.date ? newest.date : record.date);
  if (opts && opts.setDay && newest === record && !record.forMonth) {
    st.day = +record.date.slice(8, 10) || st.day;
    if (st.every === 'week' || st.every === '2weeks') st.from = record.date;
  }
  if (month > st.lastMonth) st.lastMonth = month;
  if (st.every && record.date > recurLast(st)) st.lastDate = record.date;
  // Its end, as set in the form (an older caller that doesn't say keeps it).
  if (opts && opts.until !== undefined) {
    if (opts.until) { st.until = opts.until; if (opts.times) st.times = opts.times; else delete st.times; } else { delete st.until; delete st.times; }
  }
  st.stopped = false;
  return { early };
}
/* Adds every entry that has come due since the last one, up to today. Returns how many. */
function runRecurring() {
  if (!data || !data.recurring) return 0;
  // Balances from transactions: nothing is added by itself any more; a due item waits for you
  // ("To confirm" in Budget → Recurring and Action required: Paid / Other amount / Missed).
  if (balancesFromTx()) return 0;
  const today = todayYmd(), thisMonth = ymOf(today);
  let added = 0;
  Object.keys(data.recurring).forEach(id => {
    const st = data.recurring[id];
    if (!st || st.stopped) return;
    const model = recurringModel(id);
    if (!model) return;
    if (st.every) {
      recurDates(st, recurAddDays(recurLast(st), 1), today).slice(-400).forEach(date => {
        Object.assign(st, { lastDate: date, lastMonth: ymOf(date) });
        if (data.budgetTransactions.some(t => t.recurringId === id && recurSameSlot(st, t.date, date))) return; // already logged by hand
        const entry = recurringEntryOn(id, model, st, date);
        if (!recurringEntryFits(entry)) return;
        data.budgetTransactions.push(entry);
        applyTxToAccountBalance(entry, 1);
        added++;
      });
      return;
    }
    let guard = 0;
    for (let ym = nextYm(st.lastMonth); ym <= thisMonth && guard < 24; ym = nextYm(ym), guard++) {
      const date = recurringDueDate(ym, st.day);
      if (date > today) break; // not yet — it appears on its day
      if (st.until && date > st.until) break; // it has ended
      st.lastMonth = ym;
      if (data.budgetTransactions.some(t => t.recurringId === id && txMonthKey(t) === ym)) continue; // already logged by hand (or early)
      const entry = recurringEntry(id, model, ym, st.day);
      if (!recurringEntryFits(entry)) continue; // not enough in the pocket: shows as missed
      data.budgetTransactions.push(entry);
      applyTxToAccountBalance(entry, 1);
      added++;
    }
  });
  return added;
}
/* Existing "Fixed / Recurring" transactions (logged before series existed) become series, picking
   up from their newest entry. Deterministic, so every device migrates to the same result. */
function migrateRecurringSeries() {
  if (!data.recurring) data.recurring = {};
  data.budgetTransactions
    .filter(t => t.nature === 'Fixed' && t.type !== 'transfer' && !t.recurringId)
    .sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : 0)
    .forEach(t => attachToRecurringSeries(t));
}
function stopRecurringSeries(id) {
  const st = data.recurring && data.recurring[id];
  if (!st) return;
  const model = recurringOccurrences(id).pop();
  if (!confirm(`Stop repeating "${(model && model.comment) || 'this item'}"? Entries already logged stay.`)) return;
  st.stopped = true;
  save(); render();
}
/* Runs the recurring entries and refreshes the screen when the day changes while the app is open
   (or is reopened the next morning) — checked every minute and whenever the app comes back. If
   you were looking at the month that just ended, the Budget page moves on to the new one. */
let appDayShown = null;
function checkAppDay() {
  const today = todayYmd();
  const previous = appDayShown;
  appDayShown = today;
  const dayChanged = !!previous && previous !== today;
  if (dayChanged && ymOf(previous) !== ymOf(today) && ui.budgetMonth && ymOf(dateToYmd(ui.budgetMonth)) === ymOf(previous)) ui.budgetMonth = appToday();
  const added = runRecurring();
  if (added) save();
  if ((dayChanged || added) && !syncUserIsEditing()) render();
}
function startAppDayWatch() {
  checkAppDay();
  setInterval(checkAppDay, 60 * 1000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) checkAppDay(); });
  window.addEventListener('focus', checkAppDay);
  window.addEventListener('pageshow', checkAppDay);
}

/* Item 7: same card/row language as the Transactions tab (grid-2/3 stat cards, txRowDisplayHtml
   rows with avatars) instead of a bare data-table — the two tabs now feel like one page. */
function ordinalDay(n) { const r = n % 100; return n + ((r >= 11 && r <= 13) ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] || 'th')); }
/* One row per active series: its newest entry (tap to edit — changes apply from then on), when
   it repeats, the next date it will appear, and Stop. */
function activeRecurringSeries() {
  return Object.keys(data.recurring || {}).map(id => {
    const st = data.recurring[id];
    const model = recurringModel(id);
    if (!st || st.stopped || !model) return null;
    const next = recurNext(st);
    if (st.until && !next) return null; // ended: endedRecurringSeries()
    return { id, st, model, next, rhythm: recurOf(st), perMonth: recurPerMonth(st, model.amount) };
  }).filter(Boolean).sort((a, b) => a.next < b.next ? -1 : a.next > b.next ? 1 : 0);
}
/* Series that reached their end (6 Dec 2026): newest end first. */
function endedRecurringSeries() {
  return Object.keys(data.recurring || {}).map(id => {
    const st = data.recurring[id], model = recurringModel(id);
    if (!st || st.stopped || !model || !st.until || recurNext(st)) return null;
    return { id, st, model };
  }).filter(Boolean).sort((a, b) => (a.st.until < b.st.until ? 1 : -1));
}
/* Under the list: what ended by itself, folded. */
function recurringEndedHtml() {
  const list = endedRecurringSeries();
  if (!list.length) return '';
  return `<details class="card rec-ended" style="margin-top:14px;" ${ui.recEndedOpen ? 'open' : ''} ontoggle="ui.recEndedOpen=this.open">
    <summary><span class="eyebrow" style="margin:0;">Ended</span> <span class="dim" style="font-size:13px;">${list.length} reached their last date</span></summary>
    <div class="stack-gap-8" style="margin-top:10px;">${list.map(({ id, st, model }) => `<div class="row-flex" style="gap:10px;"><div style="min-width:0;flex:1;">${txRowDisplayHtml(model)}<div class="dim" style="font-size:12px;padding-left:50px;">${escHtml(recurLabel(st))} · ended ${escHtml(shortDay(st.until))}</div></div>
      <label class="rec-end-pick" title="Let it go on">${ic('calendar', 13)}<span>Extend</span><input type="date" aria-label="New last day" min="${escHtml(todayYmd())}" onchange="setRecurringEnd('${id}', this.value)"></label></div>`).join('')}</div>
  </details>`;
}
/* Sets or takes away the end of a series from the Recurring list. */
function setRecurringEnd(id, until) {
  const st = data.recurring && data.recurring[id];
  if (!st) return;
  if (until && !/^\d{4}-\d{2}-\d{2}$/.test(until)) return;
  if (until) st.until = until; else delete st.until;
  delete st.times;
  save(); render();
}
/* ---- Was it paid? One month of a series ----
   paid: logged or imported (or the automatic entry confirmed) at about the usual amount;
   different: paid, but more than 7.5 % away from the month before; expected: the app added it
   on its day and you haven't confirmed it; missed: marked missed, deleted, or a transfer the
   pocket couldn't cover; upcoming: its day hasn't come yet. st.missed = ['YYYY-MM', …]. */
const RECURRING_TOLERANCE = 0.075;
/* More than once a month: how far the month has gone, not "was it paid?" for each one. */
function recurringShortState(x, ym) {
  const dates = recurDates(x.st, `${ym}-01`, recurMonthEnd(ym));
  if (!dates.length) return null;
  const today = todayYmd(), passed = dates.filter(d => d <= today);
  if (!passed.length) return { state: 'upcoming', due: dates[0], ym, short: true };
  // Balances from transactions: the dates that came (in the last 5 weeks) with nothing logged wait for you.
  if (balancesFromTx() && !(x.st.missed || []).includes(ym)) {
    const occ = recurringOccurrences(x.id), cut = recurringDueCutoff();
    const due = passed.filter(d => d >= cut && !occ.some(t => recurSameSlot(x.st, t.date, d)));
    if (due.length) return { state: 'expected', due: due[due.length - 1], ym, short: true, dueDates: due, count: `${due.length} to confirm` };
  }
  const logged = recurringOccurrences(x.id).filter(t => ymOf(t.date) === ym && t.date <= today).length;
  return { state: logged ? 'paid' : 'missed', due: passed[passed.length - 1], ym, short: true, count: `${Math.min(logged, passed.length)} of ${dates.length} this month` };
}
function recurringMonthState(x, ym) {
  const st = x.st;
  if (recurIsShort(st)) return recurringShortState(x, ym);
  const due = recurringDueDate(ym, st.day), occ = recurringOccurrences(x.id);
  if (!occ.length || ym < occ.map(txMonthKey).sort()[0]) return null;
  if (st.until && due > st.until) return null; // after its end
  if (st.every && !recurDates(st, `${ym}-01`, recurMonthEnd(ym)).length) return null;
  if ((st.missed || []).includes(ym)) return { state: 'missed', due, ym };
  const here = occ.filter(t => txMonthKey(t) === ym);
  if (!here.length && balancesFromTx() && due <= todayYmd()) return due >= recurringDueCutoff() ? { state: 'expected', due, ym } : { state: 'missed', due, ym };
  if (!here.length) return due > todayYmd() || ym > st.lastMonth ? { state: 'upcoming', due, ym } : { state: 'missed', due, ym };
  const t = here[here.length - 1];
  if (t.auto && !t.confirmed) return { state: 'expected', due, ym, t };
  const prev = occ.filter(o => txMonthKey(o) < ym).pop();
  const ref = prev ? txEUR(prev) : 0, amt = txEUR(t);
  if (ref > 0 && Math.abs(amt - ref) > ref * RECURRING_TOLERANCE) return { state: 'different', due, ym, t, ref };
  return { state: 'paid', due, ym, t };
}
/* How far back a due item still waits for you (older ones show as missed, never added by themselves). */
function recurringDueCutoff() { return dateToYmd(new Date(appToday().getTime() - 35 * 86400000)); }
/* "Paid" on an item that came due: its entry is added now, confirmed (balances from transactions). */
function recurringPayDue(id, ym, other) {
  const st = data.recurring && data.recurring[id], model = recurringModel(id);
  if (!st || !model) return;
  const x = { id, st, model };
  const s = recurIsShort(st) ? recurringShortState(x, ym) : recurringMonthState(x, ym);
  if (!s || s.state !== 'expected' || s.t) return;
  const entries = (s.dueDates || [s.due]).map(date => Object.assign(st.every ? recurringEntryOn(id, model, st, date) : recurringEntry(id, model, ym, st.day), { confirmed: true }));
  if (entries.some(e => !recurringEntryFits(e))) { alert('There isn\'t enough in the place it comes from for this.'); return; }
  const why = typeof balanceWhyRefused === 'function' ? balanceWhyRefused(entries) : '';
  if (why) { alert(why); return; }
  entries.forEach(e => {
    data.budgetTransactions.push(e);
    applyTxToAccountBalance(e, 1);
    if (ymOf(e.date) > st.lastMonth) st.lastMonth = ymOf(e.date);
    if (st.every && e.date > recurLast(st)) st.lastDate = e.date;
  });
  save();
  if (other) openRecurringAmount(entries[0].id); else render();
}
const RECURRING_STATE_LABEL = { paid: 'Paid', different: 'Paid, different amount', expected: 'To confirm', missed: 'Missed', upcoming: 'Coming' };
function recurringConfirm(txId) {
  const t = data.budgetTransactions.find(x => x.id === txId); if (!t) return;
  t.confirmed = true;
  save(); render();
}
/* The automatic entry goes (its money back where it was); the month stays marked missed. */
function recurringMarkMissed(id, ym) {
  const st = data.recurring && data.recurring[id]; if (!st) return;
  data.budgetTransactions.filter(t => t.recurringId === id && t.auto && txMonthKey(t) === ym).forEach(t => {
    applyTxToAccountBalance(t, -1);
    data.budgetTransactions = data.budgetTransactions.filter(x => x !== t);
  });
  st.missed = (st.missed || []).filter(m => m !== ym).concat([ym]);
  save(); render();
}
/* "It was paid after all": back to the usual entry for that month. */
function recurringUnmiss(id, ym) {
  const st = data.recurring && data.recurring[id]; if (!st) return;
  st.missed = (st.missed || []).filter(m => m !== ym);
  const model = recurringModel(id);
  if (model && recurringDueDate(ym, st.day) <= todayYmd() && !data.budgetTransactions.some(t => t.recurringId === id && txMonthKey(t) === ym)) {
    const entry = Object.assign(recurringEntry(id, model, ym, st.day), { confirmed: true });
    if (!recurringEntryFits(entry)) { alert('There isn\'t enough in the place it comes from for this transfer.'); return; }
    data.budgetTransactions.push(entry);
    applyTxToAccountBalance(entry, 1);
  }
  save(); render();
}
function openRecurringAmount(txId) {
  const t = data.budgetTransactions.find(x => x.id === txId); if (!t) return;
  ui.modal = { type: 'recurringAmount', payload: { txId, amount: String(t.amount), scope: 'month' } };
  render();
}
window.__modalRenderers.recurringAmount = function (p) {
  const t = data.budgetTransactions.find(x => x.id === p.txId);
  if (!t) return '<div class="modal-head"><div class="modal-title">Not found</div><button class="close-x" aria-label="Close" onclick="closeModal()">✕</button></div>';
  return `
    <div class="modal-head"><div class="modal-title">How much was it?</div><button class="close-x" aria-label="Close" onclick="closeModal()">✕</button></div>
    <div style="font-size:13px;opacity:.7;margin-bottom:12px;">${escHtml(t.comment || 'Recurring')} · ${escHtml(shortDay(t.date))} · usually ${fmtMoney(txEUR(t))}${t.currency && t.currency !== 'EUR' ? ` (${fmtMoney(+t.amount || 0, t.currency)})` : ''}</div>
    <label class="field"><span class="label-text">Amount (${escHtml(t.currency)})</span><input id="rec-amt" type="number" min="0" step="any" inputmode="decimal" value="${escHtml(p.amount)}" oninput="ui.modal.payload.amount=this.value"></label>
    <div class="seg-row" style="margin-top:12px;">
      <button class="seg ${p.scope === 'month' ? 'on' : ''}" onclick="ui.modal.payload.scope='month';render()">Only this month</button>
      <button class="seg ${p.scope === 'ahead' ? 'on' : ''}" onclick="ui.modal.payload.scope='ahead';render()">From now on</button>
    </div>
    <div class="modal-actions"><button class="btn ghost" onclick="closeModal()">Cancel</button><button class="btn primary" onclick="saveRecurringAmount()">Save</button></div>`;
};
function saveRecurringAmount() {
  const p = ui.modal && ui.modal.payload; if (!p) return;
  const t = data.budgetTransactions.find(x => x.id === p.txId); if (!t) { closeModal(); return; }
  const amt = parseFloat(String(p.amount).replace(',', '.'));
  if (!(amt > 0)) { alert('Enter an amount greater than zero.'); return; }
  applyTxToAccountBalance(t, -1);
  const before = t.amount;
  t.amount = Math.round(amt * 100) / 100;
  if (!recurringEntryFits(t)) { t.amount = before; applyTxToAccountBalance(t, 1); alert('There isn\'t enough in the place it comes from for that amount.'); return; }
  applyTxToAccountBalance(t, 1);
  t.confirmed = true;
  if (p.scope === 'month') t.oneOff = true; else delete t.oneOff;
  save(); closeModal();
}
function recurringStateChipHtml(x, s) {
  if (!s) return '';
  const acts = [];
  if (s.state === 'expected' && !s.t) acts.push(`<button class="btn small primary" onclick="recurringPayDue('${x.id}','${s.ym}')">${s.short ? `Add ${s.dueDates.length}` : 'Paid'}</button>`, ...(s.short ? [] : [`<button class="btn small" onclick="recurringPayDue('${x.id}','${s.ym}',true)">Other amount</button>`]), `<button class="btn small ghost" onclick="recurringMarkMissed('${x.id}','${s.ym}')">Missed</button>`);
  else if (s.state === 'expected') acts.push(`<button class="btn small primary" onclick="recurringConfirm('${s.t.id}')">Paid</button>`, `<button class="btn small" onclick="openRecurringAmount('${s.t.id}')">Other amount</button>`, `<button class="btn small ghost" onclick="recurringMarkMissed('${x.id}','${s.ym}')">Missed</button>`);
  else if (s.state === 'missed' && s.due <= todayYmd() && !s.short) acts.push(`<button class="btn small ghost" onclick="recurringUnmiss('${x.id}','${s.ym}')">It was paid</button>`);
  const note = s.state === 'different' ? ` · usually ${fmtMoney(s.ref)}` : s.count ? ` · ${s.count}` : '';
  return `<div class="rec-state-row"><span class="rec-state ${s.state}">${RECURRING_STATE_LABEL[s.state]}${note}</span>${acts.join('')}</div>`;
}
/* "This month: 3 paid · 1 to confirm · 1 missed · 2 coming" */
function recurringMonthSummaryHtml(series, ym) {
  const n = {};
  series.forEach(x => { const s = recurringMonthState(x, ym); if (s) n[s.state] = (n[s.state] || 0) + 1; });
  const parts = [['paid', 'paid'], ['different', 'paid a different amount'], ['expected', 'to confirm'], ['missed', 'missed'], ['upcoming', 'coming']]
    .filter(([k]) => n[k]).map(([k, l]) => `<span class="rec-state ${k}" onclick="drillRecurringState('${k}','${ym}','${l[0].toUpperCase() + l.slice(1)}')" style="cursor:pointer;">${n[k]} ${l}</span>`);
  return parts.length ? `<div class="rec-summary"><span class="eyebrow" style="margin:0;">${escHtml(monthLabel(ymdToDate(ym + '-01')))}</span>${parts.join('')}</div>` : '';
}
function budgetRecurringTab() {
  const series = activeRecurringSeries();
  const perMonth = type => series.filter(x => x.model.type === type).reduce((s, x) => s + toEUR(x.perMonth, x.model.currency), 0);
  const view = ui.recurringView || 'calendar';
  const ym = ymOf(dateToYmd(ui.budgetMonth || appToday()));
  const moved = perMonth('transfer');
  const hasCal = typeof recurringCalendarHtml === 'function';
  return `
    ${hasCal ? `<div class="row-flex" style="margin-bottom:14px;gap:10px;flex-wrap:wrap;">
      <div class="seg-row" style="margin:0;"><button class="seg ${view === 'calendar' ? 'on' : ''}" onclick="ui.recurringView='calendar';render()">${ic('calendar', 14)} Calendar</button><button class="seg ${view === 'list' ? 'on' : ''}" onclick="ui.recurringView='list';render()">${ic('list', 14)} List</button></div>
      ${view === 'calendar' ? `<div style="display:flex;align-items:center;gap:8px;"><button class="icon-btn-round" onclick="shiftBudgetMonth(-1)" aria-label="Previous">‹</button><div style="font-weight:700;min-width:120px;text-align:center;">${escHtml(monthLabel(ui.budgetMonth))}</div><button class="icon-btn-round" onclick="shiftBudgetMonth(1)" aria-label="Next">›</button></div>` : ''}
    </div>` : ''}
    ${recurringMonthSummaryHtml(series, ym)}
    ${hasCal && view === 'calendar' ? `<div class="card" style="margin-bottom:20px;">${recurringCalendarHtml()}</div>` : ''}
    <div class="${moved ? 'grid-3' : 'grid-2'}" style="margin-bottom:20px;">
      <div class="card drill" onclick="drillFixed('income')"><div class="row-flex"><div><div class="eyebrow">Fixed income / month</div><div style="font-size:20px;font-weight:700;" class="positive">${fmtMoney(perMonth('income'))}</div></div></div></div>
      <div class="card drill" onclick="drillFixed('expense')"><div class="row-flex"><div><div class="eyebrow">Fixed expenses / month</div><div style="font-size:20px;font-weight:700;" class="negative">${fmtMoney(perMonth('expense'))}</div></div></div></div>
      ${moved ? `<div class="card drill" onclick="drillFixed('transfer')"><div class="row-flex"><div><div class="eyebrow">Moved / month</div><div style="font-size:20px;font-weight:700;">${fmtMoney(moved)}</div></div></div></div>` : ''}
    </div>
    ${series.length ? `<div class="card stack-gap-16">${series.map(({ id, st, model, next, rhythm, perMonth: monthly }) => `
      <div>
        ${txRowDisplayHtml(model)}
        ${recurringStateChipHtml({ id, st, model }, recurringMonthState({ id, st, model }, ym))}
        <div class="row-flex" style="margin-top:6px;padding-left:50px;gap:10px;">
          <div style="font-size:12px;opacity:.6;">${escHtml(recurLabel(st))} · next: ${escHtml(ymdToDate(next).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }))}${rhythm.id === 'month' ? '' : ` · about ${fmtMoney(monthly, model.currency)} a month`}${st.until ? ` · <b>${escHtml(recurEndLabel(st))}</b>` : ''}</div>
          <div class="rec-end-ctl">
            <label class="rec-end-pick" title="The last day it can come">${ic('calendar', 13)}<span>${st.until ? 'Ends' : 'Set an end'}</span><input type="date" aria-label="Last day of ${escHtml(model.comment || 'this item')}" min="${escHtml(next)}" value="${escHtml(st.until || '')}" onchange="setRecurringEnd('${id}', this.value)"></label>
            ${st.until ? `<button class="btn small ghost" onclick="setRecurringEnd('${id}', '')" title="It goes on with no end">No end</button>` : ''}
            <button class="btn small" onclick="stopRecurringSeries('${id}')">Stop</button>
          </div>
        </div>
      </div>`).join('')}</div>
      ${recurringEndedHtml()}
      <div style="font-size:12px;opacity:.65;margin-top:10px;line-height:1.5;">Each one is added by itself on its day (not before). To change the amount, the day or how often it comes from now on, tap it and edit. Logging or importing the real one replaces the automatic one.</div>` : `
      <div class="card"><div class="empty-state"><div class="emoji">🔄</div><div class="title">No recurring items yet</div><div class="sub">Turn on "Repeats" when you add a payment, an income or a transfer (e.g. €200 into a pocket), and it is added by itself every month on the same day.</div></div></div>`}
    ${typeof expenseScannerHtml === 'function' ? expenseScannerHtml() : ''}`;
}

/* Item 2: the calendar grid was removed entirely (no real purpose) in favor of the month-pill
   timeline above plus the spending/cashflow charts below. Forward navigation stays unbounded;
   backward is clamped at budgetMinMonth() since no data exists before it. */
function shiftBudgetMonth(delta) {
  const d = new Date(ui.budgetMonth); d.setMonth(d.getMonth() + delta);
  if (d < budgetMinMonth()) return;
  if (delta > 0 && ui.budgetTab !== 'recurring' && ui.budgetTab !== 'totals' && d > budgetMaxMonth()) return;
  ui.budgetMonth = d; ui.investedAnimate = true; render();
}
/* Real per-category totals for the month, powering the "Spending by category" and "Income by
   category" donuts — same color-per-label convention as the transaction avatars (hashColor). */
function categorySpendingSegments(monthDate, kind) {
  kind = kind || 'expense';
  const byCategory = {};
  monthTransactions(monthDate).filter(t => t.type === kind).forEach(t => {
    const cat = categoryById(kind, t.categoryId);
    const key = cat ? cat.id : 'uncategorized';
    if (!byCategory[key]) byCategory[key] = { id: cat ? cat.id : null, label: cat ? cat.name : 'Uncategorized', icon: cat ? cat.icon : '❓', value: 0 };
    byCategory[key].value += txEUR(t);
  });
  return Object.values(byCategory).map(x => ({ ...x, color: categoryChartColor(kind, x.id) })).sort((a, b) => b.value - a.value);
}
/* Real month-by-month income/expense bars (item 4's "cashflow" chart) — bounded the same way
   the timeline is, never showing months before real data could exist. */
function cashflowTrendData(monthDate) {
  const months = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(monthDate.getFullYear(), monthDate.getMonth() - i, 1);
    if (d >= budgetMinMonth()) months.push(d);
  }
  if (!months.length) months.push(new Date(monthDate.getFullYear(), monthDate.getMonth(), 1));
  return months.map(d => ({ y: d.getFullYear(), m: d.getMonth(), label: d.toLocaleDateString('en-US', { month: 'short' }), income: monthIncome(d), expenses: monthExpenses(d) }));
}
function cashflowBarsHtml(monthDate) {
  const months = cashflowTrendData(monthDate);
  const maxVal = Math.max(...months.flatMap(x => [x.income, x.expenses]), 1);
  return `
    <div style="display:flex;gap:14px;align-items:flex-end;height:110px;margin-bottom:10px;">
      ${months.map(x => `
        <div class="cf-col ${x.y === monthDate.getFullYear() && x.m === monthDate.getMonth() ? 'on' : ''}" style="flex:1;display:flex;flex-direction:column;align-items:center;gap:4px;cursor:pointer;" onclick="setBudgetMonthTo(${x.y},${x.m})" title="Open ${escHtml(x.label)}">
          <div style="display:flex;gap:3px;align-items:flex-end;height:80px;">
            <div style="width:12px;height:${Math.max(4, (x.income / maxVal) * 80)}px;background:var(--positive);border-radius:3px 3px 0 0;" title="Income ${fmtMoney(x.income)}"></div>
            <div style="width:12px;height:${Math.max(4, (x.expenses / maxVal) * 80)}px;background:var(--negative);border-radius:3px 3px 0 0;" title="Expenses ${fmtMoney(x.expenses)}"></div>
          </div>
          <div style="font-size:10px;opacity:.65;">${x.label}</div>
        </div>`).join('')}
    </div>
    <div style="display:flex;gap:16px;font-size:12px;opacity:.7;">
      <span><span style="display:inline-block;width:8px;height:8px;border-radius:2px;background:var(--positive);margin-right:5px;"></span>Income</span>
      <span><span style="display:inline-block;width:8px;height:8px;border-radius:2px;background:var(--negative);margin-right:5px;"></span>Expenses</span>
    </div>`;
}
/* Keeps a linked account's balance in sync with its transactions, while still letting the
   balance be corrected by hand (Update balance…) whenever needed — a transaction's effect is
   just added/subtracted on top of whatever the balance currently is, not recomputed from
   scratch. sign=1 applies the transaction (income adds, expense subtracts); sign=-1 reverses it
   (used before re-applying an edited transaction, and before deleting one), so editing the
   amount/account/type of an existing transaction, or deleting it, never double-counts. */
/* What applyTxToAccountBalance / a transfer moved since the last save, per place (balances.js tells
   these apart from a balance typed by hand, which becomes a "Balance correction"). */
let balanceInterim = {};
/* Switched to balances from transactions (balances.js)? Until then everything works as before. */
function balancesFromTx() { return !!(data && data.settings && data.settings.balanceModel === 'tx'); }
function balInterim(ref, d) { balanceInterim[ref] = (balanceInterim[ref] || 0) + d; }
function applyTxToAccountBalance(record, sign) {
  if (record && record.type === 'transfer') return applyTransferEffect(record, sign);
  if (!record || !record.accountId) return;
  const acc = accountById(record.accountId);
  if (!acc) return;
  const converted = convertCurrency(record.amount, record.currency, acc.currency);
  const delta = sign * (record.type === 'income' ? converted : -converted);
  // Paid from or into a pocket: only that pocket moves. Deleted since: nothing left to keep in sync.
  if (record.pocketId) {
    const pk = (acc.pockets || []).find(p => p.id === record.pocketId);
    if (pk) { pk.amountSaved = round2(pk.amountSaved + delta); balInterim(`pk:${acc.id}:${pk.id}`, delta); }
    return;
  }
  acc.balance = round2(acc.balance + delta);
  balInterim('acc:' + acc.id, delta);
}
const round2 = n => Math.round(n * 100) / 100;
/* The name of an account's main balance: its default pocket, "Personal" at Revolut. */
function mainBalanceName(acc) { return (acc && acc.mainName) || 'Main balance'; }
/* The pocket an income / expense went through (no pocketId: the main balance). */
function txPocket(t) {
  const a = t && t.pocketId && accountById(t.accountId);
  return (a && (a.pockets || []).find(p => p.id === t.pocketId)) || null;
}
/* Money moved between the pockets of one account: its total doesn't change. */
function isPocketMove(t) {
  if (!t || t.type !== 'transfer') return false;
  const a = parseTransferRef(t.from), b = parseTransferRef(t.to);
  return !!(a && b && a.accountId && a.accountId === b.accountId);
}
/* Where a transaction takes its money from, when that can run out: a transfer's "from", or the
   pocket an expense is paid from. */
function txSource(record) {
  if (record.type === 'transfer') return transferEndpoint(record.from);
  return record.type === 'expense' && record.pocketId ? transferEndpoint(`pk:${record.accountId}:${record.pocketId}`) : null;
}
const txSourceHolds = (src, record) => !src.floor || src.get() + 0.005 >= convertCurrency(record.amount, record.currency, src.ccy);
/* ---- Transfers: money moving between places the app already tracks ----
   A transfer has a "from" and a "to", each one of: a bank account's main balance, one of its
   pockets, a stock broker's cash, or a crypto exchange's cash. Refs are plain strings so they
   round-trip through the form and JSON easily: acc:<accountId>, pk:<accountId>:<pocketId>,
   brk:<brokerId>, cx:<exchange name>. Because money only moves (never appears or disappears), a
   transfer is deliberately neither income nor an expense and leaves net worth unchanged. */
function parseTransferRef(ref) {
  if (!ref) return null;
  const i = ref.indexOf(':');
  if (i < 0) return null;
  const kind = ref.slice(0, i), rest = ref.slice(i + 1);
  if (kind === 'acc') return { kind, accountId: rest };
  if (kind === 'pk') { const j = rest.indexOf(':'); return j < 0 ? null : { kind, accountId: rest.slice(0, j), pocketId: rest.slice(j + 1) }; }
  if (kind === 'brk') return { kind, brokerId: rest };
  if (kind === 'cx') return { kind, exchange: rest };
  if (kind === 'adj') return { kind }; // a "Balance correction": money from / to outside what Trackr tracks
  return null;
}
/* Resolves a ref to the live thing it points at, or null if it no longer exists (deleted on the
   Accounts/Investments page). floor:true means it can never go below zero (pockets, broker and
   exchange cash) — a bank balance can, same as an ordinary expense already can today. */
function transferEndpoint(ref) {
  const ep = parseTransferRef(ref);
  if (!ep) return null;
  if (ep.kind === 'adj') return { label: 'Balance correction', ccy: data.settings.defaultCurrency || 'EUR', floor: false, get: () => Infinity, add: () => {} };
  if (ep.kind === 'acc') {
    const a = accountById(ep.accountId);
    return a ? { label: a.name, ccy: a.currency, floor: false, get: () => a.balance, add: d => { a.balance = round2(a.balance + d); balInterim('acc:' + a.id, d); } } : null;
  }
  if (ep.kind === 'pk') {
    const a = accountById(ep.accountId), pk = a && (a.pockets || []).find(p => p.id === ep.pocketId);
    return pk ? { label: `${a.name} › ${pk.name}`, ccy: a.currency, floor: true, get: () => pk.amountSaved, add: d => { pk.amountSaved = round2(pk.amountSaved + d); balInterim(`pk:${a.id}:${pk.id}`, d); } } : null;
  }
  if (ep.kind === 'brk') {
    const b = brokerById(ep.brokerId);
    return b ? { label: `${b.name} (cash)`, ccy: brokerCashCurrency(b), floor: true, get: () => brokerCash(b), add: d => { setBrokerCash(b, round2(brokerCash(b) + d)); const la = linkedAccountForBroker(b); balInterim(la ? 'acc:' + la.id : 'brk:' + b.id, d); } } : null;
  }
  if (ep.kind === 'cx') {
    const name = ep.exchange;
    if (!name) return null;
    const e0 = cryptoExchangeCashFor(name);
    return {
      label: `${name} (cash)`, ccy: e0 ? e0.currency : 'EUR', floor: true,
      get: () => { const c = cryptoExchangeCashFor(name); return c ? c.amount : 0; },
      add: d => {
        if (d === 0) return;
        let c = cryptoExchangeCashFor(name);
        if (!c) { c = { id: uid('cec'), exchange: name, amount: 0, currency: 'EUR', interestBearing: false, interestRate: null }; data.cryptoExchangeCash.push(c); }
        c.amount = round2(c.amount + d);
        balInterim('cx:' + name.trim().toLowerCase(), d);
      },
    };
  }
  return null;
}
/* Every place a transfer can start or end, grouped for the form's dropdowns. */
function transferEndpointOptions() {
  // A finished pocket stays if it holds money (to take it out) or if this very transfer uses it.
  const pl = (ui.modal && ui.modal.payload) || {};
  const shown = (a, p) => !p.finishedAt || +p.amountSaved > 0 || [pl.from, pl.to].includes(`pk:${a.id}:${p.id}`);
  const groups = [
    { label: 'Bank accounts', items: data.accounts.map(a => ({ ref: 'acc:' + a.id, label: `${a.icon || '🏦'} ${a.name}` })) },
    { label: 'Pockets', items: data.accounts.flatMap(a => (a.pockets || []).filter(p => shown(a, p)).map(p => ({ ref: `pk:${a.id}:${p.id}`, label: `${p.icon || '🎯'} ${a.name} › ${p.name}` }))) },
    { label: 'Stock brokers (cash)', items: data.brokers.map(b => ({ ref: 'brk:' + b.id, label: `${b.name}` })) },
    { label: 'Crypto exchanges (cash)', items: cryptoBrokerNames().map(n => ({ ref: 'cx:' + n, label: `${n}` })) },
    // Balances from transactions: a correction is made here, in Budget, like any transfer.
    { label: 'Correction', items: balancesFromTx() || [pl.from, pl.to].includes('adj:correction') ? [{ ref: 'adj:correction', label: 'Balance correction' }] : [] },
  ];
  return groups.filter(g => g.items.length);
}
/* Applied as a CHANGE on top of whatever each side currently holds, never recomputed from
   scratch, so a pocket/balance/cash amount corrected by hand on the Accounts or Investments page
   stays exactly as typed — those pages are the source of truth. sign=1 applies; sign=-1 reverses
   (used before re-applying an edited transfer and when deleting one). Amounts are converted
   between currencies at the app's EUR/USD rate, each side credited/debited in its own currency.
   If the side being debited is a floor:true one that holds less than the transfer wants to move
   (e.g. it was lowered by hand after the transfer was logged), only what's actually there moves
   and the other side gets exactly that much — nothing is created or lost. If either side has since
   been deleted, there's nothing left to keep in sync, so nothing happens. */
function applyTransferEffect(record, sign) {
  const src = transferEndpoint(sign === 1 ? record.from : record.to);
  const dst = transferEndpoint(sign === 1 ? record.to : record.from);
  if (!src || !dst) return;
  let srcAmt = convertCurrency(record.amount, record.currency, src.ccy);
  // The old model took only what a pocket still held when undoing a transfer, which made or lost money
  // on an edit; balances from transactions refuse an overdraw before it happens instead.
  if (src.floor && !balancesFromTx()) srcAmt = Math.min(srcAmt, Math.max(0, src.get()));
  if (srcAmt <= 0) return;
  const dstAmt = convertCurrency(convertCurrency(srcAmt, src.ccy, record.currency), record.currency, dst.ccy);
  src.add(-srcAmt);
  dst.add(dstAmt);
}
/* Signed effect on cash flow for the day-by-day totals — a transfer is neutral. */
function txNetEUR(t) {
  if (t.type === 'transfer') return 0;
  return toEUR(t.type === 'income' ? t.amount : -t.amount, t.currency);
}
/* What deleting one entry of a recurring item really does. */
function recurringDeleteWarning(t) {
  const name = t.comment || 'This entry', st = data.recurring && data.recurring[t.recurringId];
  if (!st || st.stopped) return `Delete this entry of "${name}"? It no longer repeats, so nothing comes back.\n\nYou can undo for 10 seconds.`;
  if (recurringOccurrences(t.recurringId).length < 2) return `"${name}" repeats, and this is its only entry. Deleting it also ends the repeat.\n\nYou can undo for 10 seconds.`;
  return `"${name}" is a recurring item. Delete only this entry?\n\nThe next ones will still be added. To end it, use Stop in Budget → Recurring.\n\nYou can undo for 10 seconds.`;
}
function deleteBudgetTx(id) {
  const t = data.budgetTransactions.find(x => x.id === id);
  if (t && t.nature === 'Fixed' && !confirm(recurringDeleteWarning(t))) return false;
  if (t) applyTxToAccountBalance(t, -1);
  data.budgetTransactions = data.budgetTransactions.filter(t => t.id !== id);
  save(); render();
}

/* ---- Category editor (shared between Budget>Categories and Settings>Categories) ----
   Item 3/6: every category and subcategory shows a clickable emoji (opens a picker) and is
   fully renameable in place, plus payment methods get the same treatment — all reusing one
   shared row/picker pattern instead of three separate ad-hoc UIs. */
const EMOJI_PICKER_SET = [
  '🏠', '🏢', '🏦', '🏨', '🏥', '🏫', '🏋️', '💼', '🧑‍💻', '🧑‍🏫', '🎓',
  '🛒', '🍔', '🍕', '🍽️', '🥡', '☕', '🍹', '🛵',
  '🚗', '🚌', '🚕', '🚆', '✈️', '⛽', '🅿️', '🔧',
  '📱', '📺', '💻', '🎫', '📰', '🎬', '🎵', '🎮', '🎨', '🗺️',
  '👕', '👗', '🔌', '🛋️', '🛍️',
  '💊', '🩺', '🛡️', '💆', '💇', '💄', '💅',
  '🎁', '❤️', '🎉', '🐾', '⚽', '🏖️',
  '💡', '📶', '🧾', '📝', '💳', '💵',
  '💰', '📈', '📉', '🛟', '🚀', '⭐', '📦', '❓',
];
function categoryEditorHtml() {
  return `
    ${categoryGroupHtml('income', 'Income categories')}
    ${categoryGroupHtml('expense', 'Expense categories')}
    ${paymentMethodsEditorHtml()}`;
}
function categoryGroupHtml(kind, title) {
  return `
    <div style="margin-bottom:26px;">
      <div style="font-weight:700;margin-bottom:12px;">${title}</div>
      <div class="stack-gap-8 cat-sort" data-kind="${kind}">
        ${data.categories[kind].map(c => categoryRowHtml(kind, c)).join('') || '<div style="opacity:.5;font-size:13px;">No categories yet.</div>'}
      </div>
      <div style="display:flex;gap:8px;margin-top:12px;">
        <input id="new-${kind}-cat" placeholder="Add ${kind} category…">
        <button class="btn primary" onclick="addCategory('${kind}')">+</button>
      </div>
    </div>`;
}
function categoryRowHtml(kind, cat) {
  return `
    <div class="card-nested" data-id="${escHtml(cat.id)}">
      ${categoryNodeRowHtml(kind, cat.id, null)}
      ${(cat.subcategories || []).length ? `
        <div class="sub-sort" data-kind="${kind}" data-cat="${escHtml(cat.id)}" style="margin:10px 0 0 30px;display:flex;flex-direction:column;gap:8px;">
          ${cat.subcategories.map(sc => categoryNodeRowHtml(kind, cat.id, sc.id)).join('')}
        </div>` : ''}
      <div style="margin-left:30px;margin-top:8px;">
        ${ui.addingSubcatFor === cat.id
          ? `<div style="display:flex;gap:6px;"><input id="new-subcat-${cat.id}" placeholder="Sub-category name…" style="max-width:200px;"><button class="btn small primary" onclick="saveNewSubcategory('${kind}','${cat.id}')">Add</button></div>`
          : `<button class="btn small" onclick="toggleAddSubcategory('${cat.id}')">+ Sub-category</button>`}
      </div>
    </div>`;
}
function categoryNodeKey(catId, subId) { return subId ? catId + '::' + subId : catId; }
function getCategoryNode(kind, catId, subId) {
  const cat = data.categories[kind].find(c => c.id === catId);
  if (!cat) return null;
  if (!subId) return cat;
  return (cat.subcategories || []).find(s => s.id === subId) || null;
}
function categoryNodeRowHtml(kind, catId, subId) {
  const node = getCategoryNode(kind, catId, subId);
  if (!node) return '';
  const key = categoryNodeKey(catId, subId);
  const editing = ui.categoryEditOpen === key;
  const pickerOpen = ui.emojiPickerOpen === key;
  const sid = subId ? `'${subId}'` : 'null', live = typeof catInline === 'function';
  return `
    <div data-id="${escHtml(subId || catId)}">
      <div class="row-flex">
        <div style="display:flex;align-items:center;gap:10px;">
          ${live ? `<span class="drag-h ${subId ? 'drag-sub' : 'drag-cat'}" title="Drag to change the order" aria-hidden="true">${ic('grip', 15)}</span>` : ''}
          <span style="cursor:pointer;font-size:${subId ? '16px' : '20px'};" onclick="toggleEmojiPicker('${key}')" title="Change icon">${node.icon || (subId ? '📎' : '📦')}</span>
          ${editing
            ? `<input id="cat-rename-${key}" value="${escHtml(node.name)}" style="max-width:180px;" onkeydown="if(event.key==='Enter')saveCategoryRename('${kind}','${catId}',${subId ? `'${subId}'` : 'null'});else if(event.key==='Escape')toggleCategoryRename('${key}')">`
            : `<span class="${live ? 'il' : ''}" style="font-weight:${subId ? 500 : 600};font-size:${subId ? '12.5px' : '13.5px'};" ${live ? `onclick="catInline(event,'${kind}','${catId}',${sid})" title="Rename"` : ''}>${escHtml(node.name)}</span>`}
        </div>
        <div style="display:flex;gap:2px;">
          ${editing
            ? `<button class="btn small primary" style="padding:4px 10px;" onclick="saveCategoryRename('${kind}','${catId}',${subId ? `'${subId}'` : 'null'})">Save</button>`
            : `<button class="icon-btn-round" style="width:24px;height:24px;background:none;border:none;" onclick="${live ? `catInline(event,'${kind}','${catId}',${sid})` : `toggleCategoryRename('${key}')`}" aria-label="Rename">${ic('edit')}</button>`}
          <button class="icon-btn-round" style="width:24px;height:24px;background:none;border:none;" onclick="${subId ? `removeSubcategory('${kind}','${catId}','${subId}')` : `removeCategory('${kind}','${catId}')`}" aria-label="Delete">${ic('trash')}</button>
        </div>
      </div>
      ${pickerOpen ? emojiPickerHtml(kind, catId, subId) : ''}
    </div>`;
}
function emojiPickerHtml(kind, catId, subId) {
  const key = categoryNodeKey(catId, subId);
  return `
    <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;padding:10px;background:rgba(128,128,128,0.06);border-radius:var(--radius-sm);align-items:center;">
      ${EMOJI_PICKER_SET.map(e => `<span style="cursor:pointer;font-size:18px;padding:4px;" onclick="setCategoryIcon('${kind}','${catId}',${subId ? `'${subId}'` : 'null'},'${e}')">${e}</span>`).join('')}
      <input id="emoji-custom-${key}" placeholder="Custom" style="max-width:70px;" maxlength="4">
      <button class="btn small" onclick="setCategoryIconFromInput('${kind}','${catId}',${subId ? `'${subId}'` : 'null'})">Use</button>
    </div>`;
}
function toggleEmojiPicker(key) { ui.emojiPickerOpen = ui.emojiPickerOpen === key ? null : key; ui.categoryEditOpen = null; render(); }
function toggleCategoryRename(key) { ui.categoryEditOpen = ui.categoryEditOpen === key ? null : key; ui.emojiPickerOpen = null; render(); }
function setCategoryIcon(kind, catId, subId, emoji) {
  const node = getCategoryNode(kind, catId, subId);
  if (!node) return;
  node.icon = emoji;
  ui.emojiPickerOpen = null;
  save(); render();
}
function setCategoryIconFromInput(kind, catId, subId) {
  const key = categoryNodeKey(catId, subId);
  const el = document.getElementById('emoji-custom-' + key);
  const val = el ? el.value.trim() : '';
  if (!val) return;
  setCategoryIcon(kind, catId, subId, val);
}
function saveCategoryRename(kind, catId, subId) {
  const key = categoryNodeKey(catId, subId);
  const el = document.getElementById('cat-rename-' + key);
  const val = el ? el.value.trim() : '';
  if (!val) return;
  const node = getCategoryNode(kind, catId, subId);
  if (!node) return;
  node.name = val;
  ui.categoryEditOpen = null;
  save(); render();
}
function toggleAddSubcategory(catId) { ui.addingSubcatFor = ui.addingSubcatFor === catId ? null : catId; render(); }
function saveNewSubcategory(kind, catId) {
  const input = document.getElementById('new-subcat-' + catId);
  const name = input.value.trim();
  if (!name) return;
  const cat = data.categories[kind].find(c => c.id === catId);
  if (!cat) return;
  if (!Array.isArray(cat.subcategories)) cat.subcategories = [];
  cat.subcategories.push({ id: uid('sc'), name, icon: cat.icon || '📎' });
  ui.addingSubcatFor = null;
  save(); render();
}
function removeSubcategory(kind, catId, subId) {
  const cat = data.categories[kind].find(c => c.id === catId);
  if (!cat) return;
  cat.subcategories = (cat.subcategories || []).filter(s => s.id !== subId);
  save(); render();
}
function addCategory(kind) {
  const input = document.getElementById('new-' + kind + '-cat');
  const name = input.value.trim();
  if (!name) return;
  data.categories[kind].push({ id: uid('cat'), name, icon: kind === 'income' ? '💰' : '📦', subcategories: [] });
  save(); render();
}
function removeCategory(kind, id) { data.categories[kind] = data.categories[kind].filter(c => c.id !== id); save(); render(); }

/* ---- Payment methods editor (item 6: genuinely useful, previously not editable at all) ---- */
function paymentMethodsEditorHtml() {
  return `
    <div>
      <div style="font-weight:700;margin-bottom:12px;">Payment methods</div>
      <div class="stack-gap-8">
        ${data.paymentMethods.map(pm => paymentMethodRowHtml(pm)).join('') || '<div style="opacity:.5;font-size:13px;">No payment methods yet.</div>'}
      </div>
      <div style="display:flex;gap:8px;margin-top:12px;">
        <input id="new-pm" placeholder="Add payment method…">
        <button class="btn primary" onclick="addPaymentMethod()">+</button>
      </div>
    </div>`;
}
function paymentMethodRowHtml(pm) {
  const key = 'pm::' + pm.id;
  const editing = ui.categoryEditOpen === key;
  const pickerOpen = ui.emojiPickerOpen === key;
  return `
    <div class="card-nested">
      <div class="row-flex">
        <div style="display:flex;align-items:center;gap:10px;">
          <span style="cursor:pointer;font-size:20px;" onclick="toggleEmojiPicker('${key}')" title="Change icon">${pm.icon || '💳'}</span>
          ${editing
            ? `<input id="cat-rename-${key}" value="${escHtml(pm.name)}" style="max-width:180px;" onkeydown="if(event.key==='Enter')savePaymentMethodRename('${pm.id}')">`
            : `<span style="font-weight:600;font-size:13.5px;">${escHtml(pm.name)}</span>`}
        </div>
        <div style="display:flex;gap:2px;">
          ${editing
            ? `<button class="btn small primary" style="padding:4px 10px;" onclick="savePaymentMethodRename('${pm.id}')">Save</button>`
            : `<button class="icon-btn-round" style="width:24px;height:24px;background:none;border:none;" onclick="toggleCategoryRename('${key}')" aria-label="Edit">${ic('edit')}</button>`}
          <button class="icon-btn-round" style="width:24px;height:24px;background:none;border:none;" onclick="removePaymentMethod('${pm.id}')" aria-label="Delete">${ic('trash')}</button>
        </div>
      </div>
      ${pickerOpen ? `
        <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;padding:10px;background:rgba(128,128,128,0.06);border-radius:var(--radius-sm);">
          ${EMOJI_PICKER_SET.map(e => `<span style="cursor:pointer;font-size:18px;padding:4px;" onclick="setPaymentMethodIcon('${pm.id}','${e}')">${e}</span>`).join('')}
        </div>` : ''}
    </div>`;
}
function setPaymentMethodIcon(pmId, emoji) {
  const pm = paymentMethodById(pmId);
  if (!pm) return;
  pm.icon = emoji;
  ui.emojiPickerOpen = null;
  save(); render();
}
function savePaymentMethodRename(pmId) {
  const key = 'pm::' + pmId;
  const el = document.getElementById('cat-rename-' + key);
  const val = el ? el.value.trim() : '';
  if (!val) return;
  const pm = paymentMethodById(pmId);
  if (!pm) return;
  pm.name = val;
  ui.categoryEditOpen = null;
  save(); render();
}
function addPaymentMethod() {
  const input = document.getElementById('new-pm');
  const name = input.value.trim();
  if (!name) return;
  data.paymentMethods.push({ id: uid('pm'), name, icon: '💳' });
  save(); render();
}
function removePaymentMethod(id) { data.paymentMethods = data.paymentMethods.filter(p => p.id !== id); save(); render(); }

/* ---- Add/Edit transaction modal (single transaction — item 5: the old multi-row "+Row"
   batch-add flow was dropped as redundant now that each transaction carries a lot more detail
   (name-suggestions, logo, location, description) that doesn't fit well crammed N-at-a-time.
   The same modal/payload serves both "Add" (no id) and "Edit" (existing id) — item 1. ---- */
/* Money always goes somewhere: the account an income / expense uses when nothing else says
   which. The main account, else the first everyday bank account, else any account ('' if none). */
function defaultMoneyAccountId() {
  const main = data.settings.mainAccountId && accountById(data.settings.mainAccountId);
  if (main) return main.id;
  const accs = data.accounts || [], cash = a => typeof isCashWallet === 'function' ? isCashWallet(a) : a.kind === 'cash';
  const a = accs.find(x => !cash(x) && !x.countsAsInvestment && x.visibleInTotals !== false) || accs.find(x => !cash(x)) || accs[0];
  return a ? a.id : '';
}
/* Links an income / expense that had no account. Its amount moves the balance only if it's newer
   than the last time you checked that balance (older ones are already in what you typed). */
function linkTxAccount(t, accId) {
  const acc = accountById(accId); if (!acc || t.type === 'transfer') return false;
  t.accountId = acc.id;
  const checked = acc.balanceCheckedAt ? dateToYmd(new Date(acc.balanceCheckedAt)) : '';
  if (!checked || t.date > checked) { applyTxToAccountBalance(t, 1); return true; }
  return false;
}
function blankTxDraft() {
  return { type: 'expense', categoryId: '', subCategoryId: '', nature: 'Variable', paymentMethodId: '', accountId: defaultMoneyAccountId(), pocketId: '', currency: data.settings.defaultCurrency, amount: '', date: todayYmd(), comment: '', location: '', description: '', logo: '', impact: '', from: '', to: '' };
}
function openTxForm(id, prefill) {
  const existing = id ? data.budgetTransactions.find(t => t.id === id) : null;
  const st = existing && data.recurring && data.recurring[existing.recurringId];
  ui.modal = { type: 'tx', payload: existing ? Object.assign({}, existing, { step: 1 }, st ? { every: recurOf(st).id, everyDays: st.days, endMode: st.until ? (st.times ? 'times' : 'date') : 'never', until: st.until || '', times: st.times || '' } : {}) : Object.assign(blankTxDraft(), prefill || {}, { step: 1 }) };
  ui.txSuggestions = [];
  render();
  txFocusStep();
}
window.__modalRenderers.tx = function (p) {
  const isEdit = !!p.id;
  const isTransfer = p.type === 'transfer';
  const step = p.step || 1;
  const cats = data.categories[p.type === 'income' ? 'income' : 'expense'] || [];
  const cat = cats.find(c => c.id === p.categoryId);
  const subcats = cat ? (cat.subcategories || []) : [];
  const steps = [['Amount', 1], [isTransfer ? 'From → To' : 'Category', 2], ['Details', 3]];
  const done = txStepDone(p);
  const complete = done[1] && done[2];
  const chip = (on, onclick, html, extra) => `<button type="button" class="tx-chip ${on ? 'on' : ''}" onclick="${onclick}" ${extra || ''}>${html}</button>`;
  const summary = () => {
    const amt = parseFloat(p.amount);
    const sub = cat && subcats.find(sc => sc.id === p.subCategoryId);
    const what = isTransfer ? [((transferEndpoint(p.from) || {}).label), ((transferEndpoint(p.to) || {}).label)].filter(Boolean).join(' → ')
      : [p.comment, cat ? `${cat.icon || ''} ${cat.name}${sub ? ' · ' + sub.name : ''}` : ''].filter(Boolean).join(' · ');
    return `<div class="tx-summary"><span class="${p.type === 'income' ? 'positive' : p.type === 'expense' ? 'negative' : ''}">${p.type === 'income' ? '+' : p.type === 'expense' ? '−' : ''}${isNaN(amt) ? '—' : fmtMoney(p.currency && p.currency !== 'EUR' ? txEUR({ amount: Math.abs(amt), currency: p.currency, date: p.date, fxDay: p.fxDay }) : amt)}${!isNaN(amt) && p.currency && p.currency !== 'EUR' ? ` <small class="dim">(${fmtMoney(Math.abs(amt), p.currency)})</small>` : ''}</span>${what ? `<span>${escHtml(what)}</span>` : ''}</div>`;
  };
  let body = '';
  if (step === 1) {
    body = `
      <div class="tx-seg">
        ${[['expense', 'Expense'], ['income', 'Income'], ['transfer', 'Transfer']].map(([v, l]) => `<button type="button" class="${p.type === v ? 'on' : ''}" onclick="updateTxField('type','${v}')">${l}</button>`).join('')}
      </div>
      <div class="tx-amount">
        <input id="tx-amount" type="text" inputmode="decimal" autocomplete="off" placeholder="0.00" value="${escHtml(String(p.amount == null ? '' : p.amount))}" oninput="txAmountInput(this.value)" onkeydown="if(event.key==='Enter'){event.preventDefault();txNext();}">
        <select onchange="updateTxField('currency',this.value)">${CURRENCIES.map(c => `<option ${p.currency === c ? 'selected' : ''}>${c}</option>`).join('')}</select>
      </div>
      <div id="tx-eur" class="tx-eur dim" aria-live="polite">${txEurLine(p)}</div>
      ${isTransfer ? '' : `
      <div class="field tx-what-f"><span class="label-text" id="tx-what-l">${p.type === 'income' ? 'From whom?' : 'Where / who?'} <span style="opacity:.6;">(tap a past one to fill everything in)</span></span>
        <input id="tx-what" name="tx-search-q" type="text" role="combobox" aria-autocomplete="list" aria-controls="tx-suggestions" aria-labelledby="tx-what-l" value="${escHtml(p.comment || '')}" placeholder="${p.type === 'income' ? 'e.g. Salary, Parents' : 'e.g. Albert Heijn'}" autocomplete="off" data-1p-ignore data-lpignore="true" data-form-type="other" enterkeyhint="next" oninput="onTxNameInput(this.value)" onkeydown="if(event.key==='Enter'){event.preventDefault();txNext();}">
      </div>
      <div id="tx-suggestions" class="tx-suggestions" aria-label="Past names">${txSuggestionsHtml()}</div>
      ${isEdit && typeof merchantFormLineHtml === 'function' ? merchantFormLineHtml(p) : ''}`}`;
  } else if (step === 2 && isTransfer) {
    const endpointSelect = (field, value) => `
      <select class="tx-big-select" onchange="updateTxField('${field}',this.value)">
        <option value="">Choose…</option>
        ${transferEndpointOptions().map(g => `<optgroup label="${escHtml(g.label)}">${g.items.map(it => `<option value="${escHtml(it.ref)}" ${value === it.ref ? 'selected' : ''}>${escHtml(it.label)}</option>`).join('')}</optgroup>`).join('')}
      </select>`;
    body = `
      ${summary()}
      <label class="field"><span class="label-text">From</span>${endpointSelect('from', p.from)}</label>
      <div style="text-align:center;font-size:20px;opacity:.5;margin:2px 0;">↓</div>
      <label class="field"><span class="label-text">To</span>${endpointSelect('to', p.to)}</label>
      ${txInvestToggleHtml(p)}
      <div class="field tx-what-f"><span class="label-text" id="tx-what-l">What for? <span style="opacity:.6;">(optional)</span></span><input id="tx-what" name="tx-search-q" type="text" aria-labelledby="tx-what-l" value="${escHtml(p.comment || '')}" placeholder="e.g. Monthly savings" autocomplete="off" data-1p-ignore data-lpignore="true" data-form-type="other" onchange="updateTxField('comment',this.value)"></div>
      <div style="font-size:12px;opacity:.65;margin-top:10px;line-height:1.5;">Moves your own money between two places (bank, pocket, broker or exchange cash) — it isn't counted as income or spending. Currencies are converted automatically.</div>`;
  } else if (step === 2) {
    body = `
      ${summary()}
      <div class="tx-label">Category</div>
      <div class="tx-tiles">
        ${cats.map(c => `<button type="button" class="tx-tile ${p.categoryId === c.id ? 'on' : ''}" onclick="txPickCategory('${c.id}')"><span class="tx-tile-icon">${c.icon || '•'}</span><span class="tx-tile-name">${escHtml(c.name)}</span></button>`).join('')}
      </div>
      ${subcats.length ? `
        <div class="tx-label" id="tx-sub-label" style="margin-top:16px;">${escHtml(cat.name)} — which one? <span style="opacity:.5;font-weight:500;">(optional)</span></div>
        <div class="tx-chips">${subcats.map(sc => chip(p.subCategoryId === sc.id, `txPickSub('${sc.id}')`, `${sc.icon || ''} ${escHtml(sc.name)}`)).join('')}</div>` : ''}`;
  } else {
    const today = todayYmd(), yest = dateToYmd(new Date(appToday().getTime() - 864e5));
    const other = p.date !== today && p.date !== yest;
    const more = !!p._more || !!(p.location || p.description || p.logo || p.impact || p.business || p.warrantyUntil || (p.receipts || []).length);
    body = `
      ${summary()}
      ${p._ruleText ? `<div class="tx-auto">Filled in by your rule (${escHtml(p._ruleText)}) — <a href="#" onclick="event.preventDefault();txGo(2);">change</a></div>` : ''}
      ${!p._ruleText && p._autoFrom ? `<div class="tx-auto">Category filled in from your past “${escHtml(p._autoFrom)}” — <a href="#" onclick="event.preventDefault();txGo(2);">change</a></div>` : ''}
      <div class="tx-label">When?</div>
      <div class="tx-chips">
        ${chip(p.date === today, `updateTxField('date','${today}')`, 'Today')}
        ${chip(p.date === yest, `updateTxField('date','${yest}')`, 'Yesterday')}
        <label class="tx-chip ${other ? 'on' : ''} tx-date-chip">${other ? escHtml(ymdToDate(p.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })) : 'Other day'}<input type="date" value="${escHtml(p.date || '')}" onchange="updateTxField('date',this.value)"></label>
      </div>
      ${typeof txLockNoteHtml === 'function' ? txLockNoteHtml(p) : ''}
      ${txEarlyNoteHtml(p)}
      ${isTransfer ? '' : `
      ${data.accounts.length ? `<div class="tx-label">Account <span style="opacity:.5;font-weight:500;">(its balance follows)</span>${p.accountId ? '' : ' <span class="tx-need">pick one</span>'}</div>
      <div class="tx-chips">
        ${data.accounts.map(a => chip(p.accountId === a.id, `updateTxField('accountId','${a.id}')`, `${escHtml(a.name)}`)).join('')}
      </div>` : ''}
      ${(() => {
        const a = accountById(p.accountId), pks = a ? (a.pockets || []).filter(k => !k.finishedAt || +k.amountSaved > 0 || k.id === p.pocketId) : [];
        return pks.length ? `<div class="tx-label">Pocket</div>
      <div class="tx-chips">
        ${chip(!p.pocketId, `updateTxField('pocketId','')`, escHtml(mainBalanceName(a)))}
        ${pks.map(k => chip(p.pocketId === k.id, `updateTxField('pocketId','${k.id}')`, escHtml(k.name))).join('')}
      </div>` : '';
      })()}
      <div class="tx-label">Paid with</div>
      <div class="tx-chips">
        ${data.paymentMethods.map(pm => chip(p.paymentMethodId === pm.id, `updateTxField('paymentMethodId','${p.paymentMethodId === pm.id ? '' : pm.id}')`, `${pm.icon || ''} ${escHtml(pm.name)}`)).join('')}
      </div>`}
      <div class="tx-toggle-row" onclick="updateTxField('nature','${p.nature === 'Fixed' ? 'Variable' : 'Fixed'}');txRepeatShow()">
        <div><div style="font-weight:600;">Repeats</div><div style="font-size:12px;opacity:.6;">${p.nature === 'Fixed' ? escHtml(recurLabel(txRepeatSeries(p))) : 'Rent, a subscription, a daily coffee… added by itself on its day'}</div></div>
        <div class="toggle ${p.nature === 'Fixed' ? 'on' : ''}"></div>
      </div>
      ${p.nature === 'Fixed' ? txRepeatHtml(p) : ''}
      <button type="button" class="tx-more-btn" onclick="ui.modal.payload._more=!${more};render();">${more ? '▴ Fewer options' : '▾ More options'} <span style="opacity:.65;">${isTransfer ? 'note, logo' : p.type === 'expense' ? 'note, place, receipt, warranty, logo' : 'note, place, logo, personal impact'}</span></button>
      ${more ? `
        <label class="field"><span class="label-text">Note</span><input value="${escHtml(p.description || '')}" placeholder="Any extra detail" onchange="updateTxField('description',this.value)"></label>
        ${isTransfer ? `
        <label class="field"><span class="label-text">Logo <span style="opacity:.6;">(a link, or a file from your folders)</span></span>
          <div style="display:flex;gap:6px;align-items:center;"><input id="tf-logo" style="flex:1;" value="${escHtml(p.logo || '')}" placeholder="Paste a link, or pick a file" onchange="updateTxField('logo',this.value)">${logoPickerButtonHtml('tf-logo')}</div>
          ${logoPickerPopoverHtml('tf-logo')}
        </label>` : `
        <label class="field"><span class="label-text">Place</span><input value="${escHtml(p.location || '')}" placeholder="e.g. Maastricht" onchange="updateTxField('location',this.value)"></label>
        ${p.type === 'expense' ? txInvestToggleHtml(p) : ''}
        ${p.type === 'expense' ? `<div class="tx-toggle-row" onclick="updateTxField('business', ${p.business ? 'false' : 'true'})">
          <div><div style="font-weight:600;">Business expense</div><div style="font-size:12px;opacity:.65;">Marked for your own records and taxes</div></div>
          <div class="toggle ${p.business ? 'on' : ''}"></div>
        </div>` : ''}
        ${p.type === 'expense' && typeof txReceiptsBlockHtml === 'function' ? txReceiptsBlockHtml(p) : ''}
        ${(() => { let h = ''; runHooks('__txFormBlocks', f => { h += f(p) || ''; }); return h; })()}
        <div class="tx-label">Personal impact</div>
        <div class="tx-chips">
          ${chip(!p.impact, `updateTxField('impact','')`, 'Neutral')}
          ${chip(p.impact === 'positive', `updateTxField('impact','positive')`, 'Positive')}
          ${chip(p.impact === 'negative', `updateTxField('impact','negative')`, 'Negative')}
        </div>
        <label class="field"><span class="label-text">Logo <span style="opacity:.6;">(reused next time you log this name)</span></span>
          <div style="display:flex;gap:6px;align-items:center;"><input id="tf-logo" style="flex:1;" value="${escHtml(p.logo || '')}" placeholder="Paste a link, or pick a file" onchange="updateTxField('logo',this.value)">${logoPickerButtonHtml('tf-logo')}</div>
          ${logoPickerPopoverHtml('tf-logo')}
        </label>`}` : ''}`;
  }
  return `
    <div class="modal-head"><div class="modal-title">${p._inboxId ? 'Edit before adding' : isEdit ? 'Edit transaction' : 'New transaction'}</div><button class="close-x" aria-label="Close" onclick="closeModal()">✕</button></div>
    <div class="tx-steps">${steps.map(([l, n]) => `<button type="button" class="tx-step ${step === n ? 'on' : ''} ${n < 3 && done[n] ? 'done' : ''}" onclick="txGo(${n})" ${n > 1 && !done[1] && !isEdit ? 'disabled' : ''}><span>${n < 3 && done[n] && step !== n ? '✓' : n}</span>${l}</button>`).join('')}</div>
    <div class="tx-body">${body}</div>
    <div class="tx-footer">
      ${step > 1 ? `<button class="btn" onclick="txGo(${step - 1})">← Back</button>` : (isEdit ? `<button class="btn danger ghost" onclick="if(deleteBudgetTx('${p.id}')!==false)closeModal();">Delete</button>` : '<span></span>')}
      ${step < 3 && !(p._inboxId && complete) ? `<button class="btn ${complete && step === 1 ? '' : 'primary'}" id="tx-next" onclick="txNext()" ${done[step] ? '' : 'disabled'}>Next →</button>` : ''}
      ${complete && p._inboxId ? inboxFormActions() : complete && (step === 3 || isEdit || p._fromSuggestion) ? `<button class="btn primary" onclick="saveTxForm()">Save</button>` : ''}
    </div>`;
};
/* The form's rhythm as a series, so the preview uses the same maths as the real thing. */
function txRepeatSeries(p) {
  const date = p.date || todayYmd(), every = p.every || 'month';
  return { every: every === 'month' ? undefined : every, days: every === 'twice' ? (p.everyDays || recurDefaultDays(date)) : undefined, from: date, day: +date.slice(8, 10) || 1, lastDate: date, lastMonth: ymOf(date) };
}
function txRepeatHtml(p) {
  const every = p.every || 'month', st = txRepeatSeries(p), date = p.date || todayYmd(), amount = parseFloat(p.amount) || 0;
  const pattern = recurPattern(st, date), after = date > todayYmd() ? date : todayYmd();
  const until = txRepeatUntil(p);
  const hits = recurDates(Object.assign({}, st, { until: until || undefined }), recurAddDays(after, 1), recurAddDays(after, 400)).slice(0, 3);
  const verb = p.type === 'income' ? 'Brings in' : p.type === 'transfer' ? 'Moves' : 'Costs';
  const costs = [every === 'month' ? '' : `about <b>${fmtMoney(recurPerMonth(st, amount), p.currency)}</b> a month`, every === 'year' ? '' : `<b>${fmtMoney(amount * recurOf(st).perYear, p.currency)}</b> a year`].filter(Boolean);
  const cell = c => `<span class="rc-cell ${c.on ? 'on' : ''} ${c.past ? 'past' : ''}">${c.label || ''}</span>`;
  return `
    <div class="rc">
      <div class="tx-chips">${RECUR_RHYTHMS.map(r => `<button type="button" class="tx-chip ${r.id === every ? 'on' : ''}" onclick="updateTxField('every','${r.id}');txRepeatShow()">${r.chip}</button>`).join('')}</div>
      ${every === 'twice' ? `<div class="rc-days" role="group" aria-label="Which two days">${[1, 2, 3, 4, 5, 6, 0].map(d => `<button type="button" class="rc-day ${st.days.includes(d) ? 'on' : ''}" aria-pressed="${st.days.includes(d)}" aria-label="${RECUR_DAY_NAMES[d]}" onclick="txRepeatDay(${d})">${RECUR_DAY_NAMES[d][0]}</button>`).join('')}</div>` : ''}
      ${txRepeatEndHtml(p, st)}
      <div class="rc-preview">
        <div class="rc-shape ${pattern.kind}" aria-hidden="true">${pattern.kind === 'weeks' ? ['M', 'T', 'W', 'T', 'F', 'S', 'S'].map(d => `<span class="rc-head">${d}</span>`).join('') : ''}${pattern.cells.map(cell).join('')}</div>
        <div class="rc-text">
          <div class="rc-next"><span>Next</span> ${hits.length ? hits.map(d => `<i>${escHtml(ymdToDate(d).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }))}</i>`).join(' · ') : '<i>none: this is the last one</i>'}</div>
          ${until ? `<div class="rc-last"><span>Last</span> <i>${escHtml(ymdToDate(until).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }))}</i>${p.endMode === 'times' ? ` · ${+p.times} in all` : ''}</div>` : ''}
          ${amount ? `<div class="rc-cost">${verb} ${costs.join(', ')}</div>` : ''}
        </div>
      </div>
    </div>`;
}
/* When it ends (6 Dec 2026): never, on a date, or after a number of times counted from this one. */
function txRepeatUntil(p) {
  const mode = p.endMode || 'never', date = p.date || todayYmd();
  if (mode === 'date') return /^\d{4}-\d{2}-\d{2}$/.test(p.until || '') ? (p.until < date ? date : p.until) : '';
  if (mode === 'times') return +p.times >= 1 ? recurNthDate(txRepeatSeries(p), date, Math.min(999, Math.floor(+p.times))) : '';
  return '';
}
function txRepeatEndHtml(p) {
  const mode = p.endMode || 'never', seg = (v, l) => `<button type="button" class="seg ${mode === v ? 'on' : ''}" aria-pressed="${mode === v}" onclick="txRepeatEnd('${v}')">${l}</button>`;
  return `<div class="rc-end">
      <span class="rc-end-l">Ends</span>
      <div class="seg-row" role="group" aria-label="When it ends" style="margin:0;">${seg('never', 'Never')}${seg('date', 'On a date')}${seg('times', 'After…')}</div>
      ${mode === 'date' ? `<input type="date" class="rc-end-in" aria-label="Last day" min="${escHtml(p.date || todayYmd())}" value="${escHtml(p.until || '')}" onchange="updateTxField('until',this.value);txRepeatShow()">` : ''}
      ${mode === 'times' ? `<label class="rc-end-times"><input type="number" class="rc-end-in" inputmode="numeric" min="1" max="999" step="1" aria-label="How many times in all" value="${escHtml(String(p.times || ''))}" placeholder="12" onchange="updateTxField('times',this.value);txRepeatShow()"> times in all</label>` : ''}
    </div>`;
}
function txRepeatEnd(mode) {
  const p = ui.modal.payload;
  if (mode === 'date' && !p.until) {
    // A first guess you can change: a year from its day.
    const d = ymdToDate(p.date || todayYmd()); d.setFullYear(d.getFullYear() + 1); p.until = dateToYmd(d);
  }
  if (mode === 'times' && !p.times) p.times = '12';
  updateTxField('endMode', mode);
  txRepeatShow();
}
/* The preview sits at the bottom of a long step: bring it into view when it changes. */
function txRepeatShow() { const el = document.querySelector('.rc-preview'); if (el) el.scrollIntoView({ block: 'nearest' }); }
/* Two days, always: a third one takes the place of the older pick. */
function txRepeatDay(d) {
  const p = ui.modal.payload, days = (p.everyDays || txRepeatSeries(p).days).slice();
  if (days.includes(d)) return;
  updateTxField('everyDays', [days[days.length - 1], d].sort((x, y) => x - y));
}
/* Which steps are filled in: 1 = an amount above 0; 2 = a category (or both ends of a transfer). */
function txStepDone(p) {
  const amt = parseFloat(String(p.amount).replace(',', '.'));
  return { 1: amt > 0, 2: p.type === 'transfer' ? !!(p.from && p.to && p.from !== p.to) : !!p.categoryId, 3: true };
}
/* Under the amount in the form, for another currency: what it is in euros, at the rate of its day
   once known (txEUR), else today's. */
function txEurLine(p) {
  if (!p || !p.currency || p.currency === 'EUR') return '';
  const a = Math.abs(parseFloat(p.amount)) || 0;
  const t = { amount: a, currency: p.currency, date: p.date, fxDay: p.fxDay };
  const ok = txFxDayOk(t), rate = ok ? t.fxDay.rate : fxRate(p.currency);
  const when = ok ? `rate of ${shortDay(t.fxDay.day)}` : p.date && p.date < todayYmd() ? "today's rate until that day's is found" : "today's rate";
  return `${a ? `= ${fmtMoney(txEUR(t))} · ` : ''}${when}${rate ? `: 1 € = ${fmtMoney(rate, p.currency)}` : ''}`;
}
function txAmountInput(v) {
  if (!ui.modal) return;
  ui.modal.payload.amount = v.replace(',', '.');
  const eurEl = document.getElementById('tx-eur');
  if (eurEl) eurEl.innerHTML = txEurLine(ui.modal.payload);
  const btn = document.getElementById('tx-next');
  if (btn) btn.disabled = !txStepDone(ui.modal.payload)[1];
}
function txGo(n) { if (!ui.modal) return; ui.modal.payload.step = n; render(); txFocusStep(); }
function txNext() {
  const p = ui.modal && ui.modal.payload;
  if (!p) return;
  const step = p.step || 1;
  if (!txStepDone(p)[step]) return;
  // A name you've used before: its category, account and payment method are filled in for you,
  // and the category step is skipped (you can still go back to it).
  if (step === 1 && p.type !== 'transfer' && !p.categoryId && p.comment) {
    // Your own rules first (Budget → Categories → Rules), then what Trackr learned.
    const rule = typeof ruleForTx === 'function' ? ruleForTx({ name: p.comment, amount: parseFloat(p.amount) || 0, type: p.type, accountId: p.accountId }) : null;
    if (rule) {
      const ch = ruleChanges(rule, p.type);
      Object.assign(p, ch);
      p._ruleText = ruleSummary(rule).ifs;
      if (ch.categoryId) { txGo(3); return; }
    }
    const past = learnedTxFor(p.comment, p.type);
    if (past) {
      Object.assign(p, { categoryId: past.categoryId, subCategoryId: past.subCategoryId || '', paymentMethodId: p.paymentMethodId || past.paymentMethodId || '', accountId: p.accountId || past.accountId || '', logo: p.logo || past.logo || '' });
      p._autoFrom = past.comment;
      txGo(3);
      return;
    }
  }
  txGo(Math.min(3, step + 1));
}
function txPickCategory(id) {
  const p = ui.modal.payload;
  if (p.categoryId !== id) { p.categoryId = id; p.subCategoryId = ''; }
  const cats = data.categories[p.type === 'income' ? 'income' : 'expense'] || [];
  const c = cats.find(x => x.id === id);
  render();
  // No sub-categories to pick from: straight on to the details.
  if (!c || !(c.subcategories || []).length) { txGo(3); return; }
  const lbl = document.getElementById('tx-sub-label');
  if (lbl) lbl.scrollIntoView({ block: 'center', behavior: 'smooth' });
}
function txPickSub(id) { const p = ui.modal.payload; p.subCategoryId = p.subCategoryId === id ? '' : id; txGo(3); }
/* Puts the cursor where you type next, so on a phone the right keyboard is already open. */
function txFocusStep() {
  const p = ui.modal && ui.modal.payload;
  if (!p || (p.step || 1) !== 1) return;
  const el = document.getElementById(p.amount ? (p.type === 'transfer' ? 'tx-amount' : 'tx-what') : 'tx-amount');
  if (el && document.activeElement !== el) { try { el.focus({ preventScroll: true }); } catch (e) { el.focus(); } }
}
/* Past names for the name field, best first. A name you typed in full is
   offered too (tapping it fills in its category, account…). Names match like logos (txNameKey:
   case, accents and spaces ignored); the newest spelling is shown. Order: the same name, then
   names that start with what you typed, then a word that starts with it, then anywhere in it;
   ties go to the name used most, then the newest. With nothing typed: the names you use most
   in the last 4 months. Pure (tested in the page, tx-suggest.spec). */
function txNameSuggestions(txs, type, typed, today, max) {
  const q = txNameKey(typed), words = String(typed || '').trim().toLowerCase();
  const by = new Map();
  (txs || []).forEach(t => {
    if (!t || !t.comment || (type && t.type !== type)) return;
    const k = txNameKey(t.comment);
    if (!k) return;
    let e = by.get(k);
    if (!e) { e = { key: k, name: t.comment, date: '', count: 0, recent: 0, t }; by.set(k, e); }
    e.count++;
    if (String(t.date || '') >= e.date) { e.date = String(t.date || ''); e.name = t.comment; e.t = t; }
    const age = today && t.date ? Date.parse(today) - Date.parse(t.date) : NaN;
    if (age >= 0 && age <= 122 * 864e5) e.recent++;
  });
  let list = Array.from(by.values());
  if (q) {
    const rank = e => {
      if (e.key === q) return 0;
      if (e.key.startsWith(q)) return 1;
      if (words && e.name.toLowerCase().split(/[^\p{L}\p{N}]+/u).some(w => w.startsWith(words))) return 2;
      return e.key.includes(q) ? 3 : 9;
    };
    list = list.map(e => Object.assign(e, { rank: rank(e) })).filter(e => e.rank < 9)
      .sort((a, b) => a.rank - b.rank || b.count - a.count || (b.date > a.date ? 1 : b.date < a.date ? -1 : 0));
  } else {
    list = list.filter(e => e.recent > 0).sort((a, b) => b.recent - a.recent || (b.date > a.date ? 1 : -1));
  }
  return list.slice(0, max || 12).map(e => ({ name: e.name, key: e.key, count: e.count, categoryId: e.t.categoryId || '', logo: e.t.logo || '' }));
}
function txSuggestionsHtml() {
  const p = ui.modal && ui.modal.payload;
  if (!p || p.type === 'transfer') return '';
  const list = txNameSuggestions(data.budgetTransactions, p.type, p.comment || '', todayYmd(), 12);
  ui.txSuggestions = list.map(x => x.name);
  const typedKey = txNameKey(p.comment || '');
  const cats = data.categories[p.type === 'income' ? 'income' : 'expense'] || [];
  return list.map(x => {
    const c = cats.find(cc => cc.id === x.categoryId);
    const on = x.key === typedKey && !!p.categoryId && p.categoryId === x.categoryId;
    return `<button type="button" class="tx-chip tx-sugg ${on ? 'on' : ''}" data-n="${escHtml(x.name)}" onpointerdown="event.preventDefault()" onclick="applyTxSuggestion(this.dataset.n)" title="${escHtml(x.name)}${c ? ' · ' + escHtml(c.name) : ''}">${c && c.icon ? `<span aria-hidden="true">${c.icon}</span>` : ''}<span class="tx-sugg-n">${escHtml(x.name)}</span>${x.count > 1 ? `<span class="tx-sugg-c">×${x.count}</span>` : ''}</button>`;
  }).join('');
}
function updateTxField(field, value) {
  if (!ui.modal) return;
  const accBefore = ui.modal.payload.accountId;
  ui.modal.payload[field] = value;
  const p = ui.modal.payload;
  if (field === 'type') { p.categoryId = ''; p.subCategoryId = ''; }
  if (field === 'categoryId') { p.subCategoryId = ''; }
  if (field === 'warrantyUntil') delete p.warrantyNoted; // a new date gets its reminder again
  // "Paid with: Cash" and the cash wallet pick each other (wallet.js).
  if (typeof walletLinkTxField === 'function') walletLinkTxField(p, field, value);
  if (p.accountId !== accBefore) p.pocketId = ''; // a pocket belongs to its account
  // Default the amount's currency to whatever the money is leaving, so a transfer out of a EUR
  // account starts in EUR — still changeable, and converted automatically if the other side differs.
  if (p.type === 'transfer' && (field === 'from' || field === 'type')) {
    const ep = transferEndpoint(p.from);
    if (ep) p.currency = ep.ccy;
  }
  render();
}
/* Item 9: live suggestion list as you type a name — patches just the suggestion strip (no
   full render, so the name field never loses focus mid-keystroke), same pattern used
   elsewhere (onSnapRowInput, onEntryInput, updateCryptoBrokerLogoPreview). */
function onTxNameInput(value) {
  if (!ui.modal) return;
  ui.modal.payload.comment = value;
  const container = document.getElementById('tx-suggestions');
  if (container) { container.innerHTML = txSuggestionsHtml(); container.scrollLeft = 0; }
}
/* Item 9: clicking a suggestion auto-fills every field that can reasonably be reused from the
   most recent past transaction with that exact name — category, sub-category, logo, location,
   description, payment method, recurring status, currency — leaving amount/date for the user
   to set fresh (a full re-render is fine here since it's a deliberate click, not a keystroke). */
function applyTxSuggestion(name) {
  if (!ui.modal) return;
  const match = data.budgetTransactions.filter(t => t.comment === name).sort((a, b) => new Date(b.date) - new Date(a.date))[0];
  if (!match) return;
  const p = ui.modal.payload;
  Object.assign(p, {
    comment: name, type: match.type, categoryId: match.categoryId, subCategoryId: match.subCategoryId || '',
    paymentMethodId: match.paymentMethodId || '', accountId: match.accountId || '', nature: match.nature, currency: match.currency,
    location: match.location || '', description: match.description || '', logo: match.logo || '', impact: match.impact || '',
    from: match.from || '', to: match.to || '',
  });
  ui.txSuggestions = [];
  // Everything but the amount and date is known now: Save is offered right away, and Next goes
  // to the details in case you want to change something.
  p._fromSuggestion = true;
  render();
}
function saveTxForm() {
  const p = ui.modal.payload;
  const isTransfer = p.type === 'transfer';
  if (isTransfer) {
    const amt = parseFloat(p.amount);
    if (!p.from || !p.to) { alert('Choose where the money comes from and where it goes.'); return; }
    if (p.from === p.to) { alert('"From" and "To" are the same place — pick two different ones.'); return; }
    if (isNaN(amt) || amt <= 0) { alert('Enter an amount greater than zero.'); return; }
    if (!transferEndpoint(p.from) || !transferEndpoint(p.to)) { alert("One of those places doesn't exist anymore — pick it again."); return; }
  } else if (!p.categoryId || p.amount === '' || isNaN(parseFloat(p.amount))) return;
  // Money always goes somewhere: an income or expense needs its account.
  if (!isTransfer && data.accounts.length && !accountById(p.accountId)) { alert('Choose the account this money went through, so its balance follows.'); return; }
  const comment = (p.comment || '').trim();
  // One logo per name: a blank logo takes the one already used for this name (else a matching
  // built-in logo); a logo set here is then shared with every transaction of that name (below).
  let logo = (p.logo || '').trim();
  if (!logo && comment) logo = txLogoForName(comment, p.id);
  if (!logo && comment && p.type !== 'transfer') logo = builtinLogoFor(comment);
  const record = {
    id: p.id || uid('tx'), date: p.date, type: p.type, categoryId: isTransfer ? null : p.categoryId, subCategoryId: isTransfer ? null : (p.subCategoryId || null),
    nature: p.nature, paymentMethodId: isTransfer ? null : (p.paymentMethodId || null), accountId: isTransfer ? null : (p.accountId || null), currency: p.currency, amount: Math.abs(parseFloat(p.amount)),
    comment, location: isTransfer ? '' : (p.location || '').trim(), description: (p.description || '').trim(), logo, impact: isTransfer ? '' : (p.impact || ''),
  };
  if (p.recurringId) record.recurringId = p.recurringId;
  if (!isTransfer && p.pocketId) record.pocketId = p.pocketId;
  // Links and marks the form doesn't show are kept when you edit (an income's split, its invoice…).
  ['invoiceId', 'split', 'confirmed', 'oneOff', 'receipts', 'warrantyUntil', 'warrantyNoted', 'tripId', 'forMonth'].forEach(k => { if (p[k] != null && p[k] !== '') record[k] = p[k]; });
  if (p.fxDay && p.fxDay.ccy === record.currency && p.fxDay.date === record.date) record.fxDay = p.fxDay; // its day's rate, while day and currency stay
  // "Count as investing": this transaction only, never others (the user's rule, 18 Nov 2026).
  if ((isTransfer || p.type === 'expense') && (p._invest != null ? p._invest : p.invest)) record.invest = true;
  if (p._extra) Object.assign(record, p._extra); // filled in by another page (budgetConfirm, balances.js)
  if (p.type === 'expense' && p.business) { record.business = true; if (p.vatRate != null && p.vatRate !== '') record.vatRate = +p.vatRate; }
  // Edited by hand: its category is yours now (off the "To review" list).
  if (p.id) { const was = data.budgetTransactions.find(t => t.id === p.id); if (was && (was.reviewed || isToReview(was))) record.reviewed = true; }
  if (isTransfer) {
    // Snapshot the labels too, so the entry stays readable if a pocket/broker is later deleted.
    Object.assign(record, { from: p.from, to: p.to, fromLabel: transferEndpoint(p.from).label, toLabel: transferEndpoint(p.to).label });
  }
  // Reverse whatever this transaction previously did to its linked account's balance before
  // applying its new effect — otherwise editing the amount/account/type would double-count.
  const idx = p.id ? data.budgetTransactions.findIndex(t => t.id === p.id) : -1;
  const prior = idx !== -1 ? data.budgetTransactions[idx] : null;
  // Balances from transactions (balances.js): worked out with this change in place of the old one,
  // no balance may go below zero. The form stays open with why.
  if (prior && prior.updatedAt) record.updatedAt = prior.updatedAt; // stamped again at save only if it changed
  if (prior && prior.fxIn && !record.fxIn) record.fxIn = prior.fxIn; // its conversion, kept while amount and currency stay
  if (balancesFromTx()) {
    const why = typeof balanceWhyRefused === 'function' ? balanceWhyRefused([record], prior ? [prior.id] : []) : '';
    if (why) { alert(why); return; }
  }
  if (prior) applyTxToAccountBalance(prior, -1);
  // A pocket / broker / exchange can't go below zero, so refuse a transfer or a pocket payment bigger
  // than what's actually there (checked after undoing the old version, so editing down/up works).
  const src = txSource(record);
  if (src && !balancesFromTx() && !txSourceHolds(src, record)) {
    if (prior) applyTxToAccountBalance(prior, 1);
    const need = convertCurrency(record.amount, record.currency, src.ccy);
    alert(`${src.label} only holds ${fmtMoney(src.get(), src.ccy)}, so ${fmtMoney(need, src.ccy)} can't be ${isTransfer ? 'moved out of it' : 'paid from it'}.`);
    return;
  }
  if (prior) data.budgetTransactions[idx] = record;
  else data.budgetTransactions.push(record);
  // One that had no account gets linked like the "link" buttons do (older than the balance check:
  // already in it); everything else moves its balance as before.
  if (prior && !isTransfer && !prior.accountId) linkTxAccount(record, record.accountId);
  else applyTxToAccountBalance(record, 1);
  if (record.logo && record.comment) shareTxLogoByName(record.comment, record.logo);
  const series = attachToRecurringSeries(record, { setDay: !!prior && prior.nature === 'Fixed', every: p.every, days: p.every === 'twice' ? txRepeatSeries(p).days : undefined,
    until: txRepeatUntil(p), times: (p.endMode === 'times' && txRepeatUntil(p)) ? Math.floor(+p.times) : 0 });
  runRecurring();
  save(); closeModal();
  if (typeof p._then === 'function') { if (data.budgetTransactions.some(t => t.id === record.id)) p._then([record.id], record); return; } // the page that filled it in finishes its part (unless the save was refused)
  if (window.__quietBatch) return;
  const earlyName = series && series.early ? ymdToDate(series.early + '-01').toLocaleDateString('en-GB', { month: 'long' }) : '';
  if (typeof fxSuccess === 'function') fxSuccess(earlyName ? `Came early: counted for ${earlyName}` : p.type === 'transfer' ? 'Transfer saved' : 'Transaction saved');
  // A new salary / freelance income: offer to split it (Budget → Income plan).
  if (!prior && typeof incomePlanOffer === 'function') incomePlanOffer(record);
  budgetCheckAfterSave(record, prior && prior.type === 'expense' && prior.categoryId === record.categoryId && ymOf(prior.date) === ymOf(record.date) ? txEUR(record) - txEUR(prior) : txEUR(record));
}
/* ===================== Investments ===================== */
function renderInvestments() {
  const value = portfolioValue(), invested = investedTotal(), pl = portfolioPL(), plPct = portfolioPLPct();
  const byPositionValueDesc = (a, b) => positionValue(b) - positionValue(a);
  const byTypeValueDesc = (a, b) => b.positions.reduce((s, p) => s + positionValue(p), 0) - a.positions.reduce((s, p) => s + positionValue(p), 0);
  // Whole-portfolio summary (every asset class, incl. crypto) stays at the page level, shared
  // across tabs — but anything broker/exchange-specific now lives INSIDE each tab, scoped to
  // what that tab actually shows, so switching to Crypto never surfaces Stocks & ETFs brokers.
  const allByType = data.categories.asset
    .map(t => ({ type: t.name, positions: positionsByAssetType(t.name).slice().sort(byPositionValueDesc) }))
    .filter(x => x.positions.length).sort(byTypeValueDesc);
  const breakdownSegments = allByType.map(x => ({ label: x.type, value: x.positions.reduce((s, p) => s + positionValue(p), 0), color: assetTypeColor(x.type) })).sort((a, b) => b.value - a.value);
  const breakdownTotal = breakdownSegments.reduce((s, x) => s + x.value, 0) || 1;

  return `
  <div class="page surface-dark">
    <div class="page-head">
      <div>${typeof wealthHubHtml === 'function' ? `<button class="link-btn wh-back" onclick="goPage('wealth')">${ic('chevronLeft', 14)} Wealth</button>` : ''}<h1 class="page-title">Portfolio</h1><div class="page-subtitle">${typeof portfolioChartHtml === 'function' ? `${fmtMoney(value)} with cash · invested ${fmtMoney(invested)} · EUR/USD ${eurUsd().toFixed(4)}` : 'Investment overview'}</div></div>
      <div class="row-flex" style="gap:8px;">
        ${typeof newNavOn === 'function' && newNavOn() ? '' : `<button class="btn" onclick="goPage('watchlist')" title="Prices you follow without owning them, with alerts">${ic('eye', 15)} Watchlist</button>`}
        <button class="btn" onclick="refreshPrices()" title="Fetch the latest live price for every Stock/ETF/other asset (by ISIN) and every crypto holding">${ui.assetPriceFetching || ui.cryptoPriceFetching ? '…' : '↻'} Refresh</button>
      </div>
    </div>

    ${typeof portfolioChartHtml === 'function' ? portfolioChartHtml() : `<div class="card-dark stack-gap-8" style="margin-bottom:20px;">
      <div class="eyebrow">Total value — whole portfolio (${data.settings.defaultCurrency})</div>
      <div class="big-number">${fmtMoney(value)}</div>
      <div class="perf ${pl >= 0 ? 'positive' : 'negative'}" style="font-weight:700;">${pl >= 0 ? '▲' : '▼'} ${fmtMoney(Math.abs(pl))} (${fmtPct(Math.abs(plPct), false)})</div>
      <div style="font-size:12.5px;opacity:.65;">Invested: ${fmtMoney(invested)} · EUR/USD: ${eurUsd().toFixed(4)}</div>
    </div>`}

    ${typeof portfolioChartHtml === 'function' ? '' : typeof allocationCardHtml === 'function'
      ? allocationCardHtml({ title: 'Portfolio breakdown', cls: 'card-dark', style: 'margin-bottom:20px;', link: "goPage('wealth')", empty: 'No positions yet.', segs: breakdownSegments.map(x => Object.assign({}, x, { color: typeof typeColor === 'function' ? typeColor(x.label) : x.color })) })
      : ''}

    ${typeof investAccountsStripHtml === 'function' ? investAccountsStripHtml() : ''}
    ${typeof portfolioChartHtml === 'function' ? '' : investedByTypeCardHtml()}

    <div class="tab-row" style="margin-bottom:20px;">
      <button class="tab-btn ${ui.investmentsTab === 'stocks' ? 'active' : ''}" onclick="setInvestmentsTab('stocks')">Stocks &amp; ETFs</button>
      <button class="tab-btn ${ui.investmentsTab === 'crypto' ? 'active' : ''}" onclick="setInvestmentsTab('crypto')">Crypto</button>
      <button class="tab-btn ${ui.investmentsTab === 'other' ? 'active' : ''}" onclick="setInvestmentsTab('other')">Other Assets</button>
      <button class="tab-btn ${ui.investmentsTab === 'loan' ? 'active' : ''}" onclick="setInvestmentsTab('loan')">Loan</button>
    </div>

    ${ui.investmentsTab === 'loan' ? (typeof renderLoanTab === 'function' ? renderLoanTab() : '') : ui.investmentsTab === 'other' ? renderOtherAssetsTab() : ui.investmentsTab === 'crypto' ? renderCryptoTab() : renderStocksEtfTab()}
  </div>`;
}
function setInvestmentsTab(t) { ui.investmentsTab = t; render(); }
/* How much money went into each kind of investment (cost basis), what it's worth now, and the
   difference — the "where did my money go" view next to the value-based breakdown above. */
function investedByTypeCardHtml() {
  const groups = {};
  allInvestmentPositions().forEach(p => {
    const a = p.assetRef ? assetById(p.assetRef) : null;
    const g = a ? assetGroup(a) : (p.assetType || 'Other');
    const r = groups[g] || (groups[g] = { type: g, invested: 0, value: 0, retW: 0, retV: 0 });
    const v = positionValue(p);
    r.invested += positionCost(p);
    r.value += v;
    const ret = a ? assetReturn5y(a) : null;
    if (ret != null) { r.retW += ret * v; r.retV += v; }
  });
  const rows = Object.values(groups).map(r => Object.assign(r, { pl: r.value - r.invested, ret: r.retV ? r.retW / r.retV : null }))
    .filter(r => r.invested > 0 || r.value > 0).sort((a, b) => b.invested - a.invested);
  if (!rows.length) return '';
  const tot = rows.reduce((s, r) => ({ invested: s.invested + r.invested, value: s.value + r.value }), { invested: 0, value: 0 });
  const anyRet = rows.some(r => r.ret != null);
  const pct = (pl, inv) => (inv ? ` (${pl >= 0 ? '+' : ''}${(pl / inv * 100).toFixed(1)}%)` : '');
  return `
    <div class="card-dark" style="margin-bottom:20px;">
      <div style="font-weight:700;margin-bottom:4px;">Invested by type</div>
      <div style="font-size:12px;opacity:.65;margin-bottom:12px;">Set each investment's type and 5-year average return in its edit form.</div>
      <div style="overflow-x:auto;">
        <table class="data-table" tabindex="0">
          <thead><tr><th>Type</th><th class="num">Invested</th><th class="num">Share</th><th class="num">Value now</th><th class="num">Gain / loss</th>${anyRet ? '<th class="num">5-yr avg</th>' : ''}</tr></thead>
          <tbody>
            ${rows.map(r => `<tr>
              <td><span style="display:inline-block;width:9px;height:9px;border-radius:3px;background:${assetGroupColor(r.type)};margin-right:7px;"></span>${escHtml(r.type)}</td>
              <td class="num">${fmtMoney(r.invested)}</td>
              <td class="num" style="opacity:.6;">${tot.invested ? (r.invested / tot.invested * 100).toFixed(0) : 0}%</td>
              <td class="num">${fmtMoney(r.value)}</td>
              <td class="num ${r.pl >= 0 ? 'positive' : 'negative'}">${r.pl >= 0 ? '+' : ''}${fmtMoney(r.pl)}${pct(r.pl, r.invested)}</td>
              ${anyRet ? `<td class="num">${r.ret != null ? r.ret.toFixed(1) + '%/yr' : '<span style="opacity:.4;">—</span>'}</td>` : ''}
            </tr>`).join('')}
            <tr style="font-weight:700;"><td>Total</td><td class="num">${fmtMoney(tot.invested)}</td><td class="num" style="opacity:.6;">100%</td><td class="num">${fmtMoney(tot.value)}</td>
              <td class="num ${tot.value - tot.invested >= 0 ? 'positive' : 'negative'}">${tot.value - tot.invested >= 0 ? '+' : ''}${fmtMoney(tot.value - tot.invested)}${pct(tot.value - tot.invested, tot.invested)}</td>${anyRet ? '<td></td>' : ''}</tr>
          </tbody>
        </table>
      </div>
    </div>`;
}

/* Shared "add position" quick actions — identical on the Stocks & ETFs and Other Assets tabs. */
/* Same three quick actions on every Investments tab — only the primary action's label/handler
   changes (e.g. Crypto's "+ Add crypto"), so Stocks & ETFs / Crypto / Other Assets look and
   behave identically here. */
function positionQuickActionsHtml(opts) {
  const { addLabel = '+ Add position', addAction = 'openTxnForm()' } = opts || {};
  return `
    <div class="grid-3" style="margin-bottom:22px;">
      <button class="btn primary" onclick="${addAction}">${addLabel}</button>
      <button class="btn" onclick="goPositionsImport()" title="Update all positions, prices and cash of your brokers from one Excel/CSV file">Import Excel</button>
      <button class="btn" onclick="goManualPrices()">Manual Prices</button>
    </div>`;
}
/* Shared "Brokers" card, used the same way on both the Stocks & ETFs tab (full detail: cash
   balance, APY, "+ Add broker") and the Other Assets tab (scoped to non-Stock/ETF/Crypto
   positions only, no cash — cash is a whole-broker balance already shown once on the Stocks &
   ETFs instance, so repeating it here would double-count it). Crypto has its own analogous
   "Exchanges" card instead (see renderCryptoTab()) since exchanges are free-text, not broker
   records. */
function brokersCardHtml(opts) {
  const { assetTypes = null, showCash = true, showAddBroker = true } = opts || {};
  const rows = data.brokers.map(b => {
    const positions = (assetTypes ? positionsByBroker(b.id).filter(p => assetTypes.includes(p.assetType)) : positionsByBroker(b.id))
      .slice().sort((a, b2) => positionValue(b2) - positionValue(a));
    const hasCash = showCash && brokerCash(b) > 0;
    const val = positions.reduce((s, p) => s + positionValue(p), 0) + (hasCash ? toEUR(brokerCash(b), brokerCashCurrency(b)) : 0);
    return { b, positions, hasCash, val };
  }).filter(r => r.positions.length || r.hasCash).sort((a, b) => b.val - a.val);
  if (!rows.length && !showAddBroker) return '';
  return `
    <div class="card-dark" style="margin-bottom:20px;">
      <div class="row-flex" style="margin-bottom:14px;">
        <div style="font-weight:700;">Brokers</div>
        ${showAddBroker ? `<button class="btn small" onclick="openBrokerForm()">+ Add broker</button>` : ''}
      </div>
      <div class="stack-gap-12">
        ${rows.map(({ b, positions, hasCash, val }) => {
          const expanded = ui.openBrokerId === b.id;
          return `<div class="card-nested">
            <div class="row-flex">
              <div style="display:flex;align-items:center;gap:10px;">${logoImg(b.logo, 30)}<div>
                <div style="font-weight:600;font-size:13.5px;">${escHtml(b.name)}</div>
                <div style="font-size:11.5px;opacity:.65;">
                  ${positions.length} asset${positions.length !== 1 ? 's' : ''}${hasCash ? ` · ${fmtMoney(brokerCash(b), brokerCashCurrency(b))} cash${linkedAccountForBroker(b) ? ' · linked' : ''}` : ''}
                  ${hasCash && b.cashInterestBearing ? `<span class="badge" style="background:rgba(34,181,115,0.18);color:var(--positive);margin-left:4px;">${b.cashInterestRate}% APY</span>` : ''}
                </div>
              </div></div>
              <div style="display:flex;align-items:center;gap:8px;">
                <div style="font-weight:700;font-size:13.5px;">${fmtMoney(val)}</div>
                <button class="icon-btn-round" style="width:28px;height:28px;background:none;border:none;" title="${expanded ? 'Hide' : 'Show'} holdings" onclick="toggleBrokerExpand('${b.id}')">${expanded ? '⌃' : '⌄'}</button>
                ${showAddBroker ? `<button class="icon-btn-round" style="width:28px;height:28px;background:none;border:none;" aria-label="Edit broker" title="Edit" onclick="openBrokerForm('${b.id}')">${ic('edit')}</button>
                <button class="icon-btn-round" style="width:28px;height:28px;background:none;border:none;" aria-label="Delete broker" title="Delete" onclick="deleteBroker('${b.id}')">${ic('trash')}</button>` : ''}
              </div>
            </div>
            ${expanded ? `
              <div style="margin-top:12px;padding-top:12px;border-top:1px solid var(--dark-border);">
                ${hasCash ? `<div class="card-nested" style="margin-bottom:8px;"><div class="row-flex"><div><div style="font-weight:600;font-size:13px;">Cash</div>${linkedAccountForBroker(b) ? `<div style="font-size:11px;opacity:.65;">Same as your ${escHtml(linkedAccountForBroker(b).name)} bank account</div>` : ''}</div><div style="display:flex;align-items:center;gap:8px;"><div style="font-weight:700;font-size:13px;">${fmtMoney(brokerCash(b), brokerCashCurrency(b))}</div>${showAddBroker ? `<button class="icon-btn-round" style="width:26px;height:26px;background:none;border:none;" title="Edit cash" aria-label="Edit cash" onclick="openBrokerForm('${b.id}')">${ic('edit')}</button>` : ''}</div></div></div>` : ''}
                <div class="stack-gap-8">
                  ${positions.map(p => positionRowHtml(p)).join('') || '<div style="opacity:.5;font-size:13px;">No positions here yet.</div>'}
                </div>
              </div>
            ` : ''}
            <button class="btn small" style="margin-top:10px;" onclick="openTxnForm('${b.id}')">+ Add position</button>
          </div>`;
        }).join('') || '<div style="opacity:.5;font-size:13px;">No brokers yet.</div>'}
      </div>
    </div>`;
}

/* Item 2: strictly scoped to Stocks and ETFs only — no crypto, no other asset classes. */
/* Mirrors the Crypto tab's "Total value — crypto" card, scoped to whatever positions the
   calling tab shows, so all three tabs (Stocks & ETFs / Crypto / Other Assets) present the
   same at-a-glance value + P&L summary before their own quick actions and holdings. */
function positionsSummaryCardHtml(label, positions) {
  const value = positions.reduce((s, p) => s + positionValue(p), 0);
  const cost = positions.reduce((s, p) => s + positionCost(p), 0);
  const pl = value - cost, plPct = cost ? (pl / cost * 100) : 0;
  return `
    <div class="card-dark stack-gap-8 drill" style="margin-bottom:20px;" onclick="goPage('wealth')">
      <div class="eyebrow">Total value — ${escHtml(label)}</div>
      <div class="big-number">${fmtMoney(value)}</div>
      <div class="perf ${pl >= 0 ? 'positive' : 'negative'}" style="font-weight:700;">${pl >= 0 ? '▲' : '▼'} ${fmtMoney(Math.abs(pl))} (${fmtPct(Math.abs(plPct), false)})</div>
      <div style="font-size:12.5px;opacity:.65;">Invested: ${fmtMoney(cost)}</div>
    </div>`;
}
function renderStocksEtfTab() {
  const byPositionValueDesc = (a, b) => positionValue(b) - positionValue(a);
  const byTypeValueDesc = (a, b) => b.positions.reduce((s, p) => s + positionValue(p), 0) - a.positions.reduce((s, p) => s + positionValue(p), 0);
  const byType = data.categories.asset.filter(t => t.name === 'Stocks' || t.name === 'ETFs')
    .map(t => ({ type: t.name, positions: positionsByAssetType(t.name).slice().sort(byPositionValueDesc) }))
    .filter(x => x.positions.length).sort(byTypeValueDesc);
  return positionsSummaryCardHtml('stocks & ETFs', byType.flatMap(x => x.positions)) + positionQuickActionsHtml() + brokersCardHtml({ assetTypes: ['Stocks', 'ETFs'] }) + (byType.length ? byType.map(x => categoryPositionsCard(x)).join('') : `
    <div class="empty-state"><div class="emoji">📈</div><div class="title">No stocks or ETFs yet</div><div class="sub">Click "+ Add position" above to add one.</div></div>`);
}
/* Private Equity, Gold, Real Estate, and any custom asset category — everything that isn't
   Stocks/ETFs (handled above) or Crypto (its own tab). Same "Brokers" card as the Stocks & ETFs
   tab, scoped to just these positions and without cash (cash is a whole-broker balance, already
   shown once on the Stocks & ETFs instance) — only shown at all once a broker actually holds
   one of these positions, so it doesn't clutter the page for people who never assign a broker
   to Private Equity/Gold/Real Estate. */
function renderOtherAssetsTab() {
  const byPositionValueDesc = (a, b) => positionValue(b) - positionValue(a);
  const byTypeValueDesc = (a, b) => b.positions.reduce((s, p) => s + positionValue(p), 0) - a.positions.reduce((s, p) => s + positionValue(p), 0);
  const otherTypeNames = data.categories.asset.filter(t => t.name !== 'Stocks' && t.name !== 'ETFs' && t.name !== 'Crypto').map(t => t.name);
  const byType = otherTypeNames
    .map(name => ({ type: name, positions: positionsByAssetType(name).slice().sort(byPositionValueDesc) }))
    .filter(x => x.positions.length).sort(byTypeValueDesc);
  return positionsSummaryCardHtml('other assets', byType.flatMap(x => x.positions)) + positionQuickActionsHtml() + brokersCardHtml({ assetTypes: otherTypeNames, showCash: false, showAddBroker: false }) + (byType.length ? byType.map(x => categoryPositionsCard(x)).join('') : `
    <div class="empty-state"><div class="emoji">📦</div><div class="title">No other assets yet</div><div class="sub">Private Equity, Gold, Real Estate, and anything else you add will show up here.</div></div>`);
}

function categoryPositionsCard(x) {
  const total = x.positions.reduce((s, p) => s + positionValue(p), 0);
  const cost = x.positions.reduce((s, p) => s + positionCost(p), 0);
  const pl = total - cost, plPct = cost ? (pl / cost * 100) : 0;
  return `
  <div class="card-dark" style="margin-bottom:16px;">
    <div class="row-flex" style="margin-bottom:12px;">
      <div style="display:flex;align-items:center;gap:10px;">
        <span style="width:32px;height:32px;border-radius:9px;background:${assetTypeColor(x.type)}22;display:flex;align-items:center;justify-content:center;">${assetTypeEmoji(x.type)}</span>
        <div><div style="font-weight:700;font-size:14px;">${escHtml(x.type)}</div><div style="font-size:11.5px;opacity:.65;">${x.positions.length} position${x.positions.length !== 1 ? 's' : ''}</div></div>
      </div>
      <div style="text-align:right;">
        <div style="font-weight:700;">${fmtMoney(total)}</div>
        <div class="perf ${pl >= 0 ? 'positive' : 'negative'}" style="font-size:12px;">${fmtPct(plPct)}</div>
      </div>
    </div>
    <div class="stack-gap-8">
      ${x.positions.map(p => positionRowHtml(p)).join('')}
    </div>
  </div>`;
}
/* Shared row for every holding type — Stocks/ETFs/other assets AND crypto (via cryptoRef) —
   so a coin looks and behaves exactly like a stock in every list it appears in, rather than
   crypto having its own bespoke layout. */
function positionRowHtml(p) {
  const val = positionValue(p), pcost = positionCost(p), ppl = val - pcost, pplPct = pcost ? (ppl / pcost * 100) : 0;
  const broker = brokerById(p.brokerId);
  const refreshKey = p.cryptoRef || p.assetRef;
  const refreshOpen = ui.positionRefreshOpen === refreshKey;
  const curPrice = positionPrice(p);
  // Item 7: color-code the current price against the average buy price specifically
  // (not just overall P&L), so a glance at "avg vs now" tells you gain/loss at a glance.
  const priceUp = curPrice != null && curPrice >= p.avgPrice;
  const editAction = p.cryptoRef ? `openCryptoAssetEditor('${p.cryptoRef}')` : `openPositionForm('${p.assetRef}')`;
  const deleteAction = p.cryptoRef ? `deleteCryptoAsset('${p.cryptoRef}')` : `deletePositionRow('${p.entryRef || ''}','${p.assetRef}')`;
  const deleteTitle = p.cryptoRef ? 'Delete crypto asset' : (p.entryRef ? 'Remove this broker holding' : 'Delete asset');
  const setRefreshAction = p.cryptoRef ? `saveCryptoPositionRefresh('${p.cryptoRef}')` : `savePositionRefresh('${p.assetRef}')`;
  return `<div class="card-nested" data-position="${p.id}">
    <div class="row-flex">
      <div style="display:flex;align-items:center;gap:10px;">
        ${assetLogoHtml(p.logo, p.assetType, 28)}
        <div>
          <div style="font-weight:600;font-size:13.5px;">${escHtml(p.ticker)} <span style="opacity:.65;font-weight:400;">${escHtml(p.name)}</span></div>
          <div style="font-size:11.5px;opacity:.65;">${fmtQty(p.quantity)} · avg <span style="opacity:.85;">${fmtMoney(p.avgPrice, p.currency)}</span> · now <span class="${priceUp ? 'positive' : 'negative'}" style="font-weight:700;">${curPrice != null ? fmtMoney(curPrice, p.currency) : '—'}</span> ${broker ? `· <span class="badge" style="background:var(--dark-card-2);">${escHtml(broker.name)}</span>` : ''}</div>
        </div>
      </div>
      <div style="text-align:right;">
        <div style="font-weight:700;font-size:13.5px;">${fmtMoney(val)}</div>
        <div class="perf ${ppl >= 0 ? 'positive' : 'negative'}" style="font-size:11.5px;">${ppl >= 0 ? '▲' : '▼'} ${fmtMoney(Math.abs(ppl))} (${fmtPct(Math.abs(pplPct), false)})</div>
      </div>
    </div>
    <div class="row-flex" style="margin-top:8px;">
      <div></div>
      <div style="display:flex;gap:2px;">
        <button class="icon-btn-round" style="width:26px;height:26px;background:none;border:none;" title="${p.cryptoRef ? 'Edit crypto asset' : 'Edit asset'}" onclick="${editAction}">${ic('edit')}</button>
        <button class="icon-btn-round" style="width:26px;height:26px;background:none;border:none;" title="Fetch the live price again" onclick="${p.cryptoRef ? `refreshCryptoPriceNow('${p.cryptoRef}','${refreshKey}')` : `refreshAssetPriceNow('${p.assetRef}','${refreshKey}')`}">${ui.refreshingKey === refreshKey ? '…' : '↻'}</button>
        <button class="icon-btn-round" style="width:26px;height:26px;background:none;border:none;" title="${deleteTitle}" onclick="${deleteAction}">${ic('trash')}</button>
      </div>
    </div>
    ${refreshOpen ? `
      <div style="display:flex;gap:8px;margin-top:8px;">
        <input type="number" step="any" id="pos-refresh-${refreshKey}" placeholder="Type the current price" value="${p.currentPrice != null ? p.currentPrice : ''}">
        <button class="btn small primary" onclick="${setRefreshAction}">Set</button>
      </div>` : ''}
  </div>`;
}
function assetTypeEmoji(type) {
  const m = { Stocks: 'S', ETFs: 'ETF', Crypto: '₿', 'Private Equity': 'PE', Gold: 'Au', 'Real Estate': 'RE', Other: '•' };
  return m[type] || String(type || '•').slice(0, 2).toUpperCase();
}

/* ---- Position actions: edit / refresh price / delete ---- */
function togglePositionRefresh(assetId) { ui.positionRefreshOpen = ui.positionRefreshOpen === assetId ? null : assetId; render(); }
function savePositionRefresh(assetId) {
  const el = document.getElementById('pos-refresh-' + assetId);
  const v = parseFloat(el.value);
  if (isNaN(v)) return;
  const asset = assetById(assetId);
  if (!asset) return;
  asset.currentPrice = v;
  ui.positionRefreshOpen = null;
  save(); render();
}
/* Crypto equivalent of savePositionRefresh() — reuses the existing manual-price mechanism
   (EUR, since derivedCryptoPositions() always represents crypto rows in EUR) so this row-level
   quick action behaves exactly like the stock one it mirrors. */
function saveCryptoPositionRefresh(symbol) {
  const el = document.getElementById('pos-refresh-' + symbol);
  if (!el) return;
  ui.positionRefreshOpen = null;
  setCryptoPriceManual(symbol, el.value, 'EUR');
}
/* entryId deletes just that one broker's holding of the asset; falling back to assetId
   deletes the whole asset (every broker's holding of that ticker) — used when the row shown
   is an aggregated asset-level row rather than a single broker's entry. */
function deletePositionRow(entryId, assetId) {
  if (entryId) {
    const entry = data.assetEntries.find(e => e.id === entryId);
    if (!entry) return;
    const asset = assetById(entry.assetId);
    if (!confirm(`Remove this ${asset ? asset.ticker : ''} holding (${fmtQty(entry.quantity)} units at this broker)? You can undo for 10 seconds.`)) return;
    data.assetEntries = data.assetEntries.filter(e => e.id !== entryId);
    save(); render();
  } else if (assetId) {
    const asset = assetById(assetId);
    if (!asset) return;
    if (!confirm(`Delete ${asset.ticker} and all its holdings across every broker? You can undo for 10 seconds.`)) return;
    data.assets = data.assets.filter(a => a.id !== assetId);
    data.assetEntries = data.assetEntries.filter(e => e.assetId !== assetId);
    save(); render();
  }
}

function openPositionForm(assetId) { ui.modal = { type: 'position', payload: { id: assetId } }; render(); }
window.__modalRenderers.position = function (payload) {
  const a = assetById(payload.id);
  if (!a) return '';
  const s = assetStats(a.id);
  const rows = entriesFor(a.id).slice().sort((x, y) => (y.quantity * y.price) - (x.quantity * x.price));
  return `
    <div class="modal-head"><div class="modal-title">Edit ${escHtml(a.ticker)}</div><button class="close-x" aria-label="Close" onclick="closeModal()">✕</button></div>
    <div class="form-grid" style="margin-bottom:16px;">
      <label class="field"><span class="label-text">Ticker</span><input id="pf-ticker" value="${escHtml(a.ticker)}"></label>
      <label class="field"><span class="label-text">Full name</span><input id="pf-name" value="${escHtml(a.name)}"></label>
      <label class="field"><span class="label-text">Asset type</span>
        <select id="pf-assettype">${data.categories.asset.map(t => `<option value="${escHtml(t.name)}" ${a.assetType === t.name ? 'selected' : ''}>${escHtml(t.name)}</option>`).join('')}</select>
      </label>
      <label class="field"><span class="label-text">Price currency</span><select id="pf-currency">${CURRENCIES.map(c => `<option ${a.priceCurrency === c ? 'selected' : ''}>${c}</option>`).join('')}</select></label>
      <label class="field span-2"><span class="label-text">ISIN <span style="opacity:.6;">(for the live price)</span></span><input id="pf-isin" value="${escHtml(a.isin || '')}" placeholder="e.g. IE00B4L5Y983" autocapitalize="characters" spellcheck="false"></label>
      <label class="field"><span class="label-text">Investment type</span><input id="pf-group" list="pf-group-list" value="${escHtml(a.group || '')}" placeholder="${escHtml(guessAssetGroup(a) || a.assetType)}"><datalist id="pf-group-list">${Array.from(new Set(ASSET_GROUP_SUGGESTIONS.concat(data.assets.map(x => x.group).filter(Boolean)))).map(g => `<option value="${escHtml(g)}">`).join('')}</datalist></label>
      <label class="field"><span class="label-text">Average return over 5 years (% per year)</span><input id="pf-return5y" inputmode="decimal" value="${escHtml(a.return5y != null ? String(a.return5y) : '')}" placeholder="e.g. 11.2"></label>
      <label class="field span-2"><span class="label-text">Logo <span style="opacity:.6;">(optional: a link, or a file from your folders)</span></span>
        <div style="display:flex;gap:6px;align-items:center;"><input id="pf-logo" style="flex:1;" value="${escHtml(a.logo || '')}" placeholder="Paste a link, or pick a file">${logoPickerButtonHtml('pf-logo')}</div>
        ${logoPickerPopoverHtml('pf-logo')}
      </label>
      ${a.logo ? `<div style="display:flex;align-items:center;gap:8px;">${assetLogoHtml(a.logo, a.assetType, 32)}<span style="font-size:12px;opacity:.6;">Current logo</span></div>` : ''}
    </div>

    <div class="card-nested" style="margin-bottom:16px;">
      <div class="row-flex" style="margin-bottom:0;">
        <div class="eyebrow" style="margin-bottom:0;">Price <span class="badge" style="background:${a.manualPrice != null ? 'rgba(232,150,60,0.18)' : 'rgba(34,181,115,0.18)'};color:${a.manualPrice != null ? 'var(--manual-accent)' : 'var(--positive)'};margin-left:4px;">${a.manualPrice != null ? 'manual override' : a.priceSource === 'you' ? 'typed by you' : 'auto'}</span></div>
        <button type="button" class="icon-btn-round" style="width:28px;height:28px;background:none;border:none;" title="Fetch the live price again" onclick="refreshAssetPriceNow('${a.id}')">${ui.assetPriceFetching ? '…' : '↻'}</button>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:6px;">
        <label class="field" style="max-width:150px;"><span class="label-text">Current price</span><input type="text" inputmode="decimal" autocomplete="off" id="pf-current" value="${escHtml(payload.cur != null ? payload.cur : a.currentPrice != null ? String(a.currentPrice) : '')}" oninput="ui.modal.payload.cur=this.value"></label>
        <label class="field" style="max-width:150px;"><span class="label-text">Manual override</span><input type="text" inputmode="decimal" autocomplete="off" id="pf-manual" placeholder="Leave blank to use current" value="${escHtml(payload.manual != null ? payload.manual : a.manualPrice != null ? String(a.manualPrice) : '')}" oninput="ui.modal.payload.manual=this.value"></label>
        ${a.manualPrice != null ? `<button type="button" class="btn small" style="align-self:flex-end;" onclick="clearAssetPriceManual('${a.id}')">Use live instead</button>` : ''}
      </div>
      <div style="font-size:11px;opacity:.5;margin-top:4px;">${a.priceSource === 'you' && a.priceUpdatedAt ? 'Typed by you ' + new Date(a.priceUpdatedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) + '. ' : a.priceUpdatedAt ? 'Updated ' + new Date(a.priceUpdatedAt).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) + '. ' : (ui.assetPriceFetchError ? '<span style="color:var(--negative);">Couldn\'t fetch a live price for this ticker — enter one manually below.</span> ' : 'Not fetched yet. ')}If a manual override is set, it's shown instead of the current price — use it when a looked-up price is wrong.</div>
    </div>

    <div style="font-weight:700;margin-bottom:8px;">Holdings by broker</div>
    <table class="data-table" style="margin-bottom:10px;">
      <thead><tr><th>Broker</th><th>Ccy</th><th class="num">Quantity</th><th class="num">Price paid</th><th class="num">Invested</th><th></th></tr></thead>
      <tbody id="asset-entries-body">
        ${rows.map(r => assetEntryRowHtml(r)).join('') || `<tr><td colspan="6" style="opacity:.5;padding:14px 10px;">No holdings yet — add a broker below.</td></tr>`}
      </tbody>
    </table>
    <button type="button" class="btn small" onclick="addAssetEntryRow('${a.id}')">+ Add broker</button>

    <div class="grid-2" style="margin-top:16px;">
      <div class="card-nested"><div class="eyebrow">Total quantity</div><div id="pf-summary-qty" style="font-weight:700;">${fmtQty(s.quantity)}</div></div>
      <div class="card-nested"><div class="eyebrow">Value</div><div id="pf-summary-value" style="font-weight:700;">${s.hasPrice ? fmtMoney(s.value, a.priceCurrency) : '—'}</div></div>
      <div class="card-nested"><div class="eyebrow">Avg price</div><div id="pf-summary-avg" style="font-weight:700;">${s.avgPrice != null ? fmtMoney(s.avgPrice, a.priceCurrency) : '—'}</div></div>
      <div class="card-nested perf"><div class="eyebrow">Performance</div><div id="pf-summary-pl" class="${s.pl >= 0 ? 'positive' : 'negative'}" style="font-weight:700;">${s.hasPrice ? `${s.pl >= 0 ? '▲' : '▼'} ${fmtMoney(Math.abs(s.pl), a.priceCurrency)} (${fmtPct(Math.abs(s.plPct), false)})` : '—'}</div></div>
    </div>

    <div class="modal-actions" style="margin-top:16px;">
      <button class="btn ghost" style="margin-right:auto;color:var(--negative);" onclick="closeModal();deletePositionRow('','${a.id}')">Delete everywhere</button>
      <button class="btn primary" onclick="savePositionForm('${a.id}')">Save</button>
      <button class="btn ghost" onclick="closeModal()">Cancel</button>
    </div>`;
};
function assetEntryRowHtml(entry) {
  return `
    <tr data-entry="${entry.id}">
      <td><select style="min-width:120px;" onchange="onEntryInput('${entry.id}','broker',this.value); onEntryBlur();">${data.brokers.map(b => `<option value="${b.id}" ${entry.broker === b.id ? 'selected' : ''}>${escHtml(b.name)}</option>`).join('')}</select></td>
      <td>
        <select style="min-width:72px;" onchange="onEntryInput('${entry.id}','currency',this.value); onEntryBlur();">
          ${CURRENCIES.map(c => `<option value="${c}" ${entry.currency === c ? 'selected' : ''}>${c}</option>`).join('')}
        </select>
      </td>
      <td class="num"><input id="entryrow-qty-${entry.id}" type="number" step="any" value="${entry.quantity}" style="width:90px;" oninput="onEntryInput('${entry.id}','quantity',this.value)" onblur="onEntryBlur()"></td>
      <td class="num"><input id="entryrow-price-${entry.id}" type="number" step="any" value="${entry.price}" style="width:90px;" oninput="onEntryInput('${entry.id}','price',this.value)" onblur="onEntryBlur()"></td>
      <td class="num mono" id="entryrow-invested-${entry.id}">${fmtMoney(entry.quantity * entry.price, entry.currency)}</td>
      <td class="num"><button type="button" class="icon-btn-round" style="width:26px;height:26px;background:none;border:none;" onclick="deleteAssetEntryRow('${entry.id}')" aria-label="Delete">${ic('trash')}</button></td>
    </tr>`;
}
/* Live path: patch only this asset's summary numbers on every keystroke (no full render() →
   no lost focus/cursor while typing), same pattern as the crypto snapshot rows. Persist to
   localStorage on blur; full render() only for structural add/remove. */
function onEntryInput(entryId, field, value) {
  const entry = data.assetEntries.find(e => e.id === entryId);
  if (!entry) return;
  entry[field] = (field === 'quantity' || field === 'price') ? (parseFloat(value) || 0) : value;
  const investedEl = document.getElementById('entryrow-invested-' + entryId);
  if (investedEl) investedEl.textContent = fmtMoney(entry.quantity * entry.price, entry.currency);
  patchAssetSummary(entry.assetId);
}
function onEntryBlur() { save(); }
function patchAssetSummary(assetId) {
  const a = assetById(assetId);
  if (!a) return;
  const s = assetStats(assetId);
  const set = (id, html) => { const el = document.getElementById(id); if (el) el.innerHTML = html; };
  set('pf-summary-qty', fmtQty(s.quantity));
  set('pf-summary-avg', s.avgPrice != null ? fmtMoney(s.avgPrice, a.priceCurrency) : '—');
  set('pf-summary-value', s.hasPrice ? fmtMoney(s.value, a.priceCurrency) : '—');
  set('pf-summary-pl', s.hasPrice ? `${s.pl >= 0 ? '▲' : '▼'} ${fmtMoney(Math.abs(s.pl), a.priceCurrency)} (${fmtPct(Math.abs(s.plPct), false)})` : '—');
  const plEl = document.getElementById('pf-summary-pl');
  if (plEl) plEl.className = s.pl >= 0 ? 'positive' : 'negative';
}
function addAssetEntryRow(assetId) {
  data.assetEntries.push({ id: uid('ae'), assetId, broker: (data.brokers[0] || {}).id || '', quantity: 0, price: 0, currency: 'EUR' });
  save(); render();
}
function deleteAssetEntryRow(entryId) {
  data.assetEntries = data.assetEntries.filter(e => e.id !== entryId);
  save(); render();
}
function savePositionForm(id) {
  const asset = assetById(id);
  if (!asset) return;
  const ticker = document.getElementById('pf-ticker').value.trim().toUpperCase();
  if (!ticker) return;
  // Typed with a comma or a dot ("120,50" = 120.50); a price you change here is yours, dated today.
  const num = v => { const n = parseFloat(String(v == null ? '' : v).trim().replace(/\s/g, '').replace(',', '.')); return isNaN(n) ? null : n; };
  const manualRaw = document.getElementById('pf-manual').value;
  const typedNow = num(document.getElementById('pf-current').value);
  const priceChanged = typedNow != null && typedNow !== asset.currentPrice;
  Object.assign(asset, {
    ticker,
    name: document.getElementById('pf-name').value.trim() || ticker,
    assetType: document.getElementById('pf-assettype').value,
    priceCurrency: document.getElementById('pf-currency').value,
    currentPrice: typedNow,
    manualPrice: manualRaw.trim() === '' ? null : num(manualRaw),
    logo: document.getElementById('pf-logo').value.trim(),
    isin: document.getElementById('pf-isin').value.toUpperCase().replace(/[^A-Z0-9]/g, ''),
    group: document.getElementById('pf-group').value.trim(),
    return5y: document.getElementById('pf-return5y').value.trim().replace(',', '.'),
  });
  if (priceChanged) { asset.priceSource = 'you'; asset.priceUpdatedAt = new Date().toISOString(); }
  save(); closeModal();
}
/* Forces a live refresh of every Stock/ETF/other-asset price (Twelve Data) and every crypto
   price (CoinGecko) in one go, then re-records today's snapshot. This used to just re-save
   whatever was already set (no real fetch) — now it actually pulls current market prices,
   same as the individual crypto refresh already did. */
/* The refresh buttons (↻) always fetch again — even a price fetched a minute ago — and then say
   exactly what happened: what was updated and from where, or what couldn't be, and that those
   keep their last price. Never claims an update that didn't happen. */
function refreshToast(msg, ok) {
  if (typeof safetyToast === 'function') safetyToast(`<span>${msg}</span>`, { ms: ok ? 4500 : 9000 });
  else alert(msg.replace(/<[^>]+>/g, ''));
}
const lastPriceText = iso => (iso ? `the price from ${escHtml(timeAgo(iso))}` : 'its last price');
async function refreshPrices() {
  const [a, c] = await Promise.all([fetchAssetPrices(true), fetchCryptoPrices(true)]);
  render();
  const total = a.total + c.total, updated = a.updated.length + c.updated.length;
  const failed = a.failed.map(x => escHtml(x.ticker || x.name)).concat(c.failed.map(x => escHtml(x.symbol)));
  if (!total) refreshToast('Nothing to refresh yet — add a stock, ETF or crypto first.', true);
  else if (updated === total) refreshToast(`All ${total} prices updated just now.`, true);
  else if (updated) refreshToast(`${updated} of ${total} prices updated. No live price for ${failed.join(', ')} — ${failed.length === 1 ? 'it keeps its' : 'they keep their'} last price.`, false);
  else refreshToast(`No price could be updated${navigator.onLine === false ? ' — you are offline' : ''}. The prices shown are the last known ones.`, false);
}
async function refreshAssetPriceNow(id, rowKey) {
  const a = assetById(id);
  if (!a) return;
  const before = a.priceUpdatedAt;
  ui.refreshingKey = rowKey || id; render();
  const r = await fetchAssetPrices(true, [id]);
  ui.refreshingKey = null;
  // Nothing found: open the box to type the price by hand, right where you clicked.
  if (!r.updated.length && rowKey) ui.positionRefreshOpen = rowKey;
  render();
  if (r.updated.length) refreshToast(`${escHtml(a.name)}: <strong>${fmtMoney(a.currentPrice, a.priceCurrency)}</strong> from ${escHtml(a.priceSource || 'the market')}, just now.`, true);
  else refreshToast(`No live price found for ${escHtml(a.name)}${a.isin ? '' : ' — add its ISIN (edit form) so it can be looked up'}${navigator.onLine === false ? ' — you are offline' : ''}. Still showing ${lastPriceText(before)}.`, false);
}
async function refreshCryptoPriceNow(symbol, rowKey) {
  const c = cryptoAssetBySymbol(symbol);
  if (!c) return;
  const before = c.priceUpdatedAt;
  ui.refreshingKey = rowKey || symbol; render();
  const r = await fetchCryptoPrices(true, [symbol]);
  ui.refreshingKey = null;
  if (!r.updated.length && rowKey) ui.positionRefreshOpen = rowKey;
  render();
  if (r.updated.length) refreshToast(`${escHtml(symbol)}: <strong>${fmtMoney(c.currentPriceEUR, 'EUR')}</strong> from ${escHtml(c.priceSource || 'the market')}, just now.`, true);
  else refreshToast(`No live price found for ${escHtml(symbol)}${navigator.onLine === false ? ' — you are offline' : ''}. Still showing ${lastPriceText(before)}.`, false);
}
async function refreshFxNow() {
  const ok = await fetchEurUsdRate();
  if (ok) refreshToast(`Exchange rates updated just now: 1 € = $${eurUsd().toFixed(4)}${data.settings.fxRates && data.settings.fxRates.GBP ? ` · £${data.settings.fxRates.GBP.toFixed(4)}` : ''}${data.settings.fxRates && data.settings.fxRates.CHF ? ` · CHF ${data.settings.fxRates.CHF.toFixed(4)}` : ''}.`, true);
  else refreshToast(`Couldn't reach the exchange-rate services${navigator.onLine === false ? ' — you are offline' : ''}. Still using the rates from ${escHtml(timeAgo(data.settings.fxRatesUpdatedAt || data.settings.eurUsdRateUpdatedAt || new Date().toISOString()))}.`, false);
}
function deleteBroker(id) {
  data.brokers = data.brokers.filter(b => b.id !== id);
  data.assetEntries = data.assetEntries.filter(e => e.broker !== id);
  data.investPlans = (data.investPlans || []).filter(p => p.accountKey !== 'broker:' + id);
  save(); render();
}

/* ===================== Crypto tab ===================== */
function cryptoPortfolioTotals() {
  const stats = data.cryptoAssets.map(c => cryptoAssetStats(c.symbol));
  const coinsValue = stats.reduce((s, x) => s + x.marketValueEUR, 0);
  const cash = totalCryptoExchangeCash();
  const value = coinsValue + cash;
  const invested = stats.reduce((s, x) => s + x.blendedCostEUR, 0);
  const pl = coinsValue - invested;
  const plPct = invested ? (pl / invested * 100) : 0;
  return { value, invested, pl, plPct, cash };
}

/* Mirrors the Stocks & ETFs tab's structure exactly (quick actions → Brokers-equivalent card
   → one category card of rows) instead of the old one-big-card-per-coin layout, so switching
   tabs feels like the same app rather than a different one bolted on. */
function renderCryptoTab() {
  const brokerSuggestions = Array.from(new Set([
    ...data.brokers.map(b => b.name),
    ...data.cryptoLots.map(l => l.broker),
    ...data.cryptoAssets.flatMap(c => (c.snapshots || []).map(r => r.broker)),
  ].filter(Boolean)));
  const t = cryptoPortfolioTotals();
  const exchangeRows = cryptoBrokerNames()
    .map(n => ({ name: n, logo: cryptoBrokerLogo(n), value: cryptoValueForBrokerName(n), holdings: cryptoHoldingsAtExchange(n) }))
    .filter(x => x.value > 0).sort((a, b) => b.value - a.value);
  const cryptoPositions = derivedCryptoPositions().slice().sort((a, b) => positionValue(b) - positionValue(a));
  const rateEditOpen = ui.eurUsdRateEditOpen;

  const cryptoNews = typeof newsCardHtml === 'function' ? newsCardHtml('crypto', { title: 'Crypto news', max: 10, layout: 'strip', cls: 'crypto-news' }) : '';
  return `
  <div class="crypto-tab">
    <div class="card-dark stack-gap-8 drill" style="margin-bottom:20px;" onclick="goPage('wealth')">
      <div class="eyebrow">Total value — crypto</div>
      <div class="big-number" id="crypto-total-value">${fmtMoney(t.value)}</div>
      <div id="crypto-total-pl" class="perf ${t.pl >= 0 ? 'positive' : 'negative'}" style="font-weight:700;">${t.pl >= 0 ? '▲' : '▼'} ${fmtMoney(Math.abs(t.pl))} (${fmtPct(Math.abs(t.plPct), false)})</div>
      <div style="font-size:12.5px;opacity:.65;display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
        <span>Invested: <span id="crypto-total-invested">${fmtMoney(t.invested)}</span></span>
        ${t.cash > 0 ? `<span>·</span><span>Cash: <span id="crypto-total-cash">${fmtMoney(t.cash)}</span></span>` : ''}
        <span>·</span>
        ${rateEditOpen ? `
          <span style="display:inline-flex;gap:6px;align-items:center;">
            EUR/USD: <input id="eurusd-rate-input" type="number" step="0.0001" value="${eurUsd()}" style="width:70px;padding:2px 6px;font-size:11px;">
            <button class="btn small" style="padding:2px 8px;" onclick="saveEurUsdRateInline()">Save</button>
          </span>
        ` : `
          <span>EUR/USD: ${eurUsd().toFixed(4)}</span>
          <span class="badge" style="background:${data.settings.eurUsdRateAuto ? 'rgba(34,181,115,0.18)' : 'rgba(232,150,60,0.18)'};color:${data.settings.eurUsdRateAuto ? 'var(--positive)' : 'var(--manual-accent)'};">${data.settings.eurUsdRateAuto ? 'live' : 'manual'}</span>
          <button class="icon-btn-round" style="width:22px;height:22px;background:none;border:none;" title="Refresh live EUR/USD rate" onclick="refreshFxNow()">${ui.eurUsdRateFetching ? '…' : '↻'}</button>
          <span style="cursor:pointer;text-decoration:underline;" onclick="ui.eurUsdRateEditOpen=true;render();">edit</span>
        `}
      </div>
      ${ui.eurUsdRateFetchError ? `<div style="font-size:11px;color:var(--negative);">Couldn't reach the rate service — try again, or edit the rate above.</div>` : ''}
    </div>

    ${positionQuickActionsHtml({ addLabel: '+ Add crypto', addAction: 'openCryptoAssetForm()' })}
    ${cryptoNews}
    ${typeof stakingCardHtml === 'function' ? stakingCardHtml() : ''}

    <datalist id="crypto-broker-list">${brokerSuggestions.map(b => `<option value="${escHtml(b)}">`).join('')}</datalist>

    <div class="card-dark" style="margin-bottom:20px;">
      <div class="row-flex" style="margin-bottom:14px;">
        <div style="font-weight:700;">Exchanges</div>
        <button class="btn small" onclick="openCryptoExchangeCashForm('')">+ Add cash</button>
      </div>
      <div class="stack-gap-12">
        ${exchangeRows.map(x => {
          const expanded = ui.openCryptoExchange === x.name;
          const safeName = escHtml(x.name).replace(/'/g, "\\'");
          const cashEntry = cryptoExchangeCashFor(x.name);
          const hasCash = !!cashEntry && cashEntry.amount > 0;
          return `<div class="card-nested">
            <div class="row-flex">
              <div style="display:flex;align-items:center;gap:10px;">${logoImg(x.logo, 30)}<div>
                <div style="font-weight:600;font-size:13.5px;">${escHtml(x.name)}</div>
                <div style="font-size:11.5px;opacity:.65;">
                  ${x.holdings.length} coin${x.holdings.length !== 1 ? 's' : ''}${hasCash ? ` · ${fmtMoney(cashEntry.amount, cashEntry.currency)} cash` : ''}
                  ${hasCash && cashEntry.interestBearing ? `<span class="badge" style="background:rgba(34,181,115,0.18);color:var(--positive);margin-left:4px;">${cashEntry.interestRate}% APY</span>` : ''}
                </div>
              </div></div>
              <div style="display:flex;align-items:center;gap:8px;">
                <div style="font-weight:700;font-size:13.5px;">${fmtMoney(x.value)}</div>
                <button class="icon-btn-round" style="width:28px;height:28px;background:none;border:none;" title="${expanded ? 'Hide' : 'Show'} holdings" onclick="toggleCryptoExchangeExpand('${safeName}')">${expanded ? '⌃' : '⌄'}</button>
                <button class="icon-btn-round" style="width:28px;height:28px;background:none;border:none;" title="Remove all holdings at this exchange" onclick="deleteCryptoExchange('${safeName}')">${ic('trash')}</button>
              </div>
            </div>
            ${expanded ? `
              <div style="margin-top:12px;padding-top:12px;border-top:1px solid var(--dark-border);">
                ${hasCash ? `<div class="card-nested" style="margin-bottom:8px;"><div class="row-flex"><div style="font-weight:600;font-size:13px;">Cash</div><div style="display:flex;align-items:center;gap:8px;"><div style="font-weight:700;font-size:13px;">${fmtMoney(cashEntry.amount, cashEntry.currency)}</div><button class="icon-btn-round" style="width:26px;height:26px;background:none;border:none;" title="Edit cash" onclick="openCryptoExchangeCashForm('${safeName}')">${ic('edit')}</button></div></div></div>` : ''}
                <div class="stack-gap-8">
                  ${x.holdings.map(h => positionRowHtml(h)).join('') || '<div style="opacity:.5;font-size:13px;">No holdings here.</div>'}
                </div>
              </div>
            ` : ''}
            <div style="display:flex;gap:8px;margin-top:10px;">
              <button class="btn small" onclick="openCryptoAssetForm('${safeName}')">+ Add crypto</button>
              <button class="btn small" onclick="openCryptoExchangeCashForm('${safeName}')">${hasCash ? 'Edit cash' : '+ Add cash'}</button>
            </div>
          </div>`;
        }).join('') || '<div style="opacity:.5;font-size:13px;">No exchanges yet — add a coin or some cash below.</div>'}
      </div>
    </div>

    ${cryptoPositions.length ? categoryPositionsCard({ type: 'Crypto', positions: cryptoPositions }) : `
      <div class="empty-state"><div class="emoji">🪙</div><div class="title">No cryptocurrencies yet</div><div class="sub">Click "+ Add crypto" above to start tracking a coin.</div></div>`}
  </div>`;
}

/* Edit modal for a single crypto asset — same role as the Stocks & ETFs "Edit asset" modal
   (openPositionForm/window.__modalRenderers.position): symbol/name/logo, price (live + manual
   override), and the entries/lots table, all in one place instead of a page-filling card. */
function openCryptoAssetEditor(symbol) { ui.modal = { type: 'cryptoAssetEdit', payload: { symbol } }; render(); }
window.__modalRenderers.cryptoAssetEdit = function (payload) {
  const asset = cryptoAssetBySymbol(payload.symbol);
  if (!asset) return '';
  const s = cryptoAssetStats(asset.symbol);
  const sym = asset.symbol;
  return `
    <div class="modal-head"><div class="modal-title">Edit ${escHtml(sym)}</div><button class="close-x" aria-label="Close" onclick="closeModal()">✕</button></div>
    <div class="form-grid" style="margin-bottom:16px;">
      <label class="field"><span class="label-text">Symbol</span><input id="ca-edit-symbol" value="${escHtml(sym)}"></label>
      <label class="field"><span class="label-text">Full name</span><input id="ca-edit-name" value="${escHtml(asset.name)}"></label>
      <label class="field span-2"><span class="label-text">Logo <span style="opacity:.6;">(optional: a link, or a file from your folders)</span></span>
        <div style="display:flex;gap:6px;align-items:center;"><input id="ca-edit-logo" style="flex:1;" value="${escHtml(asset.logo || '')}" placeholder="Paste a link, or pick a file">${logoPickerButtonHtml('ca-edit-logo')}</div>
        ${logoPickerPopoverHtml('ca-edit-logo')}
      </label>
      ${asset.logo ? `<div style="display:flex;align-items:center;gap:8px;">${assetLogoHtml(asset.logo, 'Crypto', 32)}<span style="font-size:12px;opacity:.6;">Current logo</span></div>` : ''}
    </div>

    ${cryptoPriceRowHtml(sym)}

    <div class="grid-3" style="margin-bottom:10px;">
      <div class="card-nested"><div class="eyebrow">Market value</div><div id="cs-value-${sym}" style="font-weight:700;">${s.hasPrice ? fmtMoney(s.marketValueEUR) : '—'}</div></div>
      <div class="card-nested"><div class="eyebrow">Total quantity</div><div id="cs-qty-${sym}" style="font-weight:700;">${fmtQty(s.quantity)}</div></div>
      <div class="card-nested perf"><div class="eyebrow">Performance</div><div id="cs-pl-${sym}" class="${s.plEUR >= 0 ? 'positive' : 'negative'}" style="font-weight:700;">${s.hasPrice ? `${s.plEUR >= 0 ? '▲' : '▼'} ${fmtMoney(Math.abs(s.plEUR))} (${fmtPct(Math.abs(s.plPct), false)})` : '—'}</div></div>
    </div>
    <div class="grid-2" style="margin-bottom:16px;">
      <div class="card-nested">
        <div class="eyebrow">Invested EUR / avg price</div>
        <div><span id="cs-investedeur-${sym}" style="font-weight:700;">${fmtMoney(s.blendedCostEUR)}</span> <span style="opacity:.5;">·</span> <span id="cs-avgeur-${sym}" style="opacity:.75;">${s.blendedAvgPriceEUR != null ? fmtMoney(s.blendedAvgPriceEUR) : '—'}</span></div>
      </div>
      <div class="card-nested">
        <div class="eyebrow">Invested USD / avg price</div>
        <div><span id="cs-investedusd-${sym}" style="font-weight:700;">${fmtMoney(s.blendedCostUSD, 'USD')}</span> <span style="opacity:.5;">·</span> <span id="cs-avgusd-${sym}" style="opacity:.75;">${s.blendedAvgPriceUSD != null ? fmtMoney(s.blendedAvgPriceUSD, 'USD') : '—'}</span></div>
      </div>
    </div>

    <div class="row-flex" style="margin-bottom:8px;">
      <div style="font-weight:700;">Holdings by exchange</div>
      <button class="close-x" style="font-size:11px;padding:0;opacity:.6;" onclick="switchCryptoMode('${sym}','${asset.mode === 'snapshot' ? 'lots' : 'snapshot'}')">${asset.mode === 'snapshot' ? 'Switch to detailed purchases' : 'Switch to simple snapshot'}</button>
    </div>
    ${asset.mode === 'snapshot' ? cryptoSnapshotFormHtml(asset) : `
      <table class="data-table" style="margin-bottom:10px;">
        <thead><tr><th>Date</th><th>Exchange</th><th>Ccy</th><th class="num">Amount paid</th><th class="num">Quantity</th><th class="num">Price/unit</th><th></th></tr></thead>
        <tbody>
          ${s.lots.slice().sort((a, b) => b.amountPaid - a.amountPaid).map(lotRowHtml).join('') || `<tr><td colspan="7" style="opacity:.5;padding:14px 10px;">No purchases yet.</td></tr>`}
        </tbody>
      </table>
      <button class="btn small" onclick="addCryptoLot('${sym}')">+ Add purchase</button>
    `}

    <div class="modal-actions" style="margin-top:16px;">
      <button class="btn ghost" style="margin-right:auto;color:var(--negative);" onclick="closeModal();deleteCryptoAsset('${sym}')">Delete everywhere</button>
      <button class="btn primary" onclick="saveCryptoAssetEditForm('${sym}')">Save</button>
      <button class="btn ghost" onclick="closeModal()">Cancel</button>
    </div>`;
};
function saveCryptoAssetEditForm(symbol) {
  const asset = cryptoAssetBySymbol(symbol);
  if (!asset) return;
  const newSymbol = document.getElementById('ca-edit-symbol').value.trim().toUpperCase() || symbol;
  if (newSymbol !== symbol && data.cryptoAssets.some(c => c !== asset && c.symbol === newSymbol)) {
    alert(`${newSymbol} already exists as a separate crypto asset — pick a different symbol.`);
    return;
  }
  asset.name = document.getElementById('ca-edit-name').value.trim() || newSymbol;
  asset.logo = document.getElementById('ca-edit-logo').value.trim();
  if (newSymbol !== symbol) {
    asset.symbol = newSymbol;
    data.cryptoLots.forEach(l => { if (l.symbol === symbol) l.symbol = newSymbol; });
    if (ui.cryptoDisplayCcy && symbol in ui.cryptoDisplayCcy) { ui.cryptoDisplayCcy[newSymbol] = ui.cryptoDisplayCcy[symbol]; delete ui.cryptoDisplayCcy[symbol]; }
  }
  save(); closeModal();
}

/* Cash sitting at a crypto exchange (e.g. idle EUR/USDT) — the crypto equivalent of a broker's
   cashBalance/cashInterestBearing/cashInterestRate, kept in data.cryptoExchangeCash since
   exchanges are free-text names, not data.brokers records. The exchange name itself is editable
   here too (with the same datalist suggestions as adding a coin) so this same form doubles as
   "add cash to an existing exchange" and "add a brand-new cash-only exchange". */
function openCryptoExchangeCashForm(exchangeName) {
  ui.modal = { type: 'cryptoExchangeCash', payload: { exchange: exchangeName || '' } };
  render();
}
window.__modalRenderers.cryptoExchangeCash = function (payload) {
  const existing = payload.exchange ? cryptoExchangeCashFor(payload.exchange) : null;
  return `
    <div class="modal-head"><div class="modal-title">${existing ? 'Edit' : 'Add'} exchange cash</div><button class="close-x" aria-label="Close" onclick="closeModal()">✕</button></div>
    <div class="form-grid" style="margin-bottom:16px;">
      <label class="field span-2"><span class="label-text">Exchange</span><input id="cec-exchange" list="crypto-broker-list" value="${escHtml(payload.exchange || '')}" placeholder="e.g. Binance"></label>
      <label class="field"><span class="label-text">Amount</span><input id="cec-amount" type="number" step="0.01" value="${existing ? existing.amount : ''}" ${existing && balancesFromTx() ? 'disabled' : ''}>${existing && balancesFromTx() ? `<button type="button" class="link-btn" style="font-size:12px;padding:4px 0;text-align:left;" onclick="openBalanceFix('cx:${escHtml(existing.exchange).replace(/'/g, "\\'")}')">Moved by Budget only · Fix in Budget</button>` : ''}</label>
      <label class="field"><span class="label-text">Currency</span><select id="cec-currency">
        <option value="EUR" ${!existing || existing.currency === 'EUR' ? 'selected' : ''}>EUR</option>
        <option value="USD" ${existing && existing.currency === 'USD' ? 'selected' : ''}>USD</option>
      </select></label>
    </div>
    <div class="row-flex" style="padding-top:4px;margin-bottom:12px;">
      <span class="label-text" style="font-size:13px;">Interest-bearing</span>
      <div class="toggle ${existing && existing.interestBearing ? 'on' : ''}" id="cec-interest-on" onclick="this.classList.toggle('on'); document.getElementById('cec-rate').disabled = !this.classList.contains('on');"></div>
    </div>
    <label class="field"><span class="label-text">Interest rate (% APY)</span><input id="cec-rate" type="number" step="0.01" placeholder="e.g. 4" value="${existing && existing.interestRate != null ? existing.interestRate : ''}" ${existing && existing.interestBearing ? '' : 'disabled'}></label>
    <div class="modal-actions" style="margin-top:16px;">
      ${existing ? `<button class="btn danger ghost" onclick="deleteCryptoExchangeCash('${escHtml(payload.exchange).replace(/'/g, "\\'")}')">Remove</button>` : ''}
      <button class="btn primary" onclick="saveCryptoExchangeCashForm('${existing ? escHtml(payload.exchange).replace(/'/g, "\\'") : ''}')">Save</button>
    </div>`;
};
function saveCryptoExchangeCashForm(previousName) {
  const exchange = document.getElementById('cec-exchange').value.trim();
  const amount = parseFloat(document.getElementById('cec-amount').value);
  if (!exchange || isNaN(amount)) return;
  const currency = document.getElementById('cec-currency').value;
  const interestBearing = document.getElementById('cec-interest-on').classList.contains('on');
  const rateRaw = document.getElementById('cec-rate').value;
  const interestRate = rateRaw === '' ? null : parseFloat(rateRaw);
  let entry = previousName ? cryptoExchangeCashFor(previousName) : null;
  if (entry) {
    Object.assign(entry, { exchange, currency, interestBearing, interestRate }, balancesFromTx() ? {} : { amount });
  } else {
    data.cryptoExchangeCash.push({ id: uid('cec'), exchange, amount, currency, interestBearing, interestRate });
  }
  save(); closeModal();
}
function deleteCryptoExchangeCash(exchangeName) {
  const key = exchangeName.trim().toLowerCase();
  data.cryptoExchangeCash = data.cryptoExchangeCash.filter(c => (c.exchange || '').trim().toLowerCase() !== key);
  save(); closeModal();
}

function cryptoSnapshotFormHtml(asset) {
  const sym = asset.symbol;
  const rows = (asset.snapshots || []).slice().sort((a, b) => (b.quantity * b.price) - (a.quantity * a.price));
  return `
    <table class="data-table" style="margin-bottom:10px;">
      <thead><tr><th>Broker</th><th>Ccy</th><th class="num">Quantity</th><th class="num">Avg price</th><th class="num">Invested</th><th></th></tr></thead>
      <tbody>
        ${rows.map(r => snapshotRowHtml(sym, r)).join('') || `<tr><td colspan="6" style="opacity:.5;padding:14px 10px;">No holdings yet — add a broker below.</td></tr>`}
      </tbody>
    </table>
    <button class="btn small" onclick="addSnapshotRow('${sym}')">+ Add broker</button>`;
}
function snapshotRowHtml(symbol, row) {
  return `
    <tr data-snap="${row.id}">
      <td><div style="display:flex;align-items:center;gap:6px;">
        <span id="snaprow-logo-${row.id}">${logoImg(cryptoBrokerLogo(row.broker), 20)}</span>
        <input type="text" list="crypto-broker-list" value="${escHtml(row.broker)}" placeholder="Exchange" style="min-width:100px;" oninput="onSnapRowInput('${symbol}','${row.id}','broker',this.value); updateCryptoBrokerLogoPreview('snaprow-logo-${row.id}',this.value)" onblur="onSnapRowBlur()">
      </div></td>
      <td>
        <select style="min-width:72px;" onchange="onSnapRowInput('${symbol}','${row.id}','currency',this.value); onSnapRowBlur();">
          <option value="EUR" ${row.currency === 'EUR' ? 'selected' : ''}>EUR</option>
          <option value="USD" ${row.currency === 'USD' ? 'selected' : ''}>USD</option>
        </select>
      </td>
      <td class="num"><input id="snaprow-qty-${row.id}" type="number" step="any" value="${row.quantity}" style="width:100px;" oninput="onSnapRowInput('${symbol}','${row.id}','quantity',this.value)" onblur="onSnapRowBlur()"></td>
      <td class="num"><input id="snaprow-price-${row.id}" type="number" step="any" value="${row.price}" style="width:100px;" oninput="onSnapRowInput('${symbol}','${row.id}','price',this.value)" onblur="onSnapRowBlur()"></td>
      <td class="num mono" id="snaprow-invested-${row.id}">${fmtMoney(row.quantity * row.price, row.currency)}</td>
      <td class="num"><button class="icon-btn-round" style="width:26px;height:26px;background:none;border:none;" onclick="deleteSnapshotRow('${symbol}','${row.id}')" aria-label="Delete">${ic('trash')}</button></td>
    </tr>`;
}
function onSnapRowInput(symbol, rowId, field, value) {
  const asset = cryptoAssetBySymbol(symbol);
  const row = asset && (asset.snapshots || []).find(r => r.id === rowId);
  if (!row) return;
  row[field] = (field === 'quantity' || field === 'price') ? (parseFloat(value) || 0) : value;
  const investedEl = document.getElementById('snaprow-invested-' + rowId);
  if (investedEl) investedEl.textContent = fmtMoney(row.quantity * row.price, row.currency);
  patchCryptoSummary(symbol);
}
function onSnapRowBlur() { save(); }
function addSnapshotRow(symbol) {
  const asset = cryptoAssetBySymbol(symbol);
  if (!asset) return;
  if (!asset.snapshots) asset.snapshots = [];
  asset.snapshots.push({ id: uid('snap'), broker: '', quantity: 0, price: 0, currency: 'EUR' });
  save(); render();
}
function deleteSnapshotRow(symbol, rowId) {
  const asset = cryptoAssetBySymbol(symbol);
  if (!asset) return;
  asset.snapshots = (asset.snapshots || []).filter(r => r.id !== rowId);
  save(); render();
}

function switchCryptoMode(symbol, mode) {
  const asset = cryptoAssetBySymbol(symbol);
  if (!asset || asset.mode === mode) return;
  if (mode === 'snapshot') {
    asset.snapshots = aggregateLotsToSnapshots(lotsFor(symbol));
    data.cryptoLots = data.cryptoLots.filter(l => l.symbol !== symbol);
  } else {
    data.cryptoLots.push(...snapshotsToLots(symbol, asset.snapshots));
    asset.snapshots = [];
  }
  asset.mode = mode;
  save(); render();
}

/* ---- Live price row (shared by snapshot & lots mode cards) ---- */
function cryptoPriceRowHtml(symbol) {
  const asset = cryptoAssetBySymbol(symbol);
  ui.cryptoDisplayCcy = ui.cryptoDisplayCcy || {};
  const ccy = ui.cryptoDisplayCcy[symbol] || 'USD';
  const price = cryptoMarketPrice(symbol, ccy);
  const isManual = cryptoPriceIsManual(symbol);
  const manualOpen = ui.cryptoManualEntryOpen === symbol || price == null;
  return `
    <div class="card-nested" style="margin-bottom:14px;">
      <div class="row-flex" style="margin-bottom:8px;">
        <div class="eyebrow" style="margin-bottom:0;">
          Live price
          <span class="badge" style="background:${isManual ? 'rgba(232,150,60,0.18)' : 'rgba(34,181,115,0.18)'};color:${isManual ? 'var(--manual-accent)' : 'var(--positive)'};margin-left:4px;">${isManual ? 'manual' : 'live'}</span>
        </div>
        <div style="display:flex;gap:4px;">
          <button class="btn small ${ccy === 'USD' ? 'primary' : ''}" style="padding:4px 10px;" onclick="setCryptoDisplayCcy('${symbol}','USD')">USD</button>
          <button class="btn small ${ccy === 'EUR' ? 'primary' : ''}" style="padding:4px 10px;" onclick="setCryptoDisplayCcy('${symbol}','EUR')">EUR</button>
        </div>
      </div>
      ${price != null ? `
        <div class="row-flex">
          <div id="cs-price-${symbol}" style="font-size:22px;font-weight:800;">${fmtMoney(price, ccy)}</div>
          <div style="display:flex;gap:2px;align-items:center;">
            ${asset.priceUpdatedAt ? `<span style="font-size:11px;opacity:.5;margin-right:4px;">${new Date(asset.priceUpdatedAt).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span>` : ''}
            <button class="icon-btn-round" style="width:30px;height:30px;background:none;border:none;" title="Fetch the live price again" onclick="refreshCryptoPriceNow('${symbol}')">${ui.cryptoPriceFetching ? '…' : '↻'}</button>
            <button class="icon-btn-round" style="width:30px;height:30px;background:none;border:none;" title="Enter price manually" onclick="toggleCryptoManualEntry('${symbol}')">${ic('edit')}</button>
          </div>
        </div>
      ` : `<div style="opacity:.65;font-size:13px;">No live price yet — enter it manually below.</div>`}
      ${(ui.cryptoPriceMissing || []).includes(symbol) ? `<div style="font-size:11px;color:var(--negative);margin-top:6px;">No live price found for ${escHtml(symbol)} (CoinGecko, Coinbase and exchange-api tried) — check the symbol, or enter the price manually below.</div>` : ''}
      ${asset.priceSource && price != null ? `<div style="font-size:11px;opacity:.5;margin-top:4px;">${asset.priceSource === 'you' ? 'Price typed by you' : `Price from ${escHtml(asset.priceSource)}`}</div>` : ''}
      ${manualOpen ? `
        <div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap;">
          <input type="number" step="any" id="manual-price-${symbol}" placeholder="Price" style="max-width:140px;" value="${isManual ? asset.manualPrice : ''}">
          <select id="manual-price-ccy-${symbol}" style="max-width:90px;">
            <option value="USD" ${(isManual ? asset.manualPriceCurrency : 'USD') === 'USD' ? 'selected' : ''}>USD</option>
            <option value="EUR" ${(isManual ? asset.manualPriceCurrency : 'USD') === 'EUR' ? 'selected' : ''}>EUR</option>
          </select>
          <button class="btn small primary" onclick="saveCryptoManualPrice('${symbol}')">Save</button>
          ${isManual ? `<button class="btn small" onclick="clearCryptoPriceManual('${symbol}')">Use live instead</button>` : ''}
        </div>
      ` : ''}
      <div style="margin-top:8px;font-size:11px;opacity:.5;">
        ${ui.cryptoIdEditOpen === symbol ? `
          <span style="display:inline-flex;gap:6px;align-items:center;">
            CoinGecko ID: <input id="coingecko-id-${symbol}" value="${escHtml(asset.coingeckoId || '')}" placeholder="e.g. bitcoin" style="width:120px;padding:4px 8px;font-size:11px;">
            <button class="btn small" style="padding:3px 8px;" onclick="saveCoingeckoId('${symbol}')">Save</button>
          </span>
        ` : `CoinGecko ID: ${asset.coingeckoId ? escHtml(asset.coingeckoId) : 'not set'} <span style="cursor:pointer;text-decoration:underline;" onclick="ui.cryptoIdEditOpen='${symbol}';render();">edit</span>`}
      </div>
      <div style="margin-top:4px;font-size:11px;opacity:.5;">
        ${ui.cryptoLogoEditOpen === symbol ? `
          <span style="display:inline-flex;gap:6px;align-items:center;">
            Logo: <input id="crypto-logo-${symbol}" value="${escHtml(asset.logo || '')}" placeholder="https://…" style="width:180px;padding:4px 8px;font-size:11px;">
            ${logoPickerButtonHtml('crypto-logo-' + symbol)}
            <button class="btn small" style="padding:3px 8px;" onclick="saveCryptoLogo('${symbol}')">Save</button>
          </span>
          ${logoPickerPopoverHtml('crypto-logo-' + symbol)}
        ` : `Logo: ${asset.logo ? 'set' : 'not set'} <span style="cursor:pointer;text-decoration:underline;" onclick="ui.cryptoLogoEditOpen='${symbol}';render();">edit</span>`}
      </div>
    </div>`;
}
function saveCoingeckoId(symbol) {
  const asset = cryptoAssetBySymbol(symbol);
  const val = document.getElementById('coingecko-id-' + symbol).value.trim();
  if (asset) asset.coingeckoId = val || null;
  ui.cryptoIdEditOpen = null;
  save(); render();
  if (val) fetchCryptoPrices(true);
}
function saveCryptoLogo(symbol) {
  const asset = cryptoAssetBySymbol(symbol);
  const val = document.getElementById('crypto-logo-' + symbol).value.trim();
  if (asset) asset.logo = val;
  ui.cryptoLogoEditOpen = null;
  save(); render();
}
function setCryptoDisplayCcy(symbol, ccy) { ui.cryptoDisplayCcy = ui.cryptoDisplayCcy || {}; ui.cryptoDisplayCcy[symbol] = ccy; render(); }
function toggleCryptoManualEntry(symbol) { ui.cryptoManualEntryOpen = ui.cryptoManualEntryOpen === symbol ? null : symbol; render(); }
function saveCryptoManualPrice(symbol) {
  const val = document.getElementById('manual-price-' + symbol).value;
  const ccy = document.getElementById('manual-price-ccy-' + symbol).value;
  ui.cryptoManualEntryOpen = null;
  setCryptoPriceManual(symbol, val, ccy);
}

function lotRowHtml(lot) {
  const price = lot.quantity ? lot.amountPaid / lot.quantity : 0;
  return `
    <tr data-lot="${lot.id}">
      <td><input type="date" value="${lot.date}" style="min-width:130px;" oninput="onLotInput('${lot.id}','date',this.value)" onblur="onLotBlur()"></td>
      <td><div style="display:flex;align-items:center;gap:6px;">
        <span id="lotrow-logo-${lot.id}">${logoImg(cryptoBrokerLogo(lot.broker), 20)}</span>
        <input type="text" list="crypto-broker-list" value="${escHtml(lot.broker)}" placeholder="Exchange" style="min-width:100px;" oninput="onLotInput('${lot.id}','broker',this.value); updateCryptoBrokerLogoPreview('lotrow-logo-${lot.id}',this.value)" onblur="onLotBlur()">
      </div></td>
      <td>
        <select style="min-width:72px;" onchange="onLotInput('${lot.id}','currency',this.value); onLotBlur();">
          <option value="EUR" ${lot.currency === 'EUR' ? 'selected' : ''}>EUR</option>
          <option value="USD" ${lot.currency === 'USD' ? 'selected' : ''}>USD</option>
        </select>
      </td>
      <td class="num"><input id="lot-amount-${lot.id}" type="number" step="any" value="${lot.amountPaid}" style="width:100px;" oninput="onLotInput('${lot.id}','amountPaid',this.value)" onblur="onLotBlur()"></td>
      <td class="num"><input id="lot-qty-${lot.id}" type="number" step="any" value="${lot.quantity}" style="width:100px;" oninput="onLotInput('${lot.id}','quantity',this.value)" onblur="onLotBlur()"></td>
      <td class="num"><input id="lot-price-${lot.id}" type="number" step="any" value="${price ? +price.toFixed(8) : ''}" style="width:100px;" oninput="onLotInput('${lot.id}','price',this.value)" onblur="onLotBlur()"></td>
      <td class="num"><button class="icon-btn-round" style="width:26px;height:26px;background:none;border:none;" onclick="deleteCryptoLot('${lot.id}')" aria-label="Delete">${ic('trash')}</button></td>
    </tr>`;
}

/* Live path: mutate state + patch only this crypto's summary numbers on every
   keystroke (no full render → no lost focus/cursor while typing). Persist to
   localStorage on blur. Full render() only happens for structural changes
   (add/remove lot or coin) where there's no in-progress typing to protect. */
function onLotInput(lotId, field, valueRaw) {
  const lot = data.cryptoLots.find(l => l.id === lotId);
  if (!lot) return;
  if (field === 'amountPaid' || field === 'quantity') {
    const v = parseFloat(valueRaw);
    lot[field] = isNaN(v) ? 0 : v;
    const priceEl = document.getElementById('lot-price-' + lotId);
    if (priceEl && document.activeElement !== priceEl) {
      priceEl.value = lot.quantity ? +(lot.amountPaid / lot.quantity).toFixed(8) : '';
    }
  } else if (field === 'price') {
    const v = parseFloat(valueRaw);
    if (!isNaN(v) && lot.quantity) {
      lot.amountPaid = +(v * lot.quantity).toFixed(2);
      const amtEl = document.getElementById('lot-amount-' + lotId);
      if (amtEl && document.activeElement !== amtEl) amtEl.value = lot.amountPaid;
    }
  } else {
    lot[field] = valueRaw;
  }
  patchCryptoSummary(lot.symbol);
}
function onLotBlur() { save(); }

function patchCryptoSummary(symbol) {
  const s = cryptoAssetStats(symbol);
  const set = (id, html) => { const el = document.getElementById(id); if (el) el.innerHTML = html; };
  set('cs-qty-' + symbol, fmtQty(s.quantity));
  set('cs-value-' + symbol, fmtMoney(s.marketValueEUR));
  set('cs-pl-' + symbol, `${s.plEUR >= 0 ? '▲' : '▼'} ${fmtMoney(Math.abs(s.plEUR))} (${fmtPct(Math.abs(s.plPct), false)})`);
  const plEl = document.getElementById('cs-pl-' + symbol);
  if (plEl) plEl.className = s.plEUR >= 0 ? 'positive' : 'negative';
  set('cs-investedeur-' + symbol, fmtMoney(s.blendedCostEUR));
  set('cs-avgeur-' + symbol, s.blendedAvgPriceEUR != null ? fmtMoney(s.blendedAvgPriceEUR) : '—');
  set('cs-investedusd-' + symbol, fmtMoney(s.blendedCostUSD, 'USD'));
  set('cs-avgusd-' + symbol, s.blendedAvgPriceUSD != null ? fmtMoney(s.blendedAvgPriceUSD, 'USD') : '—');

  // Keep the "value of my crypto investment" total at the top of the page live too.
  const t = cryptoPortfolioTotals();
  set('crypto-total-value', fmtMoney(t.value));
  set('crypto-total-pl', `${t.pl >= 0 ? '▲' : '▼'} ${fmtMoney(Math.abs(t.pl))} (${fmtPct(Math.abs(t.plPct), false)})`);
  const totalPlEl = document.getElementById('crypto-total-pl');
  if (totalPlEl) totalPlEl.className = 'perf ' + (t.pl >= 0 ? 'positive' : 'negative');
  set('crypto-total-invested', fmtMoney(t.invested));
}

function addCryptoLot(symbol) {
  data.cryptoLots.push({ id: uid('lot'), symbol, broker: '', date: todayYmd(), currency: 'EUR', amountPaid: 0, quantity: 0 });
  save(); render();
}
function deleteCryptoLot(id) { data.cryptoLots = data.cryptoLots.filter(l => l.id !== id); save(); render(); }
function deleteCryptoAsset(symbol) {
  if (!confirm(`Remove ${symbol} and all ${lotsFor(symbol).length} purchase(s)? You can undo for 10 seconds.`)) return;
  data.cryptoAssets = data.cryptoAssets.filter(c => c.symbol !== symbol);
  data.cryptoLots = data.cryptoLots.filter(l => l.symbol !== symbol);
  save(); render();
}

/* One-step add — mirrors openTxnForm/saveTxnForm exactly (symbol/ticker, quantity, price,
   currency, exchange, all at once, no separate "create the coin" then "add a holding" steps),
   so crypto works identically to Stocks & ETFs instead of needing an extra step. "Exchange" is
   still free text (not a data.brokers FK) — crypto exchanges are deliberately kept separate
   from Stocks/ETFs brokers (see cleanupGhostCryptoBrokers) — but the flow itself is the same. */
function openCryptoAssetForm(exchange) { ui.modal = { type: 'cryptoAsset', payload: { exchange: exchange || '' } }; render(); }
window.__modalRenderers.cryptoAsset = function (payload) {
  const exchangeSuggestions = Array.from(new Set([
    ...data.cryptoLots.map(l => l.broker),
    ...data.cryptoAssets.flatMap(c => (c.snapshots || []).map(r => r.broker)),
  ].filter(Boolean)));
  return `
    <div class="modal-head"><div class="modal-title">Add crypto</div><button class="close-x" aria-label="Close" onclick="closeModal()">✕</button></div>
    <div style="font-size:12px;opacity:.6;margin-bottom:14px;">Enter the coin's symbol, then how much you hold and at what price — same coin at the same exchange updates that holding directly, no buy/sell history.</div>
    <datalist id="crypto-exchange-list">${exchangeSuggestions.map(b => `<option value="${escHtml(b)}">`).join('')}</datalist>
    <div class="form-grid">
      <label class="field"><span class="label-text">Symbol / ticker</span><input id="ca-symbol" placeholder="e.g. BTC" style="text-transform:uppercase;" oninput="autofillCoingeckoId()"></label>
      <label class="field"><span class="label-text">CoinGecko ID <span style="opacity:.6;">(for live prices)</span></span><input id="ca-coingecko" placeholder="e.g. bitcoin"></label>
      <label class="field span-2"><span class="label-text">Full name</span><input id="ca-name" placeholder="e.g. Bitcoin"></label>
      <label class="field"><span class="label-text">Exchange</span><input id="ca-exchange" list="crypto-exchange-list" placeholder="e.g. Binance" value="${escHtml(payload.exchange || '')}"></label>
      <label class="field"><span class="label-text">Quantity owned</span><input id="ca-qty" type="number" step="any"></label>
      <label class="field"><span class="label-text">Price</span><input id="ca-price" type="number" step="any"></label>
      <label class="field"><span class="label-text">Currency</span><select id="ca-currency"><option value="EUR" selected>EUR</option><option value="USD">USD</option></select></label>
      <label class="field"><span class="label-text">Logo <span style="opacity:.6;">(optional: a link, or a file from your folders)</span></span>
        <div style="display:flex;gap:6px;align-items:center;"><input id="ca-logo" style="flex:1;" placeholder="Paste a link, or pick a file">${logoPickerButtonHtml('ca-logo')}</div>
        ${logoPickerPopoverHtml('ca-logo')}
      </label>
    </div>
    <div class="modal-actions">
      <button class="btn primary" onclick="saveCryptoAssetForm()">Save</button>
      <button class="btn ghost" onclick="closeModal()">Cancel</button>
    </div>`;
};
function autofillCoingeckoId() {
  const symEl = document.getElementById('ca-symbol'), idEl = document.getElementById('ca-coingecko');
  const guess = COMMON_COINGECKO_IDS[symEl.value.trim().toUpperCase()];
  if (guess && !idEl.value) idEl.value = guess;
}
/* Same find-or-create-asset + find-or-create-entry shape as saveTxnForm(): same symbol+exchange
   updates that holding in place, otherwise a new snapshot row is added. currentPrice/coingeckoId
   are only set when the coin is first tracked — adding another exchange's holding later must
   never overwrite the live price with that entry's purchase price (same rule saveTxnForm
   already follows for Stocks/ETFs). */
function saveCryptoAssetForm() {
  const symbol = document.getElementById('ca-symbol').value.trim().toUpperCase();
  const qty = parseFloat(document.getElementById('ca-qty').value);
  const price = parseFloat(document.getElementById('ca-price').value);
  if (!symbol || isNaN(qty) || isNaN(price)) return;
  const exchange = document.getElementById('ca-exchange').value.trim();
  const currency = document.getElementById('ca-currency').value;
  const name = document.getElementById('ca-name').value.trim() || symbol;
  const coingeckoId = document.getElementById('ca-coingecko').value.trim() || COMMON_COINGECKO_IDS[symbol] || null;
  const logo = document.getElementById('ca-logo').value.trim();

  let asset = cryptoAssetBySymbol(symbol);
  const isNewAsset = !asset;
  if (!asset) {
    asset = {
      symbol, name, coingeckoId, mode: 'snapshot', snapshots: [],
      currentPriceUSD: null, currentPriceEUR: null, manualPrice: null, manualPriceCurrency: 'USD', priceAuto: true, priceUpdatedAt: null, logo,
    };
    data.cryptoAssets.push(asset);
  } else {
    if (logo) asset.logo = logo;
    if (name) asset.name = name;
  }
  // A coin still in the older detailed-purchases mode gets folded into snapshot mode (same
  // conversion switchCryptoMode already does) so this one-step add works uniformly either way.
  if (asset.mode !== 'snapshot') {
    asset.snapshots = aggregateLotsToSnapshots(lotsFor(symbol));
    data.cryptoLots = data.cryptoLots.filter(l => l.symbol !== symbol);
    asset.mode = 'snapshot';
  }
  const row = (asset.snapshots || []).find(r => r.broker === exchange && r.currency === currency);
  if (row) {
    Object.assign(row, { quantity: qty, price });
  } else {
    asset.snapshots.push({ id: uid('snap'), broker: exchange, quantity: qty, price, currency });
  }
  save(); closeModal();
  if (isNewAsset && coingeckoId) fetchCryptoPrices(true);
}

/* ---- Add broker ---- */
function openBrokerForm(id) { ui.modal = { type: 'broker', payload: { id: id || null } }; render(); }
window.__modalRenderers.broker = function (payload) {
  const b = payload.id ? brokerById(payload.id) : null;
  const linkedAcc = b ? linkedAccountForBroker(b) : null;
  const interestOn = b ? b.cashInterestBearing : false;
  return `
    <div class="modal-head"><div class="modal-title">${b ? 'Edit broker' : 'Add broker'}</div><button class="close-x" aria-label="Close" onclick="closeModal()">✕</button></div>
    <div class="stack-gap-12">
      <label class="field"><span class="label-text">Broker name</span><input id="bf-name" placeholder="e.g. Interactive Brokers" value="${escHtml(b ? b.name : '')}"></label>
      <label class="field"><span class="label-text">Logo <span style="opacity:.6;">(optional: a link, or a file from your folders)</span></span>
        <div style="display:flex;gap:6px;align-items:center;"><input id="bf-logo" style="flex:1;" placeholder="Paste a link, or pick a file" value="${escHtml(b ? (b.logo || '') : '')}">${logoPickerButtonHtml('bf-logo')}</div>
        ${logoPickerPopoverHtml('bf-logo')}
      </label>
      ${b && b.logo ? `<div style="display:flex;align-items:center;gap:8px;">${logoImg(b.logo, 32)}<span style="font-size:12px;opacity:.6;">Current logo</span></div>` : ''}
      <div class="form-grid">
        <label class="field"><span class="label-text">Cash held here</span><input id="bf-cash" type="number" step="0.01" value="${b ? brokerCash(b) : ''}" placeholder="0" ${b && balancesFromTx() ? 'disabled' : ''}>${b && balancesFromTx() ? `<button type="button" class="link-btn" style="font-size:12px;padding:4px 0;text-align:left;" onclick="openBalanceFix('brk:${b.id}')">Moved by Budget only · Fix in Budget</button>` : ''}</label>
        <label class="field"><span class="label-text">Currency</span><select id="bf-cash-currency" ${linkedAcc ? 'disabled' : ''}>${CURRENCIES.map(c => `<option ${(b ? brokerCashCurrency(b) : 'EUR') === c ? 'selected' : ''}>${c}</option>`).join('')}</select></label>
      </div>
      ${linkedAcc ? `<div style="font-size:12px;opacity:.65;margin-top:-4px;">Same cash as your <strong>${escHtml(linkedAcc.name)}</strong> bank account — changing it here changes the account's balance too.</div>` : `<div style="font-size:12px;opacity:.65;margin-top:-4px;">Tip: give it the same name as one of your bank accounts and both will always share one cash balance.</div>`}
      <div class="row-flex">
        <span class="label-text" style="font-size:13px;">This cash earns interest</span>
        <div class="toggle ${interestOn ? 'on' : ''}" id="bf-cash-interest-on" onclick="this.classList.toggle('on'); document.getElementById('bf-cash-rate').disabled = !this.classList.contains('on');"></div>
      </div>
      <label class="field"><span class="label-text">Interest rate (% APY)</span><input id="bf-cash-rate" type="number" step="0.01" value="${b && b.cashInterestRate != null ? b.cashInterestRate : ''}" placeholder="e.g. 3.5" ${interestOn ? '' : 'disabled'}></label>
    </div>
    <div class="modal-actions">
      ${b ? `<button class="btn ghost" style="margin-right:auto;color:var(--negative);" onclick="confirmDeleteBroker('${b.id}')">Delete</button>` : ''}
      <button class="btn primary" onclick="saveBrokerForm('${b ? b.id : ''}')">Save</button>
      <button class="btn ghost" onclick="closeModal()">Cancel</button>
    </div>`;
};
function confirmDeleteBroker(id) {
  const b = brokerById(id);
  if (!b) return;
  const n = data.assetEntries.filter(e => e.broker === id).length;
  if (!confirm(`Delete ${b.name}${n ? ` and the ${n} holding${n === 1 ? '' : 's'} there` : ''}? You can undo for 10 seconds.`)) return;
  closeModal();
  deleteBroker(id);
  if (ui.page === 'investAccount') goPage('investments');
}
function saveBrokerForm(id) {
  const name = document.getElementById('bf-name').value.trim();
  if (!name) return;
  const logo = document.getElementById('bf-logo').value.trim();
  const cashRaw = document.getElementById('bf-cash').value.trim();
  const cashBalance = parseFloat(cashRaw) || 0;
  const cashCurrency = document.getElementById('bf-cash-currency').value;
  const cashInterestBearing = document.getElementById('bf-cash-interest-on').classList.contains('on');
  const cashInterestRate = cashInterestBearing ? (parseFloat(document.getElementById('bf-cash-rate').value) || 0) : null;
  const fields = { name, logo, cashCurrency, cashInterestBearing, cashInterestRate };
  let b = id ? brokerById(id) : null;
  const cashBefore = b ? brokerCash(b) : null;
  if (b) Object.assign(b, fields);
  else { b = { id: uid('brk'), ...fields, cashBalance: 0, logo: fields.logo || builtinLogoFor(name) }; data.brokers.push(b); }
  // Linked to a bank account (same name): an empty or untouched cash field never overwrites the
  // account's balance — only a cash amount you actually typed here changes it.
  if (balancesFromTx() && cashBefore != null) { /* only Budget moves it (Fix in Budget) */ }
  else if (!linkedAccountForBroker(b)) b.cashBalance = cashBalance;
  else if (cashRaw !== '' && cashBalance !== cashBefore) setBrokerCash(b, cashBalance);
  save(); closeModal();
}

/* ---- New Transaction (Buy/Sell) ---- */
function openTxnForm(brokerId) { ui.modal = { type: 'txn', payload: { brokerId: brokerId || null } }; render(); }
window.__modalRenderers.txn = function (payload) {
  return `
    <div class="modal-head"><div class="modal-title">Add / update position</div><button class="close-x" aria-label="Close" onclick="closeModal()">✕</button></div>
    <div style="font-size:12px;opacity:.6;margin-bottom:14px;">Enter the ticker's details, then how much you hold and at what price — same coin/ticker at the same broker updates that position directly, no buy/sell history.</div>
    <div class="form-grid">
      <label class="field"><span class="label-text">Ticker</span>
        <div style="display:flex;gap:6px;">
          <input id="tn-ticker" placeholder="e.g. AAPL" style="flex:1;">
          <button type="button" id="tn-lookup-btn" class="icon-btn-round" style="width:38px;height:38px;flex:none;" title="Look up ticker/ISIN" onclick="lookupTickerInfo()">${ic('search', 18)}</button>
        </div>
      </label>
      <label class="field"><span class="label-text">ISIN <span style="opacity:.6;">(optional, helps find it)</span></span><input id="tn-isin" placeholder="e.g. IE00B4L5Y983"></label>
      <div id="tn-lookup-error" style="display:none;grid-column:1/-1;font-size:11px;color:var(--negative);">Couldn't find that ticker/ISIN — check it, or fill in the details manually.</div>
      <label class="field span-2"><span class="label-text">Full name</span><input id="tn-fullname" placeholder="e.g. Apple Inc."></label>
      <label class="field"><span class="label-text">Asset type</span>
        <select id="tn-assettype">
          ${data.categories.asset.filter(t => t.name !== 'Crypto').map(t => `<option value="${escHtml(t.name)}">${escHtml(t.name)}</option>`).join('')}
        </select>
      </label>
      <label class="field"><span class="label-text">Broker</span>
        <select id="tn-broker">${data.brokers.map(b => `<option value="${b.id}" ${payload.brokerId === b.id ? 'selected' : ''}>${escHtml(b.name)}</option>`).join('')}</select>
      </label>
      <div class="span-2" style="font-size:11px;opacity:.65;">Adding crypto? Use "+ Add crypto" in the Crypto tab instead — it tracks live prices via CoinGecko.</div>
      <label class="field"><span class="label-text">Quantity owned</span><input id="tn-qty" type="number" step="any"></label>
      <label class="field"><span class="label-text">Price</span><input id="tn-price" type="number" step="any"></label>
      <label class="field"><span class="label-text">Currency</span><select id="tn-currency">${CURRENCIES.map(c => `<option ${c === 'EUR' ? 'selected' : ''}>${c}</option>`).join('')}</select></label>
      <label class="field"><span class="label-text">Logo <span style="opacity:.6;">(optional: a link, or a file from your folders)</span></span>
        <div style="display:flex;gap:6px;align-items:center;"><input id="tn-logo" style="flex:1;" placeholder="Paste a link, or pick a file">${logoPickerButtonHtml('tn-logo')}</div>
        ${logoPickerPopoverHtml('tn-logo')}
      </label>
    </div>
    <div class="modal-actions">
      <button class="btn primary" onclick="saveTxnForm()">Save</button>
      <button class="btn ghost" onclick="closeModal()">Cancel</button>
    </div>`;
};

// Bloomberg-style exchange codes (as returned by OpenFIGI) mapped to the suffix Yahoo Finance
// expects on the ticker. Best-effort — covers the exchanges people actually hold ETFs/stocks on.
/* Looks up a ticker (or ISIN as a fallback/alternative) via Twelve Data — needs a free API key
   from twelvedata.com (stored in Settings), since the earlier keyless attempt (OpenFIGI) turned
   out not to support anonymous browser requests at all (CORS preflight rejected outright).
   Only runs when the magnifying-glass button is clicked, never on keystroke. Patches fields
   directly (no render()), so nothing else typed in the form gets wiped. Never invents a price:
   if the match or its price can't be found, the Price field is simply left blank. */
async function lookupTickerInfo() {
  const btn = document.getElementById('tn-lookup-btn');
  const tickerEl = document.getElementById('tn-ticker');
  const isinEl = document.getElementById('tn-isin');
  const errEl = document.getElementById('tn-lookup-error');
  const ticker = tickerEl.value.trim().toUpperCase();
  const isin = isinEl.value.trim().toUpperCase();
  const query = ticker || isin;
  if (!query) return;

  const apiKey = data.settings.twelveDataApiKey;
  if (!apiKey) {
    if (errEl) { errEl.textContent = 'Add a Twelve Data API key in Settings first (free at twelvedata.com).'; errEl.style.display = ''; }
    return;
  }

  const originalBtnHtml = btn.innerHTML;
  btn.innerHTML = '…';
  btn.disabled = true;
  if (errEl) errEl.style.display = 'none';
  try {
    let res;
    try {
      res = await fetch(`https://api.twelvedata.com/symbol_search?symbol=${encodeURIComponent(query)}&outputsize=5&apikey=${encodeURIComponent(apiKey)}`);
    } catch (networkErr) {
      throw new Error('network'); // fetch itself threw — can't reach the service at all (offline/CORS)
    }
    if (!res.ok) throw new Error('network');
    const json = await res.json();
    if (json.status === 'error') throw new Error(json.message && json.message.toLowerCase().includes('api key') ? 'bad-key' : 'no-match');
    const info = json.data && json.data[0];
    if (!info) throw new Error('no-match');

    document.getElementById('tn-fullname').value = info.instrument_name || document.getElementById('tn-fullname').value;
    if (!ticker && info.symbol) tickerEl.value = info.symbol;
    const mappedType = mapTwelveDataType(info.instrument_type);
    if (mappedType) {
      document.getElementById('tn-assettype').value = mappedType;
      document.getElementById('tn-coingecko-wrap').style.display = mappedType === 'Crypto' ? '' : 'none';
    }
    if (info.currency) {
      const ccySelect = document.getElementById('tn-currency');
      if (Array.from(ccySelect.options).some(o => o.value === info.currency)) ccySelect.value = info.currency;
    }

    // Asset identified — now try for a live price on that exact symbol/exchange. Any failure
    // here just leaves Price blank rather than guessing.
    await tryFillLivePrice(info.symbol, info.exchange, apiKey);
  } catch (e) {
    console.error('Ticker/ISIN lookup failed', e);
    if (errEl) {
      errEl.textContent = e.message === 'network' ? "Couldn't reach the lookup service (network/offline) — fill in the details manually."
        : e.message === 'bad-key' ? 'That Twelve Data API key was rejected — check it in Settings.'
        : "No match for that ticker/ISIN — check it, or fill in the details manually.";
      errEl.style.display = '';
    }
  } finally {
    btn.innerHTML = originalBtnHtml;
    btn.disabled = false;
  }
}
async function tryFillLivePrice(symbol, exchange, apiKey) {
  try {
    const res = await fetch(`https://api.twelvedata.com/price?symbol=${encodeURIComponent(symbol)}&exchange=${encodeURIComponent(exchange || '')}&apikey=${encodeURIComponent(apiKey)}`);
    if (!res.ok) return;
    const json = await res.json();
    if (!json.price) return;
    document.getElementById('tn-price').value = json.price;
  } catch (e) {
    console.error('Live price fetch failed, leaving price blank for manual entry', e);
  }
}
function mapTwelveDataType(instrumentType) {
  const t = (instrumentType || '').toLowerCase();
  if (t.includes('etf')) return 'ETFs';
  if (t.includes('common stock')) return 'Stocks';
  if (t.includes('reit')) return 'Real Estate';
  // Crypto is never routed through this form — it has its own dedicated flow (CoinGecko-backed
  // live prices, exchange-scoped snapshots), so a Twelve Data "digital currency" match here is
  // left unmapped rather than silently creating a broken entry outside that model.
  return null; // don't guess for categories Twelve Data can't reliably tell us (Private Equity, Gold, Other)
}
/* Directly sets quantity/price for one broker's holding of a ticker — no buy/sell history,
   same "just tell me what you hold" model as the crypto snapshot rows. Same ticker+broker
   updates that entry in place; otherwise a new entry is added. The asset's currentPrice is
   only set when the asset is first created — adding another broker's entry later must never
   overwrite the live/current price with that entry's (possibly old) purchase price. Average
   price is never stored here; it's always derived fresh from every entry (see assetStats()). */
function saveTxnForm() {
  const ticker = document.getElementById('tn-ticker').value.trim().toUpperCase();
  const qty = parseFloat(document.getElementById('tn-qty').value);
  const price = parseFloat(document.getElementById('tn-price').value);
  if (!ticker || isNaN(qty) || isNaN(price)) return;
  const brokerId = document.getElementById('tn-broker').value;
  const assetType = document.getElementById('tn-assettype').value;
  const currency = document.getElementById('tn-currency').value;
  const fullName = document.getElementById('tn-fullname').value.trim() || ticker;
  const logoInput = document.getElementById('tn-logo').value.trim();
  const isinEl = document.getElementById('tn-isin');
  const isin = isinEl ? isinEl.value.toUpperCase().replace(/[^A-Z0-9]/g, '') : '';

  let asset = data.assets.find(a => a.ticker === ticker && a.assetType === assetType);
  if (!asset) {
    asset = { id: uid('asset'), ticker, name: fullName, assetType, isin, logo: logoInput, priceCurrency: currency, currentPrice: price, manualPrice: null, priceUpdatedAt: null };
    data.assets.push(asset);
  } else {
    if (isin) asset.isin = isin;
    if (logoInput) asset.logo = logoInput;
    if (fullName) asset.name = fullName;
  }
  const entry = data.assetEntries.find(e => e.assetId === asset.id && e.broker === brokerId);
  if (entry) {
    Object.assign(entry, { quantity: qty, price, currency });
  } else {
    data.assetEntries.push({ id: uid('ae'), assetId: asset.id, broker: brokerId, quantity: qty, price, currency });
  }
  save(); closeModal();
}

/* ---- Manual Prices ---- */
function goManualPrices() { ui.page = 'manual-prices'; render(); }
function renderManualPrices() {
  return `
  <div class="page surface-dark">
    <div class="page-head">
      <div><h1 class="page-title">Manual Prices</h1><div class="page-subtitle">Override the live price for any holding</div></div>
      <button class="btn" onclick="goPage('investments')">← Back to Portfolio</button>
    </div>
    ${livePricesStatusCardHtml()}
    <div class="card-dark">
      <table class="data-table" tabindex="0">
        <thead><tr><th>Ticker / Name</th><th class="num">Auto price</th><th class="num">Manual price</th><th></th></tr></thead>
        <tbody>
          ${allPriceableHoldings().map(h => `
            <tr>
              <td><div style="display:flex;align-items:center;gap:8px;">${assetLogoHtml(h.logo, h.assetType, 22)}<span>${escHtml(h.ticker)} <span style="opacity:.65;">${escHtml(h.name)}</span>${h.kind === 'crypto' ? ` <span class="badge" style="background:${assetTypeColor('Crypto')}22;color:${assetTypeColor('Crypto')};">crypto</span>` : ''}</span></div></td>
              <td class="num mono">${fmtMoney(h.livePrice, h.currency)}</td>
              <td class="num"><input style="width:110px;display:inline-block;" type="number" step="any" id="mp-${h.kind}-${h.key}" value="${h.manualPrice != null ? h.manualPrice : ''}" placeholder="—"></td>
              <td class="num">
                <span class="badge" style="background:${h.manualPrice != null ? 'rgba(232,150,60,0.18)' : 'rgba(34,181,115,0.18)'};color:${h.manualPrice != null ? 'var(--manual-accent)' : 'var(--positive)'};">${h.manualPrice != null ? 'manual' : 'auto'}</span>
              </td>
            </tr>`).join('') || `<tr><td colspan="4" style="opacity:.5;padding:14px 10px;">No holdings yet.</td></tr>`}
        </tbody>
      </table>
      <div style="margin-top:18px;text-align:right;">
        <button class="btn primary" onclick="saveManualPrices()">Save changes</button>
      </div>
    </div>
  </div>`;
}
/* Where live prices come from, and the one-time step if the ISIN price lookup isn't installed
   in Supabase yet. Manual prices always keep working either way. */
/* Where live prices come from, in plain words. Manual prices always keep working. */
function livePricesStatusCardHtml() {
  const withIsin = data.assets.filter(a => a.isin).length;
  const st = ui.isinQuoteStatus;
  const line = st === 'error' ? "No live price could be found on the last try — the last known or manual prices are used. Press Refresh to try again."
    : 'Stocks and ETFs: by ISIN from TradingView, using the euro listing on Lang & Schwarz (Trade Republic\'s exchange) or Xetra. Crypto: CoinGecko, then Coinbase. Nothing to set up.';
  return `
    <div class="card-dark" style="margin-bottom:16px;">
      <div class="row-flex" style="gap:10px;">
        <div style="min-width:0;">
          <div style="font-weight:700;margin-bottom:4px;">Live prices</div>
          <div style="font-size:12.5px;opacity:.7;line-height:1.5;">${escHtml(line)}</div>
          <div style="font-size:11.5px;opacity:.5;margin-top:4px;">${withIsin} of ${data.assets.length} stock${data.assets.length === 1 ? '' : 's'}/ETF${data.assets.length === 1 ? '' : 's'} have an ISIN. Without one, the price from your last import or the manual price is used. Prices refresh by themselves while the app is open.</div>
        </div>
        <button class="btn small" onclick="refreshPrices()">${ui.assetPriceFetching || ui.cryptoPriceFetching ? '…' : '↻'} Refresh</button>
      </div>
    </div>`;
}
function saveManualPrices() {
  allPriceableHoldings().forEach(h => {
    const el = document.getElementById('mp-' + h.kind + '-' + h.key);
    if (!el) return;
    const v = el.value.trim();
    h.setManual(v === '' ? null : parseFloat(v));
  });
  save(); render();
}

/* ===================== Settings ===================== */
const SETTINGS_SECTIONS = [
  { id: 'supabasesync', icon: '🔄', title: 'Supabase Sync (iPhone access)' },
  { id: 'claude', icon: '💬', title: 'Claude inbox' },
  { id: 'applepay', icon: '', title: 'Apple Pay' },
  { id: 'display', icon: '🖥️', title: 'Display Preferences' },
  { id: 'categories', icon: '🏷️', title: 'Categories' },
  { id: 'assetcategories', icon: '📦', title: 'Asset Categories' },
  { id: 'notifications', icon: '🔔', title: 'Notifications' },
  { id: 'logos', icon: '🖼️', title: 'Logos & Images' },
  { id: 'exportdata', icon: '⬇️', title: 'Export Data' },
  { id: 'backuprestore', icon: '💾', title: 'Backup & Restore' },
  { id: 'assetexport', icon: '💹', title: 'Asset List Export' },
  { id: 'about', icon: 'ℹ️', title: 'About' },
];
const SETTINGS_BODY = {
  supabasesync: settingsSupabaseSyncHtml,
  display: settingsDisplayHtml,
  claude: () => (typeof inboxSettingsHtml === 'function' ? inboxSettingsHtml() : ''),
  applepay: () => (typeof applePaySettingsHtml === 'function' ? applePaySettingsHtml() : ''),
  // One place to edit categories: Budget → Categories (same editor, so nothing is lost here).
  categories: () => `<div style="font-size:13px;opacity:.7;line-height:1.5;margin-bottom:12px;">Income and spending categories, their sub-categories and payment methods are edited in one place: Budget → Categories.</div>
    <button class="btn" onclick="goPage('budget');setBudgetTab('categories')">Open Budget → Categories ${ic('chevronRight', 14)}</button>`,
  assetcategories: settingsAssetCategoriesHtml,
  notifications: () => (typeof settingsNotificationsHtml === 'function' ? settingsNotificationsHtml() : ''),
  logos: settingsLogosHtml,
  exportdata: settingsExportDataHtml,
  backuprestore: settingsBackupRestoreHtml,
  assetexport: settingsAssetExportHtml,
  about: settingsAboutHtml,
};

function renderSettings() {
  return `
  <div class="page surface-dark">
    <div class="page-head"><h1 class="page-title">Settings</h1></div>
    ${SETTINGS_SECTIONS.map(s => `
      <div class="accordion ${ui.settingsOpenSections[s.id] ? 'open' : ''}">
        <div class="accordion-head" onclick="toggleSettingsSection('${s.id}')">
                    <span class="acc-title">${s.title}</span>
          <span class="chevron">⌄</span>
        </div>
        ${ui.settingsOpenSections[s.id] ? `<div class="accordion-body">${SETTINGS_BODY[s.id]()}</div>` : ''}
      </div>`).join('')}
  </div>`;
}
function toggleSettingsSection(id) { ui.settingsOpenSections[id] = !ui.settingsOpenSections[id]; render(); }

function settingsAppearanceHtml() {
  return `
    <div style="opacity:.6;font-size:13px;margin-bottom:16px;">Choose a color theme for the entire app. Applied instantly.</div>
    <div class="grid-2">
      ${THEMES.map(t => `
        <div onclick="setTheme('${t.id}')" style="cursor:pointer;border-radius:16px;padding:16px;background:${t.swatches[0]};border:2px solid ${data.settings.theme === t.id ? 'var(--accent-1)' : 'transparent'};position:relative;">
          <div style="display:flex;gap:6px;margin-bottom:26px;">${t.swatches.map(c => `<span style="width:20px;height:20px;border-radius:50%;background:${c};border:1px solid rgba(255,255,255,0.15);display:inline-block;"></span>`).join('')}</div>
          <div style="font-weight:700;color:${isLight(t.swatches[0]) ? '#12141C' : '#fff'};">${t.name}</div>
          <div style="font-size:12px;color:${isLight(t.swatches[0]) ? '#4B4F5A' : '#C7C9D6'};">${t.sub}</div>
          ${data.settings.theme === t.id ? `<span style="position:absolute;top:14px;right:14px;width:22px;height:22px;border-radius:50%;background:var(--accent-1);color:var(--on-accent-1);display:flex;align-items:center;justify-content:center;font-size:12px;">✓</span>` : ''}
        </div>`).join('')}
    </div>`;
}
function isLight(hex) {
  const c = hex.replace('#', '');
  const r = parseInt(c.substr(0, 2), 16), g = parseInt(c.substr(2, 2), 16), b = parseInt(c.substr(4, 2), 16);
  return (r * 299 + g * 587 + b * 114) / 1000 > 150;
}
function setTheme(id) { data.settings.theme = id; save(); applyTheme(); render(); }

function fxRatesLineHtml() {
  const s = data.settings, r = s.fxRates || {};
  const at = s.fxRatesUpdatedAt || s.eurUsdRateUpdatedAt;
  return `
    <div class="card-nested">
      <div class="row-flex" style="gap:10px;">
        <div style="min-width:0;">
          <div style="font-weight:600;font-size:13.5px;">Exchange rates</div>
          <div style="font-size:13px;margin-top:3px;">1 € = <strong>$${eurUsd().toFixed(4)}</strong>${r.GBP ? ` · <strong>£${r.GBP.toFixed(4)}</strong>` : ''}${r.CHF ? ` · <strong>CHF ${r.CHF.toFixed(4)}</strong>` : ''}</div>
          <div style="font-size:11.5px;opacity:.6;margin-top:2px;">${s.eurUsdRateAuto === false ? 'USD set by hand · ' : ''}${at ? 'updated ' + escHtml(timeAgo(at)) : 'not fetched yet'} · used for every conversion in the app</div>
          ${ui.eurUsdRateFetchError ? '<div style="font-size:11.5px;color:var(--negative);margin-top:2px;">Couldn\'t reach the rate services — the last known rates are used.</div>' : ''}
        </div>
        <button class="btn small" onclick="refreshFxNow()">${ui.eurUsdRateFetching ? '…' : '↻'} Refresh</button>
      </div>
    </div>`;
}
function settingsDisplayHtml() {
  const s = data.settings;
  return `
    <div class="stack-gap-16">
      ${fxRatesLineHtml()}
      <label class="field"><span class="label-text">Default currency</span>
        <select onchange="updateSetting('defaultCurrency', this.value)">${CURRENCIES.map(c => `<option ${s.defaultCurrency === c ? 'selected' : ''}>${c}</option>`).join('')}</select>
      </label>
      ${boolSettingRow('Show cents (decimals)', 'showCents')}
      ${boolSettingRow('Show performance indicators', 'showPerformanceIndicators', 'Gains and losses on your investments (P&amp;L, ▲ ▼ %, the Performance card). Off: only what things are worth.')}
      ${boolSettingRow('Compact mode', 'compactMode', 'Tighter spacing and smaller headline numbers, so more fits on the screen.')}
      <div class="row-flex"><div><div style="font-size:13.5px;">Dutch box 3 estimate</div><div style="font-size:12px;opacity:.65;margin-top:2px;">A card in Analysis estimating the Dutch wealth tax from your 1 January figures (2026 rules, editable). An estimate, not tax advice.</div></div><div class="toggle ${data.settings.box3 && data.settings.box3.enabled ? 'on' : ''}" style="flex:none;" onclick="setBox3('enabled', !(data.settings.box3 && data.settings.box3.enabled))"></div></div>
      ${typeof appearanceSettingHtml === 'function' ? appearanceSettingHtml() : ''}
      ${boolSettingRow('Classic navigation', 'classicNav', 'Every page in the side bar, as before. Off: Home · Money (budget, income plan, inbox) · Wealth (overview, cash, pockets, investments, watchlist, debts) · Plan (goals, emergency, insights). Same pages, grouped differently.')}
      ${boolSettingRow('Category budgets', 'categoryBudgets', 'A monthly limit per spending category: the Budgets tab in Budget, how much is left, and alerts at 80 % and 100 %. Your limits stay saved when it\'s off.')}
      <div class="row-flex"><span style="font-size:13.5px;">Hide amounts <span style="opacity:.65;">(this device only)</span></span><div class="toggle ${privacyOn() ? 'on' : ''}" onclick="togglePrivacy()"></div></div>
      <div class="row-flex"><div><div style="font-size:13.5px;">Hide amounts when I leave the app <span style="opacity:.65;">(this device only)</span></div><div style="font-size:12px;opacity:.65;margin-top:2px;">Switching app or locking the phone hides every amount, so the app switcher and anyone glancing see none. The eye shows them again.</div></div><div class="toggle ${privacyOnLeave() ? 'on' : ''}" role="switch" aria-checked="${privacyOnLeave()}" aria-label="Hide amounts when I leave the app" onclick="togglePrivacyOnLeave()" style="flex:none;"></div></div>
      <label class="field"><span class="label-text">Twelve Data API key <span style="opacity:.6;">(ticker search &amp; live prices)</span></span>
        <input id="settings-twelvedata-key" value="${escHtml(s.twelveDataApiKey || '')}" placeholder="Paste your free API key from twelvedata.com" onchange="updateSetting('twelveDataApiKey', this.value.trim())">
      </label>
    </div>`;
}
function boolSettingRow(label, key, desc) {
  return `<div class="row-flex"><div><div style="font-size:13.5px;">${label}</div>${desc ? `<div style="font-size:12px;opacity:.65;margin-top:2px;">${desc}</div>` : ''}</div><div class="toggle ${data.settings[key] ? 'on' : ''}" onclick="toggleSetting('${key}')" style="flex:none;"></div></div>`;
}
function toggleSetting(key) { data.settings[key] = !data.settings[key]; save(); render(); }
function updateSetting(key, value) { data.settings[key] = value; save(); render(); }

function settingsAssetCategoriesHtml() {
  return `
    <div style="font-weight:700;margin-bottom:10px;">Asset categories</div>
    <div class="chip-scroll" style="flex-wrap:wrap;">
      ${data.categories.asset.map(c => `<span class="chip">${escHtml(c.name)} <button class="close-x" aria-label="Close" style="font-size:12px;padding:0;" onclick="removeCategory('asset','${c.id}')">✕</button></span>`).join('')}
    </div>
    <div style="display:flex;gap:8px;margin-top:10px;">
      <input id="new-asset-cat" placeholder="Add asset category…">
      <button class="btn primary" onclick="addCategory('asset')">+</button>
    </div>`;
}

/* settingsNotificationsHtml(): in notify.js, with what each alert does. */
function toggleNotification(key) { data.settings.notifications[key] = !data.settings.notifications[key]; save(); render(); }

/* Every logo used anywhere in the app (banks, brokers, stocks/ETFs/other assets, crypto,
   transaction payees) in one library — ready to download, copy the URL from, or reuse via the
   matching "choose from used logos" picker attached to every Logo URL field elsewhere. */
function settingsLogosHtml() {
  const items = allLogoItems();
  const remoteCount = items.filter(it => isRemoteLogo(it.logo)).length;
  return `
    <div style="opacity:.65;font-size:13px;margin-bottom:12px;line-height:1.55;">
      Built-in logos live in the project's <strong>assets/logos</strong> folder and ship with the app — they work offline and never break. To add one, drop the image into that folder and run <code>bash tools/update-logos.sh</code>; it then appears in every logo picker and is applied automatically to a new bank, broker or payee with a matching name.
    </div>
    ${remoteCount ? `<div class="card-nested" style="margin-bottom:14px;font-size:12.5px;line-height:1.5;">
      <strong>${remoteCount}</strong> logo${remoteCount === 1 ? ' is' : 's are'} still a <strong>remote link</strong> to another website (marked below). If that site changes or goes down, the logo disappears. To keep a permanent copy, download it (⬇), put the file in <strong>assets/logos</strong> and run the script above.
    </div>` : ''}
    <div class="grid-2" style="margin-bottom:16px;">
      ${items.map(it => `
        <div class="card-nested" style="display:flex;align-items:center;gap:10px;">
          ${logoImg(it.logo, 34)}
          <div style="flex:1;min-width:0;"><div style="font-weight:600;font-size:13px;">${escHtml(it.name)}</div><div style="font-size:11px;opacity:.65;">${escHtml(it.type)}${isRemoteLogo(it.logo) ? ' · <span style="color:var(--manual-accent);opacity:1;">remote link</span>' : ''}</div></div>
          <button class="icon-btn-round" style="width:30px;height:30px;background:none;border:none;" title="Copy URL" onclick="copyLogoUrl(this,'${escHtml(it.logo).replace(/'/g, "\\'")}')">${ic('copy')}</button>
          <a class="icon-btn-round" style="width:30px;height:30px;background:none;border:none;text-decoration:none;" href="${escHtml(it.logo)}" download="${escHtml(it.name)}.png" title="Download">⬇</a>
        </div>`).join('') || '<div style="opacity:.5;font-size:13px;">No logos yet.</div>'}
    </div>
    <button class="btn" onclick="downloadAllLogos()">Download all (${items.length} images)</button>`;
}
function copyLogoUrl(btn, url) {
  const done = () => { const prev = btn.textContent; btn.textContent = '✓'; setTimeout(() => { btn.textContent = prev; }, 1200); };
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(url).then(done).catch(() => fallbackCopyText(url, done));
  } else {
    fallbackCopyText(url, done);
  }
}
function fallbackCopyText(text, done) {
  const ta = document.createElement('textarea');
  ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
  document.body.appendChild(ta); ta.select();
  try { document.execCommand('copy'); done(); } catch (e) {}
  document.body.removeChild(ta);
}
function downloadAllLogos() {
  const items = allLogoItems().map(it => it.logo);
  items.forEach((src, i) => { setTimeout(() => { const a = document.createElement('a'); a.href = src; a.download = ''; a.click(); }, i * 200); });
}

function settingsExportDataHtml() {
  ui.exportKind = ui.exportKind || 'transactions';
  ui.exportFields = ui.exportFields || ['Date', 'Type', 'Category', 'Amount'];
  const allFields = Object.keys(BUDGET_TX_EXPORT_COLUMNS);
  const rowCount = ui.exportKind === 'transactions' ? data.budgetTransactions.length : data.investmentTransactions.length;
  return `
    <div class="tab-row" style="margin-bottom:16px;">
      <button class="tab-btn ${ui.exportKind === 'transactions' ? 'active' : ''}" onclick="setExportKind('transactions')">Transactions</button>
      <button class="tab-btn ${ui.exportKind === 'investments' ? 'active' : ''}" onclick="setExportKind('investments')">Investments</button>
    </div>
    <label class="field" style="margin-bottom:14px;"><span class="label-text">Period</span>
      <select id="export-period"><option>Current month</option><option>Last month</option><option>This year</option><option selected>All time</option></select>
    </label>
    <div class="label-text" style="margin-bottom:8px;">Fields to export</div>
    <div class="chip-scroll" style="flex-wrap:wrap;margin-bottom:16px;">
      ${allFields.map(f => `<span class="chip" style="cursor:pointer;${ui.exportFields.includes(f) ? '' : 'opacity:.4;'}" onclick="toggleExportField('${f}')">${f}</span>`).join('')}
    </div>
    <div style="display:flex;gap:10px;flex-wrap:wrap;">
      <button class="btn primary" onclick="exportDataCsv()">Export CSV (${rowCount} rows)</button>
      <button class="btn" onclick="exportDataExcel()">Export Excel (${rowCount} rows)</button>
    </div>`;
}
function setExportKind(k) { ui.exportKind = k; render(); }
function toggleExportField(f) {
  ui.exportFields = ui.exportFields.includes(f) ? ui.exportFields.filter(x => x !== f) : [...ui.exportFields, f];
  render();
}
function downloadCSV(filename, header, rows) {
  const esc = v => { const s = String(v == null ? '' : v); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  const csv = [header.map(esc).join(','), ...rows.map(r => r.map(esc).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}

/* ===================== Full backup / restore ===================== */
function settingsBackupRestoreHtml() {
  return `
    <div style="opacity:.65;font-size:13px;margin-bottom:16px;">
      Download everything in this browser — accounts, transactions, crypto, trades, settings, all
      of it — as one JSON file. This is the only real backup: if this browser's storage is ever
      lost, or you want to move to a device you're not syncing via Supabase, this file is what
      brings it back.
    </div>
    <div class="row-flex" style="flex-wrap:wrap;gap:10px;margin-bottom:14px;">
      <button class="btn primary" onclick="exportFullBackup()">Download backup (JSON)</button>
      <button class="btn" onclick="triggerImportBackup()">Restore from backup</button>
    </div>
    <div class="row-flex" style="flex-wrap:wrap;gap:10px;margin-bottom:8px;">
      <button class="btn primary" onclick="exportExcelBackup()">${ic('download', 15)} Excel backup</button>
      <button class="btn" onclick="exportForAI()" title="One Excel file with all your data, explained, for an AI to analyse">${ic('download', 15)} Export for AI</button>
      <button class="btn" onclick="document.getElementById('import-excel-backup').click()">Restore from Excel</button>
    </div>
    <div style="font-size:11.5px;opacity:.65;margin-bottom:14px;">The Excel backup has one readable sheet per part of the app, plus a "Restore" sheet with everything, checked by a fingerprint before any restore. Keep it private: it holds all your financial data. "Export for AI" is made for reading: a guide sheet, a summary, monthly totals, every transaction in EUR and everything you own, so an AI can analyse it (it can't be restored).</div>
    <input type="file" id="import-backup-file" accept="application/json,.json" style="display:none;" onchange="handleImportBackupFile(this.files[0])">
    <input type="file" id="import-excel-backup" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" style="display:none;" onchange="restoreExcelBackup(this.files[0]);this.value=''">
    <div style="font-size:11.5px;opacity:.65;">Restoring replaces everything currently in this browser. You'll see exactly what's in the file — and what it would overwrite — and have to confirm, before anything changes.</div>    ${typeof emergencyPackHtml === 'function' ? emergencyPackHtml() : ''}
  `;
}
async function exportFullBackup() {
  const ts = new Date().toISOString().slice(0, 16).replace('T', '-').replace(':', '');
  // Goal photos travel with the backup (smaller copies, see photos.js) under "_photos".
  const payload = typeof backupPayload === 'function' ? await backupPayload() : data;
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = `trackr-backup-${ts}.json`; a.click();
  URL.revokeObjectURL(url);
}
function triggerImportBackup() { document.getElementById('import-backup-file').click(); }
/* ---- Excel backup (see backup-excel.js) ---- */
async function sha256Hex(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
}
async function exportExcelBackup() {
  try {
    // The Restore sheet holds the data plus the goal photos (smaller copies); the readable
    // sheets show the data only.
    const json = JSON.stringify(typeof backupPayload === 'function' ? await backupPayload() : data);
    const wb = TrackrExcelBackup.buildWorkbook(XLSX, data, json, await sha256Hex(json), { source: 'Trackr app (' + location.host + ')' });
    const bytes = XLSX.write(wb, { bookType: 'xlsx', type: 'array', compression: true });
    const ts = new Date().toISOString().slice(0, 16).replace('T', '-').replace(':', '');
    const name = `Trackr-backup-${ts}.xlsx`;
    const blob = new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    // Where the browser allows it (Chrome/Edge on a computer), you choose where to save it —
    // e.g. the Backups.nosync folder inside Trackr. Elsewhere it goes to Downloads.
    if (window.showSaveFilePicker) {
      try {
        const h = await window.showSaveFilePicker({ suggestedName: name, types: [{ description: 'Excel workbook', accept: { 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'] } }] });
        const w = await h.createWritable(); await w.write(blob); await w.close();
        safetyToast(`<span>Excel backup saved: ${escHtml(h.name)}</span>`, { ms: 5000 });
        return;
      } catch (e) { if (e && e.name === 'AbortError') return; }
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    safetyToast(`<span>Excel backup downloaded: ${escHtml(name)}. Move it to your Trackr/Backups.nosync folder, then delete it from Downloads.</span>`, { ms: 7000 });
  } catch (e) {
    console.error('Excel backup failed', e);
    alert("The Excel backup couldn't be made: " + (e.message || e));
  }
}
async function restoreExcelBackup(file) {
  if (!file) return;
  try {
    const wb = XLSX.read(new Uint8Array(await file.arrayBuffer()), { type: 'array' });
    const { json, expected } = TrackrExcelBackup.readWorkbook(XLSX, wb);
    if ((await sha256Hex(json)) !== expected) throw new Error("The data in this file doesn't match its fingerprint — it was changed or damaged, so it won't be restored.");
    const parsed = safeJsonParse(json);
    if (!(parsed && Array.isArray(parsed.accounts) && Array.isArray(parsed.budgetTransactions) && parsed.settings)) throw new Error("This doesn't contain Trackr data.");
    await restoreFromJson(json, `the Excel backup "${file.name}"`);
  } catch (e) {
    alert("Can't restore this file: " + (e.message || e));
  }
}
/* Rough counts used to summarize a backup in the confirm prompt below — not exhaustive, just
   enough for a human to sanity-check "yes, that's roughly my data" (or "wait, that's way less
   than I have now") before agreeing to overwrite anything. */
function backupSummary(d) {
  return {
    accounts: Array.isArray(d.accounts) ? d.accounts.length : 0,
    transactions: Array.isArray(d.budgetTransactions) ? d.budgetTransactions.length : 0,
    cryptoAssets: Array.isArray(d.cryptoAssets) ? d.cryptoAssets.length : 0,
    assets: Array.isArray(d.assets) ? d.assets.length : 0,
    trades: Array.isArray(d.trades) ? d.trades.length : 0,
    photos: Array.isArray(d._photos) ? d._photos.length : 0,
    updatedAt: d.updatedAt || null,
  };
}
async function handleImportBackupFile(file) {
  const fileInput = document.getElementById('import-backup-file');
  if (!file) return;
  try {
    const text = await file.text();
    let parsed;
    try { parsed = safeJsonParse(text); }
    catch (e) { throw new Error("This file isn't valid JSON."); }
    // An encrypted backup (Settings → Emergency pack): ask for its passphrase, then carry on.
    if (parsed && parsed.format === 'trackr-encrypted-v1' && typeof decryptJson === 'function') {
      const pass = typeof passphraseDialog === 'function' ? await passphraseDialog({ title: 'Encrypted backup', text: 'This backup is encrypted. Type its passphrase.' }) : prompt('This backup is encrypted. Type its passphrase:');
      if (pass == null) return;
      try { parsed = safeJsonParse(await decryptJson(parsed, pass)); }
      catch (e) { throw new Error('Wrong passphrase, or the file was changed — nothing was restored.'); }
    }
    // Deliberately not exhaustive — just enough that a random unrelated JSON file (or a CSV/Excel
    // export mistakenly picked here) gets rejected clearly, rather than partially "succeeding"
    // into something broken. Genuinely old/differently-shaped real backups are still accepted;
    // migrateCryptoModel() below is what makes those safe (see its own comment — this is exactly
    // the same defensive pass load() relies on for data restored from an old sync snapshot).
    const looksValid = parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      && Array.isArray(parsed.accounts) && Array.isArray(parsed.budgetTransactions)
      && parsed.settings && typeof parsed.settings === 'object';
    if (!looksValid) throw new Error("This doesn't look like a Trackr backup file — expected fields like accounts, budgetTransactions, and settings weren't found.");

    const incoming = backupSummary(parsed);
    const current = backupSummary(data);
    const fmt = iso => iso ? new Date(iso).toLocaleString() : 'unknown date';
    const message = `This will REPLACE everything currently in this browser with the backup file's data. This can't be undone unless you have another backup.\n\n`
      + `File — last saved ${fmt(incoming.updatedAt)}:\n`
      + `  ${incoming.accounts} accounts, ${incoming.transactions} transactions, ${incoming.cryptoAssets} crypto assets, ${incoming.assets} stocks/ETFs, ${incoming.trades} trades${incoming.photos ? `, ${incoming.photos} goal photos` : ''}\n\n`
      + `Currently in this browser — last saved ${fmt(current.updatedAt)}:\n`
      + `  ${current.accounts} accounts, ${current.transactions} transactions, ${current.cryptoAssets} crypto assets, ${current.assets} stocks/ETFs, ${current.trades} trades\n\n`
      + `Continue?`;
    if (!confirm(message)) return;
    const photosBack = typeof restoreBackupPhotos === 'function' ? await restoreBackupPhotos(parsed) : 0;

    // Safety net in case of a wrong choice above — recoverable via localStorage in the browser
    // console, same pattern as the sync incidents' trackr-v1-backup.
    const previousData = data;
    try { localStorage.setItem(STORAGE_KEY + '-pre-import-backup', JSON.stringify(data)); } catch (e) {}
    try {
      data = parsed;
      migrateCryptoModel();
    } catch (migrationError) {
      data = previousData; // roll back in memory — localStorage was never touched, still has the old data
      throw new Error("This backup file couldn't be loaded — it may be corrupted or from an incompatible version. Nothing was changed.");
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    // Goes through the normal, CAS-guarded save() — not a forced overwrite — so if Supabase Sync
    // is connected and another device has genuinely newer data there, this surfaces the same
    // conflict resolution UI as any other save, rather than blindly clobbering it just because
    // the user chose to restore a local file.
    await save();
    render();
    alert(`Backup restored.${photosBack ? ` ${photosBack} goal photo${photosBack === 1 ? '' : 's'} put back.` : ''}`);
  } catch (e) {
    alert("Couldn't restore this backup — " + (e && e.message ? e.message : 'unknown error'));
  } finally {
    if (fileInput) fileInput.value = '';
  }
}
/* A real, Excel-native file (SpreadsheetML — Excel's plain-XML format since Excel 2003) rather
   than just a renamed CSV. Needs no external library/CDN dependency (this app has no build
   step and must keep working fully offline). `columns` is [{header, width, type}] — type
   'Date' gets a real Excel date (sortable/filterable, not a text string), 'Number' gets a
   right-aligned 2-decimal number format; both plus a bold/colored header row and a frozen
   header make the export usable as a real spreadsheet, not just a data dump. */
function downloadExcelXml(filename, sheetName, columns, rows) {
  const escXml = v => String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const cellXml = (v, col) => {
    const blank = v == null || v === '';
    if (col.style) return blank ? `<Cell ss:StyleID="${col.style}"></Cell>` : `<Cell ss:StyleID="${col.style}"><Data ss:Type="${col.type === 'Number' ? 'Number' : 'String'}">${escXml(v)}</Data></Cell>`;
    if (col.type === 'Date' && v) return `<Cell ss:StyleID="DateCell"><Data ss:Type="DateTime">${v}T00:00:00.000</Data></Cell>`;
    if (col.type === 'Number' && typeof v === 'number' && isFinite(v)) return `<Cell ss:StyleID="AmountCell"><Data ss:Type="Number">${v}</Data></Cell>`;
    return `<Cell ss:StyleID="Cell"><Data ss:Type="String">${escXml(v)}</Data></Cell>`;
  };
  const colXml = columns.map(c => `<Column ss:Width="${c.width || 100}"/>`).join('');
  const headerRow = `<Row>${columns.map(c => `<Cell ss:StyleID="Header"><Data ss:Type="String">${escXml(c.header)}</Data></Cell>`).join('')}</Row>`;
  const dataRows = rows.map(r => `<Row>${r.map((v, i) => cellXml(v, columns[i])).join('')}</Row>`).join('');
  const xml = `<?xml version="1.0"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
<Styles>
 <Style ss:ID="Header"><Font ss:Bold="1" ss:Color="#FFFFFF" ss:Size="11"/><Interior ss:Color="#4F46E5" ss:Pattern="Solid"/><Alignment ss:Vertical="Center"/></Style>
 <Style ss:ID="Cell"><Alignment ss:Vertical="Center"/><Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E5E7EB"/></Borders></Style>
 <Style ss:ID="DateCell"><NumberFormat ss:Format="dd/mm/yyyy"/><Alignment ss:Vertical="Center"/><Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E5E7EB"/></Borders></Style>
 <Style ss:ID="AmountCell"><NumberFormat ss:Format="#,##0.00"/><Alignment ss:Vertical="Center" ss:Horizontal="Right"/><Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E5E7EB"/></Borders></Style>
 <Style ss:ID="PriceInput"><NumberFormat ss:Format="#,##0.00"/><Interior ss:Color="#FDE4BF" ss:Pattern="Solid"/><Alignment ss:Vertical="Center" ss:Horizontal="Right"/><Font ss:Color="#7A4A12"/><Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E8963C"/><Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E8963C"/><Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E8963C"/><Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E8963C"/></Borders></Style>
</Styles>
<Worksheet ss:Name="${escXml(sheetName)}">
<Table>${colXml}${headerRow}${dataRows}</Table>
<WorksheetOptions xmlns="urn:schemas-microsoft-com:office:excel"><FreezePanes/><FrozenNoSplit/><SplitHorizontal>1</SplitHorizontal><TopRowBottomPane>1</TopRowBottomPane><ActivePane>2</ActivePane><Panes><Pane><Number>3</Number></Pane><Pane><Number>2</Number><ActiveRow>0</ActiveRow></Pane></Panes></WorksheetOptions>
</Worksheet>
</Workbook>`;
  const blob = new Blob([xml], { type: 'application/vnd.ms-excel' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}
/* Shared by the CSV export, the Excel export, and the Budget page's own quick-export button,
   so every "export my transactions" path resolves fields (sub-category name, not just its id;
   payment method name; etc.) exactly the same way, and shares one column order/type/width
   definition so the two export formats never drift apart. */
const BUDGET_TX_EXPORT_COLUMNS = {
  'Date': { width: 85, type: 'Date', value: t => t.date },
  'Name / Payee': { width: 170, type: 'String', value: t => t.comment || '' },
  'Category': { width: 150, type: 'String', value: t => t.type === 'transfer' ? 'Transfer' : (categoryById(t.type, t.categoryId) || {}).name || '' },
  'Sub-category': { width: 150, type: 'String', value: t => { if (t.type === 'transfer') return ''; const cat = categoryById(t.type, t.categoryId); const sub = cat ? (cat.subcategories || []).find(s => s.id === t.subCategoryId) : null; return sub ? sub.name : ''; } },
  'Amount': { width: 95, type: 'Number', value: t => t.amount },
  'Currency': { width: 70, type: 'String', value: t => t.currency },
  'Type': { width: 75, type: 'String', value: t => ({ income: 'Income', expense: 'Expense', transfer: 'Transfer' })[t.type] || t.type },
  'Nature': { width: 90, type: 'String', value: t => t.nature },
  'Payment Method': { width: 125, type: 'String', value: t => (paymentMethodById(t.paymentMethodId) || {}).name || '' },
  'Account': { width: 130, type: 'String', value: t => (t.accountId && accountById(t.accountId) || {}).name || '' },
  'Pocket': { width: 120, type: 'String', value: t => (txPocket(t) || {}).name || '' },
  // Transfers: where the money left and arrived — the same names the import template's From / To lists use.
  'From': { width: 150, type: 'String', value: t => (t.type === 'transfer' ? (transferEndpoint(t.from) || {}).label || t.fromLabel || '' : '') },
  'To': { width: 150, type: 'String', value: t => (t.type === 'transfer' ? (transferEndpoint(t.to) || {}).label || t.toLabel || '' : '') },
  'Personal Impact': { width: 100, type: 'String', value: t => t.impact === 'positive' ? 'Positive' : t.impact === 'negative' ? 'Negative' : '' },
  'Location': { width: 130, type: 'String', value: t => t.location || '' },
  'Description': { width: 220, type: 'String', value: t => t.description || '' },
};
/* Chronological (oldest first), like a real statement/ledger — not insertion order. */
function budgetTxExportRows(fields) {
  return data.budgetTransactions.slice().sort((a, b) => new Date(a.date) - new Date(b.date))
    .map(t => fields.map(f => BUDGET_TX_EXPORT_COLUMNS[f].value(t)));
}
/* Budget page quick-export ("extract every transaction, dated, with amount, name, category +
   sub-category, location...") — full field set, no picker needed since it's a one-click action
   right where the transactions live. */
function exportBudgetTransactionsExcel() {
  const fields = Object.keys(BUDGET_TX_EXPORT_COLUMNS);
  const columns = fields.map(f => ({ header: f, width: BUDGET_TX_EXPORT_COLUMNS[f].width, type: BUDGET_TX_EXPORT_COLUMNS[f].type }));
  downloadExcelXml('trackr-budget-transactions.xls', 'Transactions', columns, budgetTxExportRows(fields));
}
function exportDataExcel() {
  if (ui.exportKind === 'transactions') {
    const fields = ui.exportFields.filter(f => BUDGET_TX_EXPORT_COLUMNS[f]);
    const columns = fields.map(f => ({ header: f, width: BUDGET_TX_EXPORT_COLUMNS[f].width, type: BUDGET_TX_EXPORT_COLUMNS[f].type }));
    downloadExcelXml('trackr-transactions.xls', 'Transactions', columns, budgetTxExportRows(fields));
  } else {
    const columns = [{ header: 'Date', width: 85, type: 'Date' }, { header: 'Action', width: 80 }, { header: 'Ticker', width: 90 }, { header: 'Quantity', width: 90, type: 'Number' }, { header: 'Unit Price', width: 90, type: 'Number' }, { header: 'Currency', width: 70 }];
    downloadExcelXml('trackr-investments.xls', 'Investments', columns,
      data.investmentTransactions.map(t => [t.date, t.action, t.ticker, t.quantity, t.unitPrice, t.currency]));
  }
}
function exportDataCsv() {
  if (ui.exportKind === 'transactions') {
    const fields = ui.exportFields.filter(f => BUDGET_TX_EXPORT_COLUMNS[f]);
    downloadCSV('trackr-transactions.csv', fields, budgetTxExportRows(fields));
  } else {
    downloadCSV('trackr-investments.csv', ['Date', 'Action', 'Ticker', 'Quantity', 'Unit Price', 'Currency'],
      data.investmentTransactions.map(t => [fmtDate(t.date), t.action, t.ticker, t.quantity, t.unitPrice, t.currency]));
  }
}

function settingsAssetExportHtml() {
  return `
    <div style="opacity:.65;font-size:13px;margin-bottom:16px;">Export your holdings with current prices, correct them in the file, then re-import to update everything at once — the same source of truth used by Manual Prices.</div>
    <table class="data-table" style="margin-bottom:16px;">
      <thead><tr><th>Ticker</th><th>Name</th><th>Type</th><th class="num">Price</th><th>Currency</th></tr></thead>
      <tbody>
        ${allPriceableHoldings().map(h => `<tr>
          <td class="mono"><div style="display:flex;align-items:center;gap:8px;">${assetLogoHtml(h.logo, h.assetType, 20)}${escHtml(h.ticker)}</div></td><td>${escHtml(h.name)}</td><td>${escHtml(h.assetType)}</td>
          <td class="num" style="color:${h.manualPrice != null ? '#E8963C' : 'var(--positive)'};">${h.manualPrice != null ? h.manualPrice : h.livePrice}${h.manualPrice != null ? ' (manual)' : ''}</td>
          <td>${h.currency}</td>
        </tr>`).join('') || `<tr><td colspan="5" style="opacity:.5;padding:14px 10px;">No holdings yet.</td></tr>`}
      </tbody>
    </table>
    <div class="row-flex" style="flex-wrap:wrap;gap:10px;">
      <button class="btn primary" onclick="exportAssetListCsv()">Export CSV with prices (${allPriceableHoldings().length} assets)</button>
      <label class="btn" style="cursor:pointer;">
        Choose corrected CSV to import
        <input type="file" accept=".csv" style="display:none;" onchange="importAssetListCsv(this.files[0])">
      </label>
    </div>
    <div style="opacity:.65;font-size:13px;margin:16px 0 10px;">Or the same round-trip as a genuine Excel file — every asset you own, with a blank <span style="color:#E8963C;font-weight:600;">orange "New Price"</span> column per row ready to fill in, then re-import to update everything at once. When saving in Excel, choose "Keep Current Format" rather than converting it, so it can be read back in.</div>
    <div class="row-flex" style="flex-wrap:wrap;gap:10px;">
      <button class="btn primary" style="background:#F5E7C4;color:#12141C;border-color:#F5E7C4;" onclick="exportAssetPricesExcel()">Export Excel with blank price column (${allPriceableHoldings().length} assets)</button>
      <label class="btn" style="cursor:pointer;">
        Choose filled-in Excel to import
        <input type="file" accept=".xls" style="display:none;" onchange="importAssetPricesExcel(this.files[0])">
      </label>
    </div>
    <div style="opacity:.65;font-size:13px;margin:16px 0 10px;">Or export the full database of everything you own — quantities, per-broker holdings, and P&amp;L, not just current prices.</div>
    <button class="btn" onclick="exportAssetsJson()">Export full asset database (JSON)</button>`;
}
/* The complete "owned assets" database — quantities, per-broker/exchange breakdown, and
   P&L for every Stock/ETF/other asset and every tracked crypto coin. JSON (rather than CSV)
   since holdings here are naturally nested (one asset → many broker entries), which a flat
   CSV can't represent without duplicating rows awkwardly. */
function fullAssetDatabaseJson() {
  const stocksAndOtherAssets = data.assets.map(a => {
    const s = assetStats(a.id);
    return {
      ticker: a.ticker, name: a.name, assetType: a.assetType, currency: a.priceCurrency,
      currentPrice: a.currentPrice, manualPrice: a.manualPrice,
      quantity: s.quantity, avgPrice: s.avgPrice, value: s.value, unrealizedPL: s.pl, unrealizedPLPct: s.plPct,
      holdings: entriesFor(a.id).map(e => ({ broker: (brokerById(e.broker) || {}).name || e.broker || '', quantity: e.quantity, price: e.price, currency: e.currency })),
    };
  });
  const crypto = data.cryptoAssets.map(c => {
    const s = cryptoAssetStats(c.symbol);
    return {
      symbol: c.symbol, name: c.name, currentPriceEUR: c.currentPriceEUR, currentPriceUSD: c.currentPriceUSD,
      manualPrice: c.manualPrice, manualPriceCurrency: c.manualPriceCurrency,
      quantity: s.quantity, avgPriceEUR: s.blendedAvgPriceEUR, avgPriceUSD: s.blendedAvgPriceUSD, valueEUR: s.marketValueEUR, unrealizedPLEUR: s.plEUR, unrealizedPLPct: s.plPct,
      holdings: c.mode === 'snapshot'
        ? (c.snapshots || []).map(r => ({ broker: r.broker, quantity: r.quantity, price: r.price, currency: r.currency }))
        : lotsFor(c.symbol).map(l => ({ broker: l.broker, date: l.date, quantity: l.quantity, amountPaid: l.amountPaid, currency: l.currency })),
    };
  });
  return { exportedAt: new Date().toISOString(), eurUsdRate: data.settings.eurUsdRate, stocksAndOtherAssets, crypto };
}
function exportAssetsJson() {
  const blob = new Blob([JSON.stringify(fullAssetDatabaseJson(), null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = 'trackr-assets.json'; a.click();
  URL.revokeObjectURL(url);
}
function exportAssetListCsv() {
  downloadCSV('trackr-asset-prices.csv', ['ticker', 'name', 'type', 'price', 'currency'],
    allPriceableHoldings().map(h => [h.ticker, h.name, h.assetType, h.manualPrice != null ? h.manualPrice : h.livePrice, h.currency]));
}
function importAssetListCsv(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    const lines = String(reader.result).split(/\r?\n/).filter(Boolean);
    const header = lines[0].split(',').map(h => h.trim().toLowerCase());
    const tickerIdx = header.indexOf('ticker'), priceIdx = header.indexOf('price');
    if (tickerIdx === -1 || priceIdx === -1) { alert('CSV must have "ticker" and "price" columns.'); return; }
    let updated = 0;
    lines.slice(1).forEach(line => {
      const cols = line.split(',');
      const ticker = (cols[tickerIdx] || '').trim();
      const price = parseFloat(cols[priceIdx]);
      if (!ticker || isNaN(price)) return;
      allPriceableHoldings().filter(h => h.ticker === ticker).forEach(h => { h.setManual(price); updated++; });
    });
    save(); render();
    alert(`Updated ${updated} holding(s) from CSV.`);
  };
  reader.readAsText(file);
}
/* Same round-trip as the CSV pair above, but as a genuine polished .xls (see
   exportBudgetTransactionsExcel) — the "New Price" column is left deliberately blank per row
   and highlighted orange (the "PriceInput" style) instead of pre-filling the current price for
   in-place editing, so it reads as a clear fill-in-the-blank template rather than a data dump. */
function exportAssetPricesExcel() {
  const columns = [
    { header: 'Ticker', width: 90 },
    { header: 'Name', width: 190 },
    { header: 'Type', width: 110 },
    { header: 'Currency', width: 70 },
    { header: 'Current Price', width: 110, type: 'Number' },
    { header: 'New Price (fill in)', width: 140, style: 'PriceInput' },
  ];
  const rows = allPriceableHoldings().map(h => [h.ticker, h.name, h.assetType, h.currency, h.manualPrice != null ? h.manualPrice : (h.livePrice != null ? h.livePrice : ''), '']);
  downloadExcelXml('trackr-asset-prices.xls', 'Prices', columns, rows);
}
/* Reads back the exact plain-XML SpreadsheetML this app generates (readAsText — no ZIP/OOXML
   parsing needed, since this legacy "XML Spreadsheet 2003" format round-trips as plain text as
   long as Excel is told to "Keep Current Format" on save rather than converting to .xlsx).
   Cells are read by their ss:Index when present (Excel renumbers cells with gaps using this
   attribute instead of emitting empty <Cell> placeholders) so a re-saved file still lines up
   correctly even if formatting/whitespace changed around it. */
function importAssetPricesExcel(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    const text = String(reader.result);
    const doc = new DOMParser().parseFromString(text, 'application/xml');
    if (doc.querySelector('parsererror')) {
      alert('Couldn\'t read this as a Trackr Excel export. If Excel asked to convert the format when you saved, choose "Keep Current Format" — or use the CSV import instead.');
      return;
    }
    const ns = 'urn:schemas-microsoft-com:office:spreadsheet';
    const rowEls = Array.from(doc.getElementsByTagNameNS(ns, 'Row'));
    if (rowEls.length < 2) { alert('No rows found in this file.'); return; }
    const rowCellsByIndex = row => {
      const out = {};
      let nextIdx = 1;
      Array.from(row.getElementsByTagNameNS(ns, 'Cell')).forEach(cell => {
        const idxAttr = cell.getAttribute('ss:Index') || cell.getAttributeNS(ns, 'Index');
        const idx = idxAttr ? parseInt(idxAttr, 10) : nextIdx;
        const dataEl = cell.getElementsByTagNameNS(ns, 'Data')[0];
        out[idx] = dataEl ? dataEl.textContent : '';
        nextIdx = idx + 1;
      });
      return out;
    };
    let updated = 0;
    rowEls.slice(1).forEach(row => {
      const cells = rowCellsByIndex(row);
      const ticker = (cells[1] || '').trim();
      const newPriceRaw = (cells[6] || '').trim();
      if (!ticker || newPriceRaw === '') return;
      const price = parseFloat(newPriceRaw);
      if (isNaN(price)) return;
      allPriceableHoldings().filter(h => h.ticker === ticker).forEach(h => { h.setManual(price); updated++; });
    });
    save(); render();
    alert(`Updated ${updated} holding(s) from Excel.`);
  };
  reader.readAsText(file);
}

function settingsAboutHtml() {
  const bytes = new Blob([JSON.stringify(data)]).size;
  return `
    <table class="data-table" tabindex="0">
      <tbody>
        <tr><td style="opacity:.6;">Version</td><td style="text-align:right;">1.0.0</td></tr>
        <tr><td style="opacity:.6;">Application</td><td style="text-align:right;font-weight:700;">Trackr</td></tr>
        <tr><td style="opacity:.6;">Stored data</td><td style="text-align:right;">${(bytes / 1024).toFixed(1)} KB · ${data.accounts.length} accounts · ${data.budgetTransactions.length} transactions · ${data.assets.length} assets · ${data.cryptoAssets.length} crypto</td></tr>
      </tbody>
    </table>`;
}
/* One-time SQL the user runs in their own Supabase project's SQL editor. The table itself is
   never exposed directly (no policy grants it any access at all) — only these two functions
   are, and only to the row whose id is the SHA-256 hash of the caller's secret, so knowing the
   project URL + anon key alone (both visible in this device's browser storage, same exposure
   as the old GitHub token) isn't enough to read or overwrite anything without also knowing the
   secret. The raw secret itself is never stored, only its hash. */
const SUPABASE_SETUP_SQL = `-- Safe to run on a fresh project or re-run on an existing one — every
-- statement below is idempotent (CREATE ... IF NOT EXISTS, or DROP ... IF
-- EXISTS immediately before CREATE).
create extension if not exists pgcrypto;

create table if not exists trackr_data (
  id text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

alter table trackr_data enable row level security;

-- get_trackr_data also returns the row's own updated_at now (needed by the client to detect a
-- conflicting write from another device) — dropped and recreated rather than CREATE OR REPLACE
-- for an unambiguous migration regardless of the previous version's exact shape.
drop function if exists get_trackr_data(text);

create function get_trackr_data(secret text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  result jsonb;
begin
  select jsonb_build_object('data', data, 'updated_at', updated_at)
    into result
    from trackr_data
   where id = encode(digest(secret, 'sha256'), 'hex');
  return result; -- null if nothing stored yet for this secret
end;
$$;

-- set_trackr_data now takes expected_updated_at and refuses to write (returning a conflict
-- marker instead) if the stored row was updated more recently than the caller last saw — this is
-- the actual stale-write guard: it used to be enforced only client-side, which is exactly what
-- let two past data-loss incidents happen. Pass expected_updated_at = null to force an overwrite
-- regardless (the app's "push this device's data, overwrite" action does this).
--
-- Adding a parameter creates a *new* overload rather than replacing the old function, so the old
-- 2-argument version is dropped explicitly below — leaving it in place would let any caller still
-- using it bypass the guard entirely, since it has no expected_updated_at to check at all.
drop function if exists set_trackr_data(text, jsonb);
drop function if exists set_trackr_data(text, jsonb, timestamptz);

create function set_trackr_data(secret text, new_data jsonb, expected_updated_at timestamptz default null)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  row_id text := encode(digest(secret, 'sha256'), 'hex');
  current_row trackr_data;
  new_updated_at timestamptz := now();
begin
  select * into current_row from trackr_data where id = row_id;

  if expected_updated_at is not null and current_row.updated_at is not null
     and current_row.updated_at > expected_updated_at then
    return jsonb_build_object(
      'ok', false,
      'conflict', true,
      'server_updated_at', current_row.updated_at,
      'server_data', current_row.data
    );
  end if;

  insert into trackr_data (id, data, updated_at)
  values (row_id, new_data, new_updated_at)
  on conflict (id) do update set data = excluded.data, updated_at = excluded.updated_at;

  return jsonb_build_object('ok', true, 'updated_at', new_updated_at);
end;
$$;

-- When the stored row last changed, nothing else: the app asks this every few seconds instead of
-- downloading the whole document (added 5 Dec 2026; the app works without it, just heavier).
create or replace function get_trackr_updated_at(secret text)
returns timestamptz
language sql
security definer
set search_path = public, extensions
as $$
  select updated_at from trackr_data where id = encode(digest(secret, 'sha256'), 'hex');
$$;

grant execute on function get_trackr_data(text) to anon;
grant execute on function set_trackr_data(text, jsonb, timestamptz) to anon;
grant execute on function get_trackr_updated_at(text) to anon;

-- Live prices by ISIN (Lang & Schwarz Exchange, in EUR). Browsers can't ask the exchange
-- directly, so the database asks it for the app. Only answers a caller that knows a valid
-- secret, so it can't be used by anyone else. One ISIN failing never blocks the others.
create extension if not exists http with schema extensions;

create or replace function get_isin_quotes(secret text, isins text[])
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  result jsonb := '{}'::jsonb;
  code text;
  found jsonb;
  chart jsonb;
  iid text;
  pts jsonb;
  last_pt jsonb;
  price numeric;
begin
  if not exists (select 1 from trackr_data where id = encode(digest(secret, 'sha256'), 'hex')) then
    return result;
  end if;
  begin
    perform http_set_curlopt('CURLOPT_TIMEOUT_MS', '8000');
  exception when others then null;
  end;
  foreach code in array coalesce(isins, '{}'::text[]) loop
    begin
      code := upper(trim(code));
      continue when code !~ '^[A-Z]{2}[A-Z0-9]{9}[0-9]$';
      select content::jsonb into found
        from http_get('https://www.ls-tc.de/_rpc/json/.lstc/instrument/search/main?q=' || code || '&localeId=2');
      iid := found->0->>'instrumentId';
      continue when iid is null;
      select content::jsonb into chart
        from http_get('https://www.ls-tc.de/_rpc/json/instrument/chart/dataForInstrument?instrumentId=' || iid);
      pts := chart->'series'->'intraday'->'data';
      last_pt := case when jsonb_typeof(pts) = 'array' and jsonb_array_length(pts) > 0
                      then pts->(jsonb_array_length(pts) - 1) end;
      price := coalesce((last_pt->>1)::numeric, (chart->'info'->'plotlines'->0->>'value')::numeric);
      continue when price is null;
      result := result || jsonb_build_object(code, jsonb_build_object(
        'price', price, 'currency', 'EUR', 'venue', 'Lang & Schwarz',
        'name', found->0->>'displayname',
        'at', case when last_pt is not null then to_timestamp((last_pt->>0)::numeric / 1000) else now() end));
    exception when others then
      null;
    end;
  end loop;
  return result;
end;
$$;

grant execute on function get_isin_quotes(text, text[]) to anon;

-- Daily copies of your data (the last 30 days), so any recent day can be restored from
-- Settings → Backup & Restore. Same protection as above: only reachable with your secret.
create table if not exists trackr_backups (
  id text not null,
  day date not null,
  data jsonb not null,
  saved_at timestamptz not null default now(),
  primary key (id, day)
);
alter table trackr_backups enable row level security;

create or replace function save_trackr_backup(secret text, p_day date, new_data jsonb)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  row_id text := encode(digest(secret, 'sha256'), 'hex');
begin
  if not exists (select 1 from trackr_data where id = row_id) then
    return;
  end if;
  insert into trackr_backups (id, day, data, saved_at) values (row_id, p_day, new_data, now())
  on conflict (id, day) do update set data = excluded.data, saved_at = excluded.saved_at;
  delete from trackr_backups where id = row_id and day < current_date - 30;
end;
$$;

create or replace function list_trackr_backups(secret text)
returns jsonb
language sql
security definer
set search_path = public, extensions
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
           'day', b.day, 'saved_at', b.saved_at,
           'accounts', coalesce(jsonb_array_length(b.data->'accounts'), 0),
           'transactions', coalesce(jsonb_array_length(b.data->'budgetTransactions'), 0))
         order by b.day desc), '[]'::jsonb)
    from trackr_backups b
   where b.id = encode(digest(secret, 'sha256'), 'hex');
$$;

create or replace function get_trackr_backup(secret text, p_day date)
returns jsonb
language sql
security definer
set search_path = public, extensions
as $$
  select b.data from trackr_backups b
   where b.id = encode(digest(secret, 'sha256'), 'hex') and b.day = p_day;
$$;

grant execute on function save_trackr_backup(text, date, jsonb) to anon;
grant execute on function list_trackr_backups(text) to anon;
grant execute on function get_trackr_backup(text, date) to anon;

-- Photos of your goals, kept apart from your data so the data stays small and quick to sync.
-- One row per photo; same protection as above: only reachable with your secret.
create table if not exists trackr_images (
  id text primary key,
  owner text not null,
  data text not null,
  saved_at timestamptz not null default now()
);
alter table trackr_images enable row level security;

create or replace function set_trackr_image(secret text, p_id text, p_data text)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  owner_id text := encode(digest(secret, 'sha256'), 'hex');
begin
  if not exists (select 1 from trackr_data where id = owner_id) then
    return;
  end if;
  if length(p_data) > 4000000 then
    raise exception 'photo too large';
  end if;
  insert into trackr_images (id, owner, data, saved_at) values (owner_id || ':' || p_id, owner_id, p_data, now())
  on conflict (id) do update set data = excluded.data, saved_at = excluded.saved_at;
end;
$$;

create or replace function get_trackr_image(secret text, p_id text)
returns text
language sql
security definer
set search_path = public, extensions
as $$
  select i.data from trackr_images i
   where i.id = encode(digest(secret, 'sha256'), 'hex') || ':' || p_id;
$$;

create or replace function delete_trackr_image(secret text, p_id text)
returns void
language sql
security definer
set search_path = public, extensions
as $$
  delete from trackr_images where id = encode(digest(secret, 'sha256'), 'hex') || ':' || p_id;
$$;

grant execute on function set_trackr_image(text, text, text) to anon;
grant execute on function get_trackr_image(text, text) to anon;
grant execute on function delete_trackr_image(text, text) to anon;`;
function toggleSupabaseSetupSql() { ui.supabaseSetupSqlOpen = !ui.supabaseSetupSqlOpen; render(); }
function toggleSupabaseManualSetup() { ui.supabaseManualOpen = !ui.supabaseManualOpen; render(); }
/* The setup code is the three connection values (project URL, anon key, secret) packed into one
   line of text, so a second device is linked by copying once and pasting once instead of typing
   three long values without a single typo — a mistyped secret doesn't fail, it silently syncs to
   a different, empty row, which looks exactly like "sync doesn't work". It grants full access to
   the synced data, so it's only ever shown on request. */
const SUPABASE_SETUP_CODE_PREFIX = 'trackr-sync:';
function supabaseSetupCode(cfg) {
  const json = JSON.stringify({ u: cfg.url, k: cfg.anonKey, s: cfg.secret });
  return SUPABASE_SETUP_CODE_PREFIX + btoa(unescape(encodeURIComponent(json)));
}
function parseSupabaseSetupCode(text) {
  try {
    const raw = String(text || '').replace(/\s+/g, '');
    const at = raw.indexOf(SUPABASE_SETUP_CODE_PREFIX);
    if (at < 0) return null;
    const o = safeJsonParse(decodeURIComponent(escape(atob(raw.slice(at + SUPABASE_SETUP_CODE_PREFIX.length)))));
    if (!o || !o.u || !o.k || !o.s) return null;
    return { url: String(o.u).replace(/\/+$/, ''), anonKey: String(o.k), secret: String(o.s) };
  } catch (e) { return null; }
}
function syncConflictBannerHtml() {
  if (!syncState.conflict) return '';
  const unverified = syncState.conflict.reason === 'unverified';
  return `
    <div class="card-nested" style="margin-bottom:16px;border:1px solid var(--light-warn, #E5A94D);">
      <div style="font-weight:700;margin-bottom:6px;">${unverified ? 'Which data do you want to keep?' : 'Both devices were changed'}</div>
      <div style="font-size:12.5px;opacity:.75;margin-bottom:10px;line-height:1.5;">${syncConflictExplanationHtml()}</div>
      <div class="row-flex" style="flex-wrap:wrap;gap:10px;">
        <button class="btn primary" onclick="resolveSyncConflictUseRemote()">Use the cloud's version</button>
        <button class="btn" onclick="resolveSyncConflictKeepLocal()">Keep this device's version</button>
        ${typeof syncMergeButtonHtml === 'function' ? syncMergeButtonHtml('') : ''}
      </div>
    </div>`;
}
/* Each choice replaces the whole other copy, so show what it would lose first. Counted by
   transaction id: an edit made on one side isn't a difference here. */
function syncDifference(local, remote) {
  const ids = d => new Set(((d && d.budgetTransactions) || []).map(t => t.id));
  const here = ids(local), there = ids(remote);
  return { here: here.size, there: there.size, onlyHere: [...here].filter(id => !there.has(id)).length, onlyThere: [...there].filter(id => !here.has(id)).length };
}
const syncTxCount = n => `${n} transaction${n === 1 ? '' : 's'}`;
function syncDifferenceHtml() {
  const c = syncState.conflict;
  if (!c) return '';
  const d = syncDifference(data, c.serverData);
  const localAt = data && data.updatedAt ? timeAgo(data.updatedAt) : 'unknown';
  const remoteAt = c.serverData && c.serverData.updatedAt ? timeAgo(c.serverData.updatedAt) : 'unknown';
  const verdict = !d.onlyHere && !d.onlyThere ? 'Same transactions on both: the difference is elsewhere (balances, pockets, settings…).'
    : !d.onlyThere ? "Keeping this device's data loses no transaction."
    : !d.onlyHere ? "Using the cloud's data loses no transaction."
    : 'Each side has transactions the other lacks, so either choice loses some.';
  return `<span class="sync-diff">This device, changed ${escHtml(localAt)}: ${syncTxCount(d.here)}, ${d.onlyHere} only here.<br>Cloud, changed ${escHtml(remoteAt)}: ${syncTxCount(d.there)}, ${d.onlyThere} only there.<br><strong>${verdict}</strong></span>`;
}
function syncConflictExplanationHtml() {
  const c = syncState.conflict;
  if (!c) return '';
  const intro = c.reason === 'unverified'
    ? 'This device and the cloud (your other device) both hold data, and they are different.'
    : c.reason === 'shrink'
      ? 'This device was about to send a copy with far fewer transactions or accounts than the cloud holds. Nothing has been sent.'
      : 'Changes were made here and on your other device before they could sync. Nothing has been overwritten.';
  return `${intro} ${typeof syncMergeButtonHtml === 'function' && syncMergeButtonHtml() ? 'Keep both to lose no transaction (the newer version of one changed on both), or pick one side: the other is then replaced on both devices.' : 'Pick the one to keep — the other is replaced on both devices.'}<br>${syncDifferenceHtml()}`;
}
/* A short code derived from the project + secret: every device showing the same Sync ID shares
   the same data in the cloud. Different IDs = different "rooms" (e.g. a mistyped secret), which
   looks exactly like "sync doesn't work". Reveals nothing about the secret itself. */
function syncIdOf(cfg) {
  if (!cfg) return '';
  let h = 0x811c9dc5;
  const str = String(cfg.url || '').toLowerCase().replace(/\/+$/, '') + '|' + String(cfg.secret || '');
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(36).toUpperCase().padStart(6, '0').slice(-6).replace(/(...)(...)/, '$1-$2');
}
/* Shown at the top of every page when sync is stuck, so it can't go unnoticed (a dot in the
   sidebar was too easy to miss, and on a phone it's only a dot on Settings). */
function syncGlobalBannerHtml() {
  const cfg = loadSupabaseSyncConfig();
  if (!cfg || ui.page === 'settings') return '';
  if (syncState.conflict) return `
    <div class="sync-banner">
      <div><strong>Sync is paused — choose which data to keep.</strong> ${syncState.conflict.reason === 'unverified' ? 'This device and the cloud have different data.' : syncState.conflict.reason === 'shrink' ? 'This device would remove most of what the cloud holds.' : 'This device and another one were both changed.'} Until you choose, nothing is sent or received.<br>${syncDifferenceHtml()}</div>
      <div class="sync-banner-actions">
        <button class="btn small" onclick="resolveSyncConflictKeepLocal()">Keep this device's data</button>
        <button class="btn small" onclick="resolveSyncConflictUseRemote()">Use the cloud's data</button>
        ${typeof syncMergeButtonHtml === 'function' ? syncMergeButtonHtml('small') : ''}
      </div>
    </div>`;
  if (syncStatusState() === 'warning' && (syncIsPending() || syncState.consecutiveFailures >= SYNC_WARN_AFTER_FAILURES)) return `
    <div class="sync-banner">
      <div><strong>Sync isn't working on this device.</strong> ${syncIsPending() ? 'Your changes are saved here but not sent yet.' : ''} ${escHtml(syncState.lastError ? supabaseSyncErrorMessage(syncState.lastError, 'sync') : '')}</div>
      <div class="sync-banner-actions"><button class="btn small primary" onclick="manualSyncNow()">Try again</button><button class="btn small" onclick="goPage('settings');ui.settingsOpenSections={supabasesync:true};render();">Details</button></div>
    </div>`;
  return '';
}
function settingsSupabaseSyncHtml() {
  const cfg = loadSupabaseSyncConfig();
  const manualFieldsHtml = `
      <div class="form-grid" style="margin:12px 0;">
        <label class="field span-2"><span class="label-text">Project URL</span><input id="sb-url" placeholder="https://xxxxxxxxxxxx.supabase.co" autocapitalize="off" autocorrect="off" spellcheck="false"></label>
        <label class="field span-2"><span class="label-text">Anon public key</span><input id="sb-anon-key" type="password" placeholder="eyJhbGciOi…"></label>
        <label class="field span-2"><span class="label-text">Your secret code <button type="button" class="link-btn" onclick="const f=document.getElementById('sb-secret');f.value=makeSyncSecret();f.type='text';">Make one</button></span><input id="sb-secret" type="password" autocomplete="new-password" placeholder="A long, private code only you know"></label>
      </div>
      <button class="btn primary" onclick="connectSupabaseSync('manual')">Connect</button>`;
  const state = syncStatusState();
  const statusLine = syncState.conflict ? 'Waiting for your choice above'
    : syncIsPending() ? (syncState.lastError ? "Changes saved on this device — they'll be sent as soon as the connection is back" : 'Sending changes…')
    : state === 'warning' ? "Can't reach the cloud right now — retrying automatically"
    : syncState.lastSuccessAt ? `Up to date · checked ${timeAgo(syncState.lastSuccessAt)}` : 'Checking…';
  return `
    <div style="opacity:.65;font-size:13px;margin-bottom:12px;">
      Keeps your data identical on all your devices (e.g. this Mac and your iPhone). Changes are sent as soon as you make them and picked up on the other device within a few seconds, or the moment you reopen the app.
    </div>
    <div class="card-nested" style="margin-bottom:16px;font-size:12.5px;line-height:1.55;">
      <strong>Good to know:</strong> Trackr opened in Safari and Trackr added to the Home Screen (iPhone) or the Dock (Mac) keep <em>separate</em> data, like two different devices. Each one has to be connected once. Check that every one of them shows the same Sync ID below.
    </div>
    ${cfg ? `
      ${syncConflictBannerHtml()}
      <div class="card-nested" style="margin-bottom:16px;">
        <div class="row-flex">
          <div style="min-width:0;">
            <div style="font-weight:700;">Sync is on</div>
            <div style="font-size:12.5px;opacity:.6;margin-top:2px;">${escHtml(statusLine)}</div>
          </div>
          <button class="btn small primary" onclick="manualSyncNow()">Sync now</button>
        </div>
        <div class="sync-facts">
          <div><span>Sync ID</span><strong>${escHtml(syncIdOf(cfg))}</strong></div>
          <div><span>Last sent from here</span><strong>${cfg.lastSentAt ? escHtml(timeAgo(cfg.lastSentAt)) : '—'}</strong></div>
          <div><span>Last received here</span><strong>${cfg.lastReceivedAt ? escHtml(timeAgo(cfg.lastReceivedAt)) : '—'}</strong></div>
          <div><span>Changes waiting to be sent</span><strong>${syncIsPending() ? 'yes' : 'no'}</strong></div>
        </div>
        <div style="font-size:11.5px;opacity:.6;margin-top:8px;line-height:1.5;">The <strong>Sync ID</strong> must be the same on every device. If one shows a different ID, it's connected to a different place: on that device tap Disconnect, then paste the setup code from a device that has your real data.</div>
      </div>
      <div class="card-nested" style="margin-bottom:16px;">
        <div style="font-weight:700;margin-bottom:6px;">Add another device</div>
        <ol style="font-size:12.5px;opacity:.75;margin:0 0 12px;padding-left:18px;line-height:1.6;">
          <li>Tap <strong>Copy setup code</strong> here.</li>
          <li>Send it to your other device (AirDrop, Notes, a message to yourself).</li>
          <li>On that device open Trackr → <strong>Settings → Supabase Sync</strong>, paste it, tap <strong>Connect</strong>.</li>
        </ol>
        <button class="btn small" onclick="copySupabaseSetupCode()">Copy setup code</button>
        ${ui.supabaseShowCode ? `<textarea readonly onclick="this.select()" style="width:100%;margin-top:10px;font-size:11px;min-height:70px;word-break:break-all;">${escHtml(supabaseSetupCode(cfg))}</textarea>` : ''}
        <div style="font-size:11.5px;opacity:.65;margin-top:8px;">Keep this code private — like a password, it gives access to your data.</div>
      </div>
      ${syncState.legacy ? `
      <div class="card-nested" style="margin-bottom:16px;">
        <div style="font-weight:700;margin-bottom:6px;">Optional: update your Supabase setup</div>
        <div style="font-size:12.5px;opacity:.75;line-height:1.5;margin-bottom:8px;">Sync works, but your Supabase project still has the first version of the setup script. Running the current one (Supabase → SQL Editor → paste → Run) adds an extra safety check on the server. Your data is not touched.</div>
        <button type="button" class="btn small" onclick="toggleSupabaseSetupSql()">${ui.supabaseSetupSqlOpen ? 'Hide' : 'Show'} setup SQL</button>
        ${ui.supabaseSetupSqlOpen ? `<pre style="font-size:10.5px;background:var(--dark-card-2);padding:10px;border-radius:var(--radius-sm);overflow:auto;margin-top:8px;white-space:pre-wrap;user-select:all;">${escHtml(SUPABASE_SETUP_SQL)}</pre>` : ''}
      </div>` : ''}
      ${typeof photoSettingsHtml === 'function' ? photoSettingsHtml() : ''}
      <div class="card-nested" style="margin-bottom:16px;">
        <div style="font-size:12px;opacity:.6;">Connected to ${escHtml(cfg.url)}</div>
        <div class="row-flex" style="flex-wrap:wrap;gap:10px;margin-top:10px;justify-content:flex-start;">
          <button class="btn small" onclick="pushSupabaseSyncOverwrite()">Replace the cloud with this device's data</button>
          <button class="btn small" onclick="disconnectSupabaseSync()">Disconnect</button>
        </div>
      </div>
    ` : `
      <div class="card-nested" style="margin-bottom:16px;">
        <div style="font-weight:700;margin-bottom:6px;">Already using sync on another device?</div>
        <div style="font-size:12.5px;opacity:.75;margin-bottom:10px;line-height:1.5;">On that device: <strong>Settings → Supabase Sync → Copy setup code</strong>. Paste it here.</div>
        <textarea id="sb-code" placeholder="trackr-sync:…" autocapitalize="off" autocorrect="off" spellcheck="false" style="width:100%;font-size:12px;min-height:70px;word-break:break-all;margin-bottom:10px;"></textarea>
        <button class="btn primary" onclick="connectSupabaseSync('code')">Connect</button>
      </div>
      <div class="card-nested" style="margin-bottom:16px;">
        <div class="row-flex">
          <div style="font-weight:700;">First device — set up from scratch</div>
          <button type="button" class="btn small" onclick="toggleSupabaseManualSetup()">${ui.supabaseManualOpen ? 'Hide' : 'Show'}</button>
        </div>
        ${ui.supabaseManualOpen ? `
        <ol style="font-size:12.5px;opacity:.75;margin:12px 0;padding-left:18px;line-height:1.6;">
          <li>Create a free project at <strong>supabase.com</strong>.</li>
          <li>Open the <strong>SQL Editor</strong> (left sidebar) and run the setup script below — once.</li>
          <li>Go to <strong>Project Settings → API</strong>, copy the <strong>Project URL</strong> and the <strong>anon public</strong> key.</li>
          <li>Pick your own secret code (like a password — the longer and more random, the better).</li>
        </ol>
        <button type="button" class="btn small" onclick="toggleSupabaseSetupSql()">${ui.supabaseSetupSqlOpen ? 'Hide' : 'Show'} setup SQL</button>
        ${ui.supabaseSetupSqlOpen ? `<pre style="font-size:10.5px;background:var(--dark-card-2);padding:10px;border-radius:var(--radius-sm);overflow:auto;margin-top:8px;white-space:pre-wrap;user-select:all;">${escHtml(SUPABASE_SETUP_SQL)}</pre>` : ''}
        ${manualFieldsHtml}` : ''}
      </div>
    `}
    <div id="sb-sync-status" style="margin-top:10px;font-size:12.5px;"></div>`;
}
function setSupabaseSyncStatusText(text) {
  const el = document.getElementById('sb-sync-status');
  if (el) el.textContent = text;
}
/* Turns a thrown supabaseRpc error into a message that tells you what's actually wrong instead
   of one generic "couldn't connect" — distinguishes bad key, missing function/wrong URL, missing
   grants, and plain network failure, and always includes the HTTP status so a real problem can
   be diagnosed from the Settings screen alone, without needing curl. */
function supabaseSyncErrorMessage(e, action) {
  action = action || 'connect';
  if (e && e.kind === 'network') return "Couldn't reach Supabase — check the project URL and your internet connection.";
  if (e && e.status === 401) return `Couldn't ${action} — anon key rejected (401 Unauthorized). Double-check you copied the anon public key correctly.`;
  if (e && e.status === 403) return `Couldn't ${action} — permission denied (403). Make sure the setup SQL's GRANT EXECUTE statements ran.`;
  if (e && e.status === 404) return `Couldn't ${action} — endpoint not found (404). Check the project URL, and that you ran the setup SQL (get_trackr_data/set_trackr_data must exist).`;
  if (e && e.status) return `Couldn't ${action} — Supabase returned an error (${e.status}). ${(e.message || '').slice(0, 200)}`.trim();
  return `Couldn't ${action} — check the project URL, anon key, and that you ran the setup SQL, then try again.`;
}
/* Whether this device holds anything of its own worth protecting — a brand-new device with
   nothing entered just takes the cloud's data without being asked a question it can't answer. */
function syncLocalHasContent() {
  return ['accounts', 'budgetTransactions', 'brokers', 'assets', 'cryptoAssets', 'cryptoLots', 'assetEntries', 'investmentTransactions', 'positions', 'trades', 'cryptoExchangeCash']
    .some(k => Array.isArray(data[k]) && data[k].length > 0);
}
/* One Connect for every case: cloud empty → this device's data is sent up; this device empty →
   the cloud's data comes down; both have (different) data → you're asked which to keep. */
async function connectSupabaseSync(mode) {
  let creds;
  if (mode === 'code') {
    const field = document.getElementById('sb-code');
    creds = parseSupabaseSetupCode(field && field.value);
    if (!creds) { setSupabaseSyncStatusText("That doesn't look like a setup code — copy it again from the other device (it starts with “trackr-sync:”)."); return; }
  } else {
    const val = id => { const el = document.getElementById(id); return el ? el.value.trim() : ''; };
    creds = { url: val('sb-url').replace(/\/+$/, ''), anonKey: val('sb-anon-key'), secret: val('sb-secret') };
    if (!creds.url || !creds.anonKey || !creds.secret) { setSupabaseSyncStatusText('Fill in all three fields.'); return; }
  }
  // Security (6 Dec 2026): only an https address, and a secret long enough not to be guessed.
  if (!syncUrlOk(creds.url)) { setSupabaseSyncStatusText('The project URL must start with https:// (like https://abcd.supabase.co), so your secret never travels in clear.'); return; }
  if (creds.secret.length < 12 && !confirm(`This secret code is only ${creds.secret.length} characters.\n\nYour secret is the only lock on your data in the cloud: anyone who guesses it can read it. A long one (Make one gives 32 random characters) can't be guessed.\n\nUse this short one anyway?`)) return;
  syncState.conflict = null;
  syncState.legacy = null;
  saveSupabaseSyncConfig({ url: creds.url, anonKey: creds.anonKey, secret: creds.secret, lastSeenUpdatedAt: null, pending: syncLocalHasContent() });
  setSupabaseSyncStatusText('Connecting…');
  try {
    await syncNow({ throwErrors: true });
    startSyncPolling();
    render();
    setSupabaseSyncStatusText(syncState.conflict ? 'Connected — one choice to make above.' : 'Connected. This device is now in sync.');
  } catch (e) {
    clearSupabaseSyncConfig();
    render();
    setSupabaseSyncStatusText(supabaseSyncErrorMessage(e, 'connect'));
  }
}
async function manualSyncNow() {
  setSupabaseSyncStatusText('Syncing…');
  await syncNow();
  render();
  setSupabaseSyncStatusText(syncState.conflict ? 'One choice to make above.'
    : syncState.lastError ? supabaseSyncErrorMessage(syncState.lastError, 'sync')
    : 'Up to date.');
}
async function copySupabaseSetupCode() {
  const cfg = loadSupabaseSyncConfig();
  if (!cfg) return;
  ui.supabaseShowCode = true;
  let copied = false;
  try { await navigator.clipboard.writeText(supabaseSetupCode(cfg)); copied = true; } catch (e) {}
  render();
  setSupabaseSyncStatusText(copied ? 'Setup code copied — paste it on your other device.' : 'Select the code above and copy it, then paste it on your other device.');
}
/* This device's data becomes the one true version: used by "Keep this device's version" when
   both devices changed, and by the explicit "Replace the cloud" button. */
async function syncForceLocal() {
  data.updatedAt = new Date().toISOString();
  recordHistorySnapshot();
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  const seq = syncEditSeq;
  const result = await supabasePushRow(data, null);
  syncUpdateConfig({ lastSeenUpdatedAt: result.updated_at, pending: syncEditSeq !== seq });
  syncState.conflict = null;
}
async function pushSupabaseSyncOverwrite() {
  if (!confirm("Replace what's in the cloud with this device's data? Your other devices will switch to this version.")) return;
  setSupabaseSyncStatusText('Sending…');
  try {
    await syncForceLocal();
    render();
    setSupabaseSyncStatusText("Done — the cloud now has this device's data.");
  } catch (e) {
    setSupabaseSyncStatusText(supabaseSyncErrorMessage(e, 'push'));
  }
}
function syncConfirmChoice(keepLocal) {
  const d = syncDifference(data, syncState.conflict.serverData);
  const lost = keepLocal ? d.onlyThere : d.onlyHere;
  const other = keepLocal ? 'the cloud' : 'this device';
  return confirm(`${keepLocal ? "Keep this device's data" : "Use the cloud's data"}?\n\n${lost ? `${syncTxCount(lost)} found only in ${other} will disappear from all your devices.` : 'No transaction disappears.'} Any other change in ${other} is replaced too.\n\nA copy of what's replaced goes to Settings → Backup & Restore → Restore points.`);
}
async function syncKeepCopy(doc, label) {
  await safetyPut({ key: 'before:' + Date.now(), kind: 'before-restore', day: todayYmd(), savedAt: new Date().toISOString(), summary: safetySummary(doc), json: JSON.stringify(doc), label });
  ui.restoreLoaded = false;
}
async function resolveSyncConflictKeepLocal() {
  const c = syncState.conflict;
  if (!c || !syncConfirmChoice(true)) return;
  await syncKeepCopy(c.serverData, 'The cloud, before keeping this device');
  setSupabaseSyncStatusText('Sending…');
  try {
    await syncForceLocal();
    render();
  } catch (e) {
    render();
    setSupabaseSyncStatusText(supabaseSyncErrorMessage(e, 'push'));
  }
}
async function resolveSyncConflictUseRemote() {
  const c = syncState.conflict;
  if (!c || !syncConfirmChoice(false)) return;
  await syncKeepCopy(data, 'This device, before using the cloud');
  syncState.conflict = null;
  syncAdoptRemote({ data: c.serverData, updated_at: c.serverUpdatedAt });
}
function disconnectSupabaseSync() {
  clearSupabaseSyncConfig();
  if (syncPollTimer) { clearInterval(syncPollTimer); syncPollTimer = null; }
  syncState.conflict = null;
  ui.supabaseShowCode = false;
  render();
}

const SYNC_WARN_AFTER_FAILURES = 3;
const SYNC_WARN_AFTER_STALE_MS = 3 * 60 * 1000; // "a few minutes"
/* null = sync isn't configured at all, so the indicator shows nothing rather than nagging users
   who never set it up. 'conflict' takes priority over everything else — it needs a decision, not
   just awareness. 'warning' covers both "hasn't reached Supabase in a while" and "several failed
   attempts in a row", since either one means the visible sync status can no longer be trusted at
   face value. 'ok' is the calm, default state. */
function syncStatusState() {
  if (!loadSupabaseSyncConfig()) return null;
  if (syncState.conflict) return 'conflict';
  // Before the very first attempt has come back (the app now shows your data before syncing),
  // there is nothing to warn about yet.
  const stale = syncState.lastSuccessAt ? (Date.now() - new Date(syncState.lastSuccessAt).getTime()) > SYNC_WARN_AFTER_STALE_MS : syncState.consecutiveFailures > 0;
  const failing = syncState.consecutiveFailures >= SYNC_WARN_AFTER_FAILURES;
  return (stale || failing) ? 'warning' : 'ok';
}
/* Persistent, always-on-screen (sidebar, every page) rather than tucked into Settings — a sync
   failure silently going unnoticed for weeks is exactly the incident this exists to prevent. Reads
   as a small muted dot+label when everything's fine; only gets visually louder for states that
   actually need attention. Clicking it always opens the same detail/resolution modal. */
function syncStatusIndicatorHtml() {
  const state = syncStatusState();
  if (!state) return `
    <button class="sync-indicator-sidebar" onclick="goPage('settings');ui.settingsOpenSections={supabasesync:true};render();" title="This copy of Trackr isn't connected to sync — its data stays here only" style="display:flex;align-items:center;gap:7px;width:100%;background:transparent;border:none;padding:6px 4px;margin-bottom:2px;cursor:pointer;font-family:inherit;font-size:11.5px;opacity:.65;color:inherit;text-align:left;">
      <span class="sync-dot" data-s="off"></span>
      <span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">Sync off — this device only</span>
    </button>`;
  const label = state === 'conflict' ? 'Sync needs attention'
    : state === 'warning' ? (syncIsPending() ? 'Not sent yet — retrying' : syncState.lastSuccessAt ? `Sync issue — synced ${timeAgo(syncState.lastSuccessAt)}` : 'Sync issue — not synced yet')
    : syncIsPending() ? 'Sending changes…'
    : syncState.lastSuccessAt ? `Synced ${timeAgo(syncState.lastSuccessAt)}` : 'Syncing…';
  const dotColor = state === 'ok' ? 'var(--accent-2, #34C77B)' : '#E8963C';
  return `
    <button class="sync-indicator-sidebar" onclick="openSyncStatusModal()" style="display:flex;align-items:center;gap:7px;width:100%;background:transparent;border:none;padding:6px 4px;margin-bottom:2px;cursor:pointer;font-family:inherit;font-size:11.5px;opacity:${state === 'ok' ? '.55' : '1'};color:inherit;text-align:left;">
      <span class="sync-dot" data-s="${state !== 'ok' ? state : syncIsPending() || !syncState.lastSuccessAt ? 'pending' : 'ok'}"></span>
      <span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escHtml(label)}</span>
    </button>`;
}
/* The above indicator lives in the sidebar footer, which becomes a fixed bottom tab bar on
   phones (see styles.css's max-width:640px block) with no room for text — it would overflow off
   the edge of the screen (verified: it does). This is the phone-width fallback: a small badge
   dot on the Settings nav icon, independently clickable so a tap opens sync status directly.
   Only rendered for states that need attention — like the sidebar version, a healthy sync shows
   nothing extra here either. */
function navSyncBadgeHtml() {
  const state = syncStatusState();
  if (!state || state === 'ok') return '';
  const dotColor = state === 'conflict' ? '#E5484D' : '#E8963C';
  // A <button> can't validly contain another <button> — nesting one here (this sits inside the
  // Settings nav-item's own <button>) made the browser auto-close the outer button early,
  // knocking its label out of the flex/font-size rules scoped to it entirely (this is exactly
  // what caused the broken oversized "Settings" text found while checking the phone layout).
  // Purely visual span instead — see settingsNavItemOnClick() for how the tap itself is handled.
  return `<span class="nav-sync-badge" data-s="${state}" style="background:${dotColor};" aria-hidden="true"></span>`;
}
/* The Settings nav item's own tap target doubles as the sync-issue entry point on phones, where
   there's no room for the sidebar's separate text indicator (see .sync-indicator-sidebar's
   max-width:640px rule) — opens sync status directly instead of just navigating to the page, so
   it's still one tap to the same detail/resolution modal the desktop indicator gives you. */
function settingsNavItemOnClick() {
  const state = syncStatusState();
  return (state && state !== 'ok') ? 'openSyncStatusModal()' : "goPage('settings')";
}
function openSyncStatusModal() { ui.modal = { type: 'syncStatus' }; render(); }
window.__modalRenderers.syncStatus = function () {
  const state = syncStatusState();
  if (state === 'conflict') {
    const unverified = syncState.conflict.reason === 'unverified';
    return `
      <div class="modal-head"><div class="modal-title">${unverified ? 'Which data do you want to keep?' : 'Both devices were changed'}</div><button class="close-x" aria-label="Close" onclick="closeModal()">✕</button></div>
      <div style="font-size:13px;opacity:.75;line-height:1.6;margin-bottom:16px;">${syncConflictExplanationHtml()}</div>
      <div class="row-flex" style="flex-wrap:wrap;gap:10px;">
        <button class="btn primary" onclick="closeModal();resolveSyncConflictUseRemote();">Use the cloud's version</button>
        <button class="btn" onclick="closeModal();resolveSyncConflictKeepLocal();">Keep this device's version</button>
        ${typeof syncMergeButtonHtml === 'function' ? syncMergeButtonHtml('', 'closeModal();') : ''}
      </div>`;
  }
  const errorHtml = syncState.lastError ? `
    <div class="card-nested" style="margin-top:12px;font-size:12px;">
      <div style="font-weight:700;margin-bottom:4px;">Last error${syncState.lastError.status ? ` (HTTP ${syncState.lastError.status})` : ''}</div>
      <div style="opacity:.7;">${escHtml(syncState.lastError.message || 'Unknown error')}</div>
    </div>` : '';
  return `
    <div class="modal-head"><div class="modal-title">${state === 'warning' ? 'Sync issue' : 'Sync status'}</div><button class="close-x" aria-label="Close" onclick="closeModal()">✕</button></div>
    <div style="font-size:13px;opacity:.75;line-height:1.6;">
      Last successful sync: ${escHtml(syncState.lastSuccessAt ? timeAgo(syncState.lastSuccessAt) : 'never')}${syncState.consecutiveFailures ? ` · ${syncState.consecutiveFailures} failed attempt${syncState.consecutiveFailures === 1 ? '' : 's'} in a row` : ''}
    </div>
    ${errorHtml}
    ${syncIsPending() ? '<div style="font-size:13px;opacity:.75;line-height:1.6;margin-top:8px;">Your latest changes are saved on this device and will be sent automatically.</div>' : ''}
    <div class="modal-actions"><button class="btn ghost" onclick="closeModal()">Close</button><button class="btn primary" onclick="closeModal();syncNow();">Sync now</button></div>`;
};

load();
