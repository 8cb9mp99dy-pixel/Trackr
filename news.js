/* ===================== News =====================
 * Its own file, loaded after app.js. Market and crypto headlines with their picture, for the
 * Overview, the Crypto page and the Watchlist (asked for on 4 Dec 2026).
 *
 * Where they come from: public RSS feeds (BBC Business, Yahoo Finance; CoinDesk, Cointelegraph,
 * Decrypt), read through rss2json.com, which turns a feed into JSON a web page may read. Only the
 * feed's public address is sent: never an amount, a name or anything of yours. Kept on this device
 * (localStorage `trackr-news`, not synced, not in backups) and fetched again after 30 minutes when
 * a page shows it. Offline, the last copy stays; with none, a short note.
 *
 * A headline opens the article on its own site, in a new tab. Pictures load from that site.
 *
 * newsParse, newsMerge and newsImage are pure (Node-tested).
 */
const NEWS_FEEDS = {
  markets: [
    { name: 'BBC Business', url: 'https://feeds.bbci.co.uk/news/business/rss.xml' },
    { name: 'Yahoo Finance', url: 'https://finance.yahoo.com/news/rssindex' },
  ],
  crypto: [
    { name: 'CoinDesk', url: 'https://www.coindesk.com/arc/outboundfeeds/rss/' },
    { name: 'Cointelegraph', url: 'https://cointelegraph.com/rss' },
    { name: 'Decrypt', url: 'https://decrypt.co/feed' },
  ],
};
const NEWS_TTL = 30 * 60 * 1000;

