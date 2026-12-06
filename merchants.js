/* ===================== Where you spend: one shop or place =====================
 * Asked for on 13 Nov 2026: how much you spend at one shop a month and a year, how often you go
 * and what you spend each time. Names match like logos do (txNameKey: "ALBERT-HEIJN" = "Albert
 * Heijn"). Expenses only; refunds (incomes under the same name) are taken off.
 * Opens from Insights → Where you spend, and from an expense's form ("See all at …").
 * Pure: merchantStats, merchantTop (Node-tested).
 */

/* list: [{ date: 'YYYY-MM-DD', eur: amount (a refund is negative) }] at one shop. today: 'YYYY-MM-DD'.
 * trackedFrom: the first day in Budget, so a one-off buy isn't a monthly cost (default: the first visit).
 * → { count, total, avg, perMonth, perYear: [[year, total]], months: [[ 'YYYY-MM', total ]] (last 12),
 *     everyDays (usual days between two visits), first, last, year: total over the last 12 months } */
function merchantStats(list, today, trackedFrom) {
  const buys = (list || []).filter(x => x.date && x.date <= today).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  const r2 = n => Math.round(n * 100) / 100;
  const spent = buys.filter(x => x.eur > 0);
  const total = buys.reduce((s, x) => s + x.eur, 0);
  const y = +today.slice(0, 4), m = +today.slice(5, 7);
  const ym = k => { const d = new Date(Date.UTC(y, m - 1 - k, 1)); return d.toISOString().slice(0, 7); };
  const months = [];
  for (let k = 11; k >= 0; k--) { const key = ym(k); months.push([key, r2(buys.filter(x => x.date.slice(0, 7) === key).reduce((s, x) => s + x.eur, 0))]); }
  const from = ym(11) + '-01';
  const lastYear = buys.filter(x => x.date >= from);
  const year = r2(lastYear.reduce((s, x) => s + x.eur, 0));
  // Per month over the months you've been tracking (else since the first visit), at most 12.
  const first = buys.length ? buys[0].date : null;
  const from0 = trackedFrom && first && trackedFrom < first ? trackedFrom : first;
  const span = from0 ? Math.max(1, Math.min(12, (y - +from0.slice(0, 4)) * 12 + m - +from0.slice(5, 7) + 1)) : 0;
  const days = d => Date.parse(d + 'T00:00:00Z') / 864e5;
  const visits = [...new Set(spent.map(x => x.date))];
  const gaps = visits.slice(1).map((d, i) => days(d) - days(visits[i])).sort((a, b) => a - b);
  const everyDays = gaps.length ? Math.round(gaps.length % 2 ? gaps[(gaps.length - 1) / 2] : (gaps[gaps.length / 2 - 1] + gaps[gaps.length / 2]) / 2) : null;
  const perYear = {};
  buys.forEach(x => { const k = x.date.slice(0, 4); perYear[k] = (perYear[k] || 0) + x.eur; });
  return {
    count: spent.length, total: r2(total), avg: spent.length ? r2(spent.reduce((s, x) => s + x.eur, 0) / spent.length) : 0,
    perMonth: span ? r2(year / span) : 0, year, months, everyDays, first, last: buys.length ? buys[buys.length - 1].date : null,
    perYear: Object.keys(perYear).sort().reverse().map(k => [k, r2(perYear[k])]),
  };
}
/* The shops where you spent most since a day. txs: [{ key, name, date, eur }] → [{ key, name, total, count }] */
function merchantTop(txs, from, n) {
  const by = {};
  (txs || []).forEach(t => {
    if (!t.key || t.date < from) return;
    const g = by[t.key] || (by[t.key] = { key: t.key, name: t.name, total: 0, count: 0, lastDate: '' });
    g.total += t.eur; if (t.eur > 0) g.count++;
    if (t.date >= g.lastDate) { g.lastDate = t.date; g.name = t.name; } // the newest spelling
  });
  return Object.values(by).filter(g => g.total > 0).map(g => ({ key: g.key, name: g.name, total: Math.round(g.total * 100) / 100, count: g.count }))
    .sort((a, b) => b.total - a.total || b.count - a.count).slice(0, n || 8);
}

/* Where you bought most (6 Dec 2026, "chez quel vendeur j'ai acheté le plus, pour mes courses"):
 * rows [{ key, name, date, eur, cat, logo }] (an expense +, a refund −), between from and to
 * (both included, '' = no bound), only one category's expenses when categoryId is given (refunds
 * then left out: they have no expense category). → [{ key, name, total, count, avg, share, last, logo }]
 * biggest first; share = part of the total of the list. */