/* Plain text from a bit of HTML (a feed's description). */
function newsText(html) {
  return String(html || '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;|&#039;|&apos;/g, "'")
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#(\d+);/g, (m, n) => String.fromCharCode(+n)).replace(/\s+/g, ' ').trim();
}
/* The best picture of an item: its thumbnail, its enclosure, or the first image in its text.
   BBC thumbnails come 240 px wide: ask for 800. Only https pictures are kept. */
function newsImage(it) {
  let src = (it && (it.thumbnail || (it.enclosure && (it.enclosure.link || it.enclosure.url)))) || '';
  if (!src && it && it.description) { const m = /<img[^>]+src=["']([^"']+)["']/i.exec(it.description); if (m) src = m[1]; }
  src = String(src || '').trim();
  if (!/^https:\/\//i.test(src)) return '';
  return src.replace(/(ichef\.bbci\.co\.uk\/ace\/standard\/)\d+\//, '$1800/');
}
/* One feed's JSON (rss2json) → items { id, title, link, image, summary, date (ISO), source }. */
function newsParse(json, source) {
  if (!json || json.status !== 'ok' || !Array.isArray(json.items)) return [];
  return json.items.map(it => {
    const title = newsText(it.title), link = String(it.link || '').trim();
    if (!title || !/^https?:\/\//i.test(link)) return null;
    const d = it.pubDate ? new Date(String(it.pubDate).replace(' ', 'T') + (/Z|[+-]\d\d:?\d\d$/.test(it.pubDate) ? '' : 'Z')) : null;
    let summary = newsText(it.description || it.content);
    if (summary.toLowerCase().startsWith(title.toLowerCase())) summary = summary.slice(title.length).trim();
    if (summary.length > 220) summary = summary.slice(0, 217).replace(/\s+\S*$/, '') + '…';
    return { id: link, title, link, image: newsImage(it), summary, date: d && !isNaN(d) ? d.toISOString() : null, source: source || '' };
  }).filter(Boolean);
}
/* Several feeds together: newest first, the same article (link or title) once, at most `max`. */
function newsMerge(lists, max) {
  const seen = new Set(), out = [];
  [].concat(...(lists || [])).filter(Boolean).sort((a, b) => (b.date || '').localeCompare(a.date || '')).forEach(it => {
    const k1 = it.link.replace(/[?#].*$/, ''), k2 = it.title.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (seen.has(k1) || seen.has(k2)) return;
    seen.add(k1); seen.add(k2); out.push(it);
  });
  return out.slice(0, max || 30);
}

/* Market moves (4 Dec 2026, for the Watchlist): CoinGecko's top coins → the n that moved most in
   24 h (either way), with their 7-day line. Stablecoins (a move under 0.5 % and a price near 1) are
   left out. Prices are public, not your amounts. */
function marketMoves(arr, n) {
  return (Array.isArray(arr) ? arr : []).map(q => ({ id: String(q.id || ''), name: String(q.name || ''), symbol: String(q.symbol || '').toUpperCase(),
    image: /^https:\/\//.test(q.image || '') ? q.image : '', price: +q.current_price, pct: +(q.price_change_percentage_24h_in_currency != null ? q.price_change_percentage_24h_in_currency : q.price_change_percentage_24h),
    line: ((q.sparkline_in_7d && q.sparkline_in_7d.price) || []).filter(v => isFinite(v)) }))
    .filter(x => x.id && x.price > 0 && isFinite(x.pct) && !(Math.abs(x.pct) < 0.5 && Math.abs(x.price - 1) < 0.08))
    .sort((a, b) => Math.abs(b.pct) - Math.abs(a.pct)).slice(0, n || 6);
}
/* A line through values, in a w × h box (null with fewer than 2). */
function newsSpark(values, w, h) {
  const v = (values || []).filter(x => isFinite(x));
  if (v.length < 2) return null;
  const lo = Math.min(...v), hi = Math.max(...v), span = hi - lo || 1;
  return v.map((y, i) => `${i ? 'L' : 'M'}${(i / (v.length - 1) * w).toFixed(1)} ${(h - 2 - (y - lo) / span * (h - 4)).toFixed(1)}`).join('');
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { newsParse, newsMerge, newsImage, newsText, marketMoves, newsSpark, NEWS_FEEDS };
} else {
  const KEY = 'trackr-news';
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; } };
  const store = s => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} };
  const busy = {};
  window.newsItems = kind => (load()[kind] || {}).items || [];
  window.newsRefresh = async function (kind, force) {
    const s = load(), cur = s[kind] || {};
    if (busy[kind] || (!force && cur.at && Date.now() - cur.at < NEWS_TTL)) return;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
    busy[kind] = true;
    try {
      const lists = await Promise.all((NEWS_FEEDS[kind] || []).map(f =>
        fetchWithTimeout('https://api.rss2json.com/v1/api.json?rss_url=' + encodeURIComponent(f.url), {}, 12000)
          .then(r => (r.ok ? r.json() : null)).then(j => newsParse(j, f.name)).catch(() => [])));
      const items = newsMerge(lists, 30);
      const next = load();
      // Nothing came back (offline, a feed down): keep the last copy and try again later.
      next[kind] = items.length ? { at: Date.now(), items } : Object.assign({}, cur, { at: Date.now() - NEWS_TTL + 5 * 60 * 1000 });
      store(next);
      if (items.length && typeof renderWhenIdle === 'function') renderWhenIdle();
    } finally { busy[kind] = false; }
  };
  const ago = iso => {
    if (!iso) return '';
    const m = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
    return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 48 * 60 ? `${Math.round(m / 60)} h ago` : new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  };
  const attr = s => escHtml(s || '');
  const img = (it, cls) => (it.image ? `<img class="${cls}" src="${attr(it.image)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">` : `<span class="${cls} nw-noimg" aria-hidden="true">${ic('trend', 22)}</span>`);
  const meta = it => `<span class="nw-meta">${escHtml(it.source)}${it.date ? ` · ${escHtml(ago(it.date))}` : ''}</span>`;
  /* ---- Market moves (Watchlist): the coins that moved most today, with their week ---- */
  const MK_KEY = 'trackr-markets', MK_TTL = 10 * 60 * 1000;
  let mkBusy = false;
  window.marketsRefresh = async function (force) {
    let cur = {}; try { cur = JSON.parse(localStorage.getItem(MK_KEY) || '{}') || {}; } catch (e) {}
    if (mkBusy || (!force && cur.at && Date.now() - cur.at < MK_TTL)) return;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
    mkBusy = true;
    try {
      const r = await fetchWithTimeout('https://api.coingecko.com/api/v3/coins/markets?vs_currency=eur&order=market_cap_desc&per_page=50&sparkline=true&price_change_percentage=24h', {}, 12000);
      const arr = r.ok ? await r.json() : null;
      const moves = marketMoves(arr, 8);
      if (moves.length) { try { localStorage.setItem(MK_KEY, JSON.stringify({ at: Date.now(), moves })); } catch (e) {} if (typeof renderWhenIdle === 'function') renderWhenIdle(); }
    } catch (e) { /* offline or rate-limited: keep the last copy */ } finally { mkBusy = false; }
  };
  window.marketMovesHtml = function () {
    setTimeout(() => marketsRefresh(), 0);
    let cur = {}; try { cur = JSON.parse(localStorage.getItem(MK_KEY) || '{}') || {}; } catch (e) {}
    const list = cur.moves || [];
    const head = `<div class="row-flex news-head"><div class="eyebrow">Big moves today · crypto</div>${list.length ? `<span class="dim" style="font-size:11.5px;">${escHtml(ago(new Date(cur.at).toISOString()))} <button class="link-btn" onclick="marketsRefresh(true)" aria-label="Refresh the market moves">${ic('refresh', 13)}</button></span>` : ''}</div>`;
    if (!list.length) return `<div class="card mk">${head}<div class="nw-empty">The biggest moves of the day show here when you're online.</div></div>`;
    return `<div class="card mk">${head}<div class="mk-grid">${list.map(x => {
      const up = x.pct >= 0, d = newsSpark(x.line, 120, 36);
      return `<div class="mk-item">
        <span class="mk-top">${x.image ? `<img src="${escHtml(x.image)}" alt="" width="26" height="26" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">` : ''}<span class="mk-name"><b>${escHtml(x.symbol)}</b><small>${escHtml(x.name)}</small></span><span class="mk-pct ${up ? 'positive' : 'negative'}">${up ? '▲' : '▼'} ${Math.abs(x.pct).toFixed(1)}%</span></span>
        <span class="mk-price">${typeof fmtTickerPrice === 'function' ? fmtTickerPrice(x.price, 'EUR') : x.price}</span>
        ${d ? `<svg class="mk-spark" viewBox="0 0 120 36" preserveAspectRatio="none" aria-label="${escHtml(x.name)} over 7 days"><path d="${d}" class="${up ? 'up' : 'down'}" vector-effect="non-scaling-stroke"/></svg>` : ''}
        <button class="link-btn mk-follow" onclick="watchFollowCoin && watchFollowCoin('${escHtml(x.id)}','${escHtml(x.name).replace(/'/g, '')}','${escHtml(x.symbol)}','${escHtml(x.image)}')">${ic('eye', 13)} Follow</button>
      </div>`;
    }).join('')}</div><div class="dim mk-src">Public prices from CoinGecko, in euros. Not advice: Trackr never buys or sells.</div></div>`;
  };
  /* The news card. kind: 'markets' | 'crypto' | 'both'. opts: { title, max, layout: 'feed' | 'strip' }.
     'feed': the first story big with its picture and a few lines, then headlines with small pictures.
     'strip': picture cards you swipe (phone Overview, Crypto page). */
  const NEWS_MAX = 4;
  window.newsCardHtml = function (kind, opts) {
    opts = opts || {};
    const kinds = kind === 'both' ? ['markets', 'crypto'] : [kind];
    kinds.forEach(k => setTimeout(() => newsRefresh(k), 0));
    // A few headlines, each with a little text (5 Dec 2026: "pas besoin d'en mettre autant… quelques-unes, mais avec un peu de texte"), everywhere.
    const items = newsMerge(kinds.map(k => newsItems(k)), Math.min(NEWS_MAX, opts.max || NEWS_MAX));
    const sum = it => (it.summary ? `<span class="nw-sum">${escHtml(it.summary)}</span>` : '');
    const head = `<div class="row-flex news-head"><div class="eyebrow">${escHtml(opts.title || 'News')}</div>${items.length ? `<button class="link-btn" onclick="${kinds.map(k => `newsRefresh('${k}',true)`).join(';')}" aria-label="Refresh the news">${ic('refresh', 14)}</button>` : ''}</div>`;
    if (!items.length) return `<div class="card nw ${opts.cls || ''}">${head}<div class="nw-empty">Headlines show here when you're online.</div></div>`;
    const link = (it, inner, cls) => `<a class="${cls}" href="${attr(it.link)}" target="_blank" rel="noopener noreferrer">${inner}</a>`;
    if (opts.layout === 'strip') {
      return `<div class="card nw nw-strip-card ${opts.cls || ''}">${head}<div class="nw-strip" tabindex="0" role="group" aria-label="${attr(opts.title || 'News')}">${items.map(it => link(it, `${img(it, 'nw-sp-img')}<span class="nw-sp-body"><b>${escHtml(it.title)}</b>${sum(it)}${meta(it)}</span>`, 'nw-sp')).join('')}</div></div>`;
    }
    const [top, ...rest] = items;
    return `<div class="card nw ${opts.cls || ''}">${head}
      ${link(top, `${img(top, 'nw-top-img')}<span class="nw-top-body"><b>${escHtml(top.title)}</b>${sum(top)}${meta(top)}</span>`, 'nw-top')}
      <div class="nw-list">${rest.map(it => link(it, `${img(it, 'nw-li-img')}<span><b>${escHtml(it.title)}</b>${sum(it)}${meta(it)}</span>`, 'nw-li')).join('')}</div>
    </div>`;
  };
}