function merchantRank(rows, from, to, categoryId) {
  const by = {};
  (rows || []).forEach(x => {
    if (!x || !x.key || !x.date || (from && x.date < from) || (to && x.date > to)) return;
    if (categoryId && (x.eur < 0 || x.cat !== categoryId)) return;
    const g = by[x.key] || (by[x.key] = { key: x.key, name: x.name, total: 0, count: 0, spent: 0, last: '', logo: '' });
    g.total += x.eur;
    if (x.eur > 0) { g.count++; g.spent += x.eur; }
    if (x.date >= g.last) { g.last = x.date; g.name = x.name; if (x.logo) g.logo = x.logo; } else if (!g.logo && x.logo) g.logo = x.logo;
  });
  const list = Object.values(by).filter(g => g.total > 0.004);
  const sum = list.reduce((s, g) => s + g.total, 0) || 1;
  const r2 = n => Math.round(n * 100) / 100;
  return list.map(g => ({ key: g.key, name: g.name, total: r2(g.total), count: g.count, avg: g.count ? r2(g.spent / g.count) : 0, share: g.total / sum, last: g.last, logo: g.logo }))
    .sort((a, b) => b.total - a.total || b.count - a.count || (a.name < b.name ? -1 : 1));
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { merchantStats, merchantTop, merchantRank };
} else {
  /* Expenses (+) and refunds (−) with a name, in EUR. */
  const rows = () => data.budgetTransactions.filter(t => (t.type === 'expense' || t.type === 'income') && t.comment && t.date)
    .map(t => ({ t, key: txNameKey(t.comment), name: t.comment, date: t.date, eur: (t.type === 'expense' ? 1 : -1) * txEUR(t) }));
  // An income under a shop's name only counts as a refund if you also spend there.
  const shopRows = () => { const all = rows(), spentAt = new Set(all.filter(x => x.eur > 0).map(x => x.key)); return all.filter(x => x.key && (x.eur > 0 || spentAt.has(x.key))); };
  const trackedFrom = () => data.budgetTransactions.reduce((m, t) => (t.date && (!m || t.date < m) ? t.date : m), '');
  const yearAgo = () => { const d = appToday(); return new Date(Date.UTC(d.getFullYear(), d.getMonth() - 11, 1)).toISOString().slice(0, 10); };
  const every = n => n == null ? '' : n <= 1 ? 'about every day' : n < 6 ? `about every ${n} days` : n < 11 ? 'about once a week' : n < 25 ? `about every ${Math.round(n / 7)} weeks` : n < 45 ? 'about once a month' : `about every ${Math.round(n / 30)} months`;

  window.openMerchant = function (key) { ui.modal = { type: 'merchant', payload: { key } }; render(); };
  window.__modalRenderers.merchant = function (p) {
    const mine = shopRows().filter(x => x.key === p.key);
    const S = merchantStats(mine, todayYmd(), trackedFrom());
    const newest = mine.slice().sort((a, b) => (a.date < b.date ? 1 : -1))[0];
    const name = newest ? newest.name : 'Shop';
    const logo = newest && newest.t.logo;
    const max = Math.max(1, ...S.months.map(x => Math.abs(x[1])));
    const groups = groupTransactionsByDay(mine.map(x => x.t).sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 200));
    const kpi = (label, value, sub) => `<div><span class="eyebrow">${label}</span><b>${value}</b>${sub ? `<small class="dim">${sub}</small>` : ''}</div>`;
    return `
      <div class="modal-head"><div class="modal-title" style="display:flex;align-items:center;gap:10px;">${logo ? logoImg(logo, 28) : ''}${escHtml(name)}</div><button class="close-x" aria-label="Close" onclick="closeModal()">✕</button></div>
      <div class="mer-kpis">
        ${kpi('Per month', fmtMoney(S.perMonth), 'last 12 months')}
        ${kpi('Last 12 months', fmtMoney(S.year), '')}
        ${kpi('Each time', fmtMoney(S.avg), 'on average')}
        ${kpi('How often', `${S.count}×`, escHtml(every(S.everyDays) || 'once so far'))}
      </div>
      <div class="mer-bars" role="img" aria-label="Spent each month over the last 12 months">${S.months.map(([k, v]) => {
        const label = new Date(k + '-01T00:00:00Z').toLocaleDateString('en-GB', { month: 'short', timeZone: 'UTC' });
        return `<div class="mer-bar" title="${escHtml(label)}"><span class="mer-amt">${v > 0 ? fmtMoney(v) : ''}</span><i style="--h:${(Math.max(0, v) / max * 100).toFixed(1)}%"></i><small>${escHtml(label.slice(0, 1))}</small></div>`;
      }).join('')}</div>
      ${S.perYear.length > 1 ? `<div class="drill-rows mer-years">${S.perYear.map(([yr, v]) => `<div class="row-flex"><span>${yr}</span><b>${fmtMoney(v)}</b></div>`).join('')}</div>` : ''}
      <div class="dim drill-sub">${S.count} time${S.count === 1 ? '' : 's'}${S.first ? ` since ${escHtml(fmtDate(S.first))}` : ''}</div>
      ${groups.map(g => dayGroupHtml(g)).join('')}
      ${mine.length > 1 ? `<div class="modal-actions"><button class="btn" onclick="merchantEditAll('${escHtml(p.key)}')">Edit all ${mine.length}</button></div>` : ''}`;
  };
  window.merchantEditAll = function (key) {
    const ids = {}; shopRows().filter(x => x.key === key).forEach(x => { ids[x.t.id] = true; });
    ui.txSelect = { ids };
    bulkOpen();
  };

  /* Insights → Where you spend. */
  window.merchantsCardHtml = function () {
    const all = shopRows(), top = merchantTop(all, yearAgo(), 8);
    if (!top.length) return '';
    const today = todayYmd(), since = trackedFrom();
    top.forEach(g => { g.S = merchantStats(all.filter(x => x.key === g.key), today, since); });
    const max = top[0].total || 1;
    const logoOf = key => { const t = data.budgetTransactions.find(x => x.logo && x.comment && txNameKey(x.comment) === key); return t ? t.logo : ''; };
    return `
      <div class="card" style="margin-top:20px;">
        <div class="eyebrow">Where you spend</div>
        <div style="font-weight:700;font-size:18px;margin:2px 0 12px;">Your top shops and places · last 12 months</div>
        <div class="mer-top">${top.map(g => `<button class="mer-row" onclick="openMerchant('${escHtml(g.key)}')">
          <span class="mer-logo">${logoOf(g.key) ? logoImg(logoOf(g.key), 26) : `<span class="mer-letter" aria-hidden="true">${escHtml((g.name || '?').trim().charAt(0).toUpperCase())}</span>`}</span>
          <span class="mer-name"><b>${escHtml(g.name)}</b><small>${g.count}× · ${fmtMoney(g.S.avg)} each time · ${fmtMoney(g.S.perMonth)} a month</small><span class="things-bar"><i style="width:${(g.total / max * 100).toFixed(1)}%"></i></span></span>
          <b class="mer-total">${fmtMoney(g.total)}</b>
        </button>`).join('')}</div>
      </div>`;
  };

  /* Budget → Where you shop (6 Dec 2026): every shop or place ranked by what you spent there, for
     a period and, if you pick one, a category ("Groceries": which supermarket). Tap one: its page. */
  const SHOP_PERIODS = [['month', 'This month'], ['3m', '3 months'], ['12m', '12 months'], ['all', 'All time']];
  const shopRange = per => {
    const t = todayYmd(), d = appToday();
    const ago = k => dateToYmd(new Date(d.getFullYear(), d.getMonth() - k, 1));
    if (per === 'month') { const m = ui.budgetMonth || d; const a = dateToYmd(new Date(m.getFullYear(), m.getMonth(), 1)), b = dateToYmd(new Date(m.getFullYear(), m.getMonth() + 1, 0)); return [a, b < t ? b : t, monthLabel(m)]; }
    if (per === '3m') return [ago(2), t, 'last 3 months'];
    if (per === 'all') return ['', t, 'all time'];
    return [ago(11), t, 'last 12 months'];
  };
  // Bills (rent, subscriptions: anything that repeats) aren't shops: left out unless you ask.
  const isBill = t => !!(t.recurringId || t.nature === 'Fixed' || t.auto);
  const shopData = bills => shopRows().filter(x => bills || !isBill(x.t)).map(x => ({ key: x.key, name: x.name, date: x.date, eur: x.eur, cat: x.t.type === 'expense' ? x.t.categoryId : null, logo: x.t.logo || '' }));
  window.shopsTopLine = function () {
    const [a, b] = shopRange('12m'), top = merchantRank(shopData(!!ui.shopsBills), a, b)[0];
    return top ? { name: top.name, total: top.total, count: top.count } : null;
  };
  window.shopsViewHtml = function () {
    const per = ui.shopsPer || '12m', cat = ui.shopsCat || '';
    const bills = !!ui.shopsBills, [from, to, label] = shopRange(per), rows = shopData(bills);
    const cats = (data.categories.expense || []).map(c => ({ c, total: merchantRank(rows, from, to, c.id).reduce((s, g) => s + g.total, 0) })).filter(x => x.total > 0).sort((x, y) => y.total - x.total);
    const catOn = cats.find(x => x.c.id === cat) ? cat : '';
    const list = merchantRank(rows, from, to, catOn), total = list.reduce((s, g) => s + g.total, 0);
    const shown = ui.shopsAll ? list : list.slice(0, 15), max = list.length ? list[0].total : 1;
    const c = catOn ? cats.find(x => x.c.id === catOn).c : null, top = list[0];
    const letter = n => `<span class="mer-letter" aria-hidden="true">${escHtml((n || '?').trim().charAt(0).toUpperCase())}</span>`;
    return `
      <div class="shops">
        <div class="shops-bar">
          <div class="seg-row" role="group" aria-label="Period" style="margin:0;">${SHOP_PERIODS.map(([v, l]) => `<button class="seg ${per === v ? 'on' : ''}" aria-pressed="${per === v}" onclick="ui.shopsPer='${v}';ui.shopsAll=false;render()">${l}</button>`).join('')}</div>
          <label class="switch-row shops-bills"><span>Include bills</span><button class="toggle ${bills ? 'on' : ''}" aria-pressed="${bills}" onclick="ui.shopsBills=!ui.shopsBills;render()" aria-label="Include rent, subscriptions and other repeating payments"></button></label>
        </div>
        <div class="shops-cats" role="group" aria-label="Category">
          <button class="chip ${catOn ? '' : 'on'}" onclick="ui.shopsCat='';ui.shopsAll=false;render()">All</button>
          ${cats.map(x => `<button class="chip ${catOn === x.c.id ? 'on' : ''}" onclick="ui.shopsCat='${escHtml(x.c.id)}';ui.shopsAll=false;render()">${x.c.icon ? `<span aria-hidden="true">${x.c.icon}</span> ` : ''}${escHtml(x.c.name)}</button>`).join('')}
        </div>
        ${top ? `<div class="card shops-hero">
          <div class="eyebrow">${c ? `${escHtml(c.name)} · ` : ''}${escHtml(label)}</div>
          <div class="shops-hero-main"><span class="mer-logo big">${top.logo ? logoImg(top.logo, 40) : letter(top.name)}</span>
            <div><div class="shops-hero-t">You bought most at <b>${escHtml(top.name)}</b></div>
            <div class="dim">${fmtMoney(top.total)} · ${top.count} time${top.count === 1 ? '' : 's'} · ${Math.round(top.share * 100)}% of ${fmtMoney(total)}${c ? ` spent on ${escHtml(c.name)}` : ''} at ${list.length} place${list.length === 1 ? '' : 's'}</div></div>
          </div>
        </div>
        <div class="card shops-list">
          ${shown.map((g, i) => `<button class="mer-row" onclick="openMerchant('${escHtml(g.key)}')">
            <span class="shops-rank num">${i + 1}</span>
            <span class="mer-logo">${g.logo ? logoImg(g.logo, 26) : letter(g.name)}</span>
            <span class="mer-name"><b>${escHtml(g.name)}</b><small>${g.count}× · ${fmtMoney(g.avg)} each time · last ${escHtml(shortDay(g.last))}</small><span class="things-bar"><i style="width:${(g.total / max * 100).toFixed(1)}%"></i></span></span>
            <span class="shops-amt"><b class="mer-total">${fmtMoney(g.total)}</b><small class="dim num">${Math.round(g.share * 100)}%</small></span>
          </button>`).join('')}
          ${list.length > shown.length ? `<button class="btn small" style="margin-top:10px;" onclick="ui.shopsAll=true;render()">Show all ${list.length}</button>` : ''}
        </div>` : `<div class="card"><div class="empty-state"><div class="title">Nothing spent here yet</div><div class="sub">Give your expenses a name (the shop or place) and they're grouped here.</div></div></div>`}
        <div class="dim" style="font-size:12.5px;margin-top:10px;line-height:1.5;">Names are grouped however they're written ("ALBERT-HEIJN" = "Albert Heijn"); refunds from a shop are taken off its total. ${bills ? 'Bills are included.' : 'Rent, subscriptions and other repeating payments are left out: "Include bills" adds them.'}</div>
      </div>`;
  };

  /* In an expense's form, under its name: what you spend there. */
  window.merchantFormLineHtml = function (p) {
    if (!p || p.type !== 'expense' || !p.comment) return '';
    const key = txNameKey(p.comment), mine = shopRows().filter(x => x.key === key);
    if (mine.length < 2) return '';
    const S = merchantStats(mine, todayYmd(), trackedFrom());
    return `<button type="button" class="link-btn mer-form-line" onclick="openMerchant('${escHtml(key)}')">${S.count}× · ${fmtMoney(S.avg)} each time · ${fmtMoney(S.perMonth)} a month · See all ${ic('chevronRight', 14)}</button>`;
  };

  window.__palette.push(add => add('Pages', 'Where you spend', 'Your top shops: per month, how often, each time', () => { goPage('analysis'); setTimeout(() => { const el = document.querySelector('.mer-top'); if (el) el.scrollIntoView({ block: 'center' }); }, 60); }, 'list'));
}
