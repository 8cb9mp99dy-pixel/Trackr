/* ===================== Budget, live =====================
 * Loaded after pockets-close.js. Makes the Budget page quicker to work with, on a phone (tap,
 * long-press, swipe, drag) and on a computer (click, drag, keyboard):
 *  - Edit in place: tap a transaction's name or amount, a category's name. Enter or leaving the
 *    field saves, Escape puts it back. Every change has Undo (safety.js, 10 s).
 *  - Arrange: the parts of the Transactions tab and its charts, in your order
 *    (data.settings.budgetLayout, synced). Drag with SortableJS, or the arrows.
 *  - Drag categories into order (Categories tab), and a transaction onto a category to move it
 *    there (long-press on a phone; a tray of categories comes up).
 *  - Swipe the month header or the In / Out summary to change month.
 *  - Tap a slice or a line of the category charts: the list shows that category only (a chip
 *    takes the filter off). Tap a month's bars to open that month.
 *  - The month slides in the way you went; budget bars grow in. Still under reduced motion.
 *  - Month at a glance (4 Dec 2026, the user's mix of the three options): Flow (in → out → kept,
 *    where it went, the biggest change, the next bill), Envelopes (what's left per category: its
 *    budget if it has one, else against its usual month) and Calendar (darker = more spent; tap a
 *    day). Side by side on a computer, swiped on a phone. `budgetDayShades` is pure.
 * Nothing here deletes anything.
 */
const BUDGET_SECTIONS = [['months', 'Months'], ['glance', 'Month at a glance'], ['summary', 'In, out, balance'], ['budgets', 'Budgets'], ['review', 'To review'], ['actions', 'Add, import, export'], ['charts', 'Charts'], ['list', 'Transactions']];
const BUDGET_CHARTS = [['category', 'By category'], ['invested', 'Invested'], ['trend', 'Spending trend'], ['cashflow', 'Income vs expenses']];

/* Your order: the ids you saved that still exist, then any new part in its usual place. */
function layoutOrder(saved, defaults) {
  const out = (Array.isArray(saved) ? saved : []).filter((id, i, a) => defaults.includes(id) && a.indexOf(id) === i);
  defaults.forEach((id, i) => {
    if (out.includes(id)) return;
    // A part you never placed goes after the one before it in the usual order.
    const prev = defaults.slice(0, i).reverse().find(p => out.includes(p));
    out.splice(prev ? out.indexOf(prev) + 1 : 0, 0, id);
  });
  return out;
}
/* One step up (-1) or down (+1); nothing moves past the ends. */
function moveId(list, id, delta) {
  const out = list.slice(), i = out.indexOf(id), j = i + delta;
  if (i < 0 || j < 0 || j >= out.length) return out;
  out.splice(i, 1); out.splice(j, 0, id);
  return out;
}
/* A finger that went mostly sideways, far and fast enough: swipe left = next month (+1). */
function swipeMonthStep(dx, dy, ms) {
  if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy) * 1.5 || ms > 900) return 0;
  return dx < 0 ? 1 : -1;
}
/* An amount as typed: "12,50", "1.234,56", "1,234.56", "€ 12.5". NaN when it isn't one. */
function parseAmountInput(str) {
  let s = String(str == null ? '' : str).replace(/[^\d.,-]/g, '');
  if (!/\d/.test(s)) return NaN;
  const lastDot = s.lastIndexOf('.'), lastComma = s.lastIndexOf(',');
  if (lastDot >= 0 && lastComma >= 0) {
    const dec = lastDot > lastComma ? '.' : ',', thou = dec === '.' ? ',' : '.';
    s = s.split(thou).join('').replace(dec, '.');
  } else if (lastComma >= 0) {
    // "1,234" with three digits after one comma is a thousand; "12,5" is a decimal.
    s = /^\d{1,3}(,\d{3})+$/.test(s) && s.split(',').length > 2 ? s.split(',').join('') : s.replace(',', '.');
  } else if ((s.match(/\./g) || []).length > 1) s = s.split('.').join('');
  const n = parseFloat(s);
  return isFinite(n) ? Math.abs(Math.round(n * 100) / 100) : NaN;
}
/* Does a transaction belong to the category picked on a chart? id null = "Uncategorized". */
function txInCategory(t, kind, id, known) {
  if (!t || t.type !== kind) return false;
  const own = t.categoryId && known(t.categoryId) ? t.categoryId : null;
  return own === (id || null);
}

/* Spending per day → a shade 0..4 (0 = nothing), by quartile of the days that had spending. */
function budgetDayShades(byDay) {
  const vals = Object.values(byDay || {}).filter(v => v > 0).sort((a, b) => a - b);
  const q = p => vals[Math.min(vals.length - 1, Math.floor(p * vals.length))];
  const cuts = vals.length ? [q(0.25), q(0.5), q(0.75)] : [];
  const out = {};
  Object.keys(byDay || {}).forEach(d => { const v = byDay[d]; out[d] = !(v > 0) ? 0 : v <= cuts[0] ? 1 : v <= cuts[1] ? 2 : v <= cuts[2] ? 3 : 4; });
  return out;
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { layoutOrder, moveId, swipeMonthStep, parseAmountInput, txInCategory, budgetDayShades, BUDGET_SECTIONS, BUDGET_CHARTS };
} else {
  const reduced = () => typeof motionReduced === 'function' && motionReduced();

  /* ---- Your order of the Budget page ---- */
  window.budgetLayout = function (kind) {
    const s = (data.settings && data.settings.budgetLayout) || {};
    return layoutOrder(s[kind], (kind === 'charts' ? BUDGET_CHARTS : BUDGET_SECTIONS).map(x => x[0]));
  };
  /* The parts drawn by app.js ({ id: html }), in your order. */
  window.budgetLayoutHtml = function (parts, kind) { return budgetLayout(kind).map(id => parts[id] || '').join(''); };
  function setLayout(kind, ids) {
    const now = budgetLayout(kind);
    if (ids.length === now.length && ids.every((id, i) => id === now[i])) return false;
    const before = JSON.stringify(data);
    if (!data.settings.budgetLayout || typeof data.settings.budgetLayout !== 'object') data.settings.budgetLayout = {};
    data.settings.budgetLayout[kind] = ids;
    save(); render();
    offerUndo('Budget page arranged', before);
    return true;
  }
  window.openBudgetArrange = function () { ui.modal = { type: 'budgetArrange' }; render(); };
  window.budgetLayoutMove = function (kind, id, delta) { setLayout(kind, moveId(budgetLayout(kind), id, delta)); };
  /* ---- Choose your budgets ----
     One window lists every expense category: tick the few you want a monthly budget for, with
     its amount (your current one, else your 3-month average). Unticked ones lose their budget.
     One save, one Undo. */
  window.openBudgetPick = function () { ui.modal = { type: 'budgetPick' }; render(); };
  window.__modalRenderers.budgetPick = function () {
    const m = ui.budgetMonth, lim = budgetLimits();
    const rows = (data.categories.expense || []).map(c => {
      const has = parseFloat(lim[c.id]) > 0, sg = suggestedLimit(c.id, m);
      const v = has ? lim[c.id] : (sg || '');
      return `
        <label class="bp-row ${has ? 'on' : ''}" data-id="${c.id}">
          <input type="checkbox" class="bp-on" ${has ? 'checked' : ''} onchange="this.closest('.bp-row').classList.toggle('on',this.checked);if(this.checked){const a=this.closest('.bp-row').querySelector('.bp-amt');if(!a.value)a.focus();}">
          <span class="totals-icon">${c.icon || ''}</span>
          <span class="bp-name">${escHtml(c.name)}${sg ? `<small>~${fmtMoney(sg)} a month</small>` : ''}</span>
          <input class="bl-input bp-amt" inputmode="decimal" value="${v}" placeholder="€" aria-label="Monthly budget for ${escHtml(c.name)}" onfocus="const r=this.closest('.bp-row');if(!r.classList.contains('on')){r.classList.add('on');r.querySelector('.bp-on').checked=true;}">
        </label>`;
    }).join('');
    return `
      <div class="modal-head"><div class="modal-title">Choose your budgets</div><button class="close-x" aria-label="Close" onclick="closeModal()">✕</button></div>
      <div class="dim" style="font-size:13px;margin-bottom:12px;">Tick only the categories you want to keep an eye on. The amount is a monthly limit; "~" is what you spent on average over the last 3 months.</div>
      <div class="row-flex" style="gap:8px;justify-content:flex-start;margin-bottom:10px;"><button class="btn small ghost" onclick="budgetPickAll(false)">Untick all</button><button class="btn small ghost" onclick="setBudgetTab('categories');closeModal()">Edit or delete categories</button></div>
      <div class="bp-list">${rows || '<div class="dim">No expense categories yet.</div>'}</div>
      <div class="modal-actions"><button class="btn ghost" onclick="closeModal()">Cancel</button><button class="btn primary" onclick="saveBudgetPick()">Save</button></div>`;
  };
  window.budgetPickAll = function (on) {
    document.querySelectorAll('.bp-row').forEach(r => { r.classList.toggle('on', on); r.querySelector('.bp-on').checked = on; });
  };
  window.saveBudgetPick = function () {
    const lim = budgetLimits();
    for (const r of document.querySelectorAll('.bp-row')) {
      const id = r.dataset.id, on = r.querySelector('.bp-on').checked;
      const v = parseAmountInput(r.querySelector('.bp-amt').value);
      if (!on) { delete lim[id]; continue; }
      if (!(v > 0)) { r.querySelector('.bp-amt').focus(); alert('Type an amount for each ticked category, or untick it.'); return; }
      lim[id] = Math.round(v * 100) / 100;
    }
    ui.modal = null;
    save(); render();
  };
  window.removeBudget = function (catId) {
    if (!(catId in budgetLimits())) return;
    delete budgetLimits()[catId];
    save(); render();
  };
  window.budgetLayoutReset = function () {
    const before = JSON.stringify(data);
    data.settings.budgetLayout = { sections: [], charts: [] };
    save(); render();
    if (before !== JSON.stringify(data)) offerUndo('Usual order back', before);
  };
  window.__modalRenderers.budgetArrange = function () {
    const list = (kind, items) => {
      const ids = budgetLayout(kind), label = Object.fromEntries(items);
      return `<div class="ba-list" data-kind="${kind}">${ids.map((id, i) => `
        <div class="ba-row" data-id="${id}">
          <span class="ba-h" aria-hidden="true">${ic('grip', 16)}</span>
          <span class="ba-name">${escHtml(label[id])}</span>
          <button class="icon-btn-round ba-arrow" ${i === 0 ? 'disabled' : ''} aria-label="Move ${escHtml(label[id])} up" onclick="budgetLayoutMove('${kind}','${id}',-1)">${ic('chevronUp', 14)}</button>
          <button class="icon-btn-round ba-arrow" ${i === ids.length - 1 ? 'disabled' : ''} aria-label="Move ${escHtml(label[id])} down" onclick="budgetLayoutMove('${kind}','${id}',1)">${ic('chevronDown', 14)}</button>
        </div>`).join('')}</div>`;
    };
    return `
      <div class="modal-head"><div class="modal-title">Arrange Budget</div><button class="close-x" aria-label="Close" onclick="closeModal()">✕</button></div>
      <div class="seg-row" role="group" aria-label="Layout" style="margin-bottom:14px;">
        <button class="seg ${budgetCleanOn() ? 'on' : ''}" onclick="budgetSetStyle('clean')">Clean</button>
        <button class="seg ${budgetCleanOn() ? '' : 'on'}" onclick="budgetSetStyle('classic')">Classic (every part)</button>
      </div>
      <div class="dim" style="font-size:13px;margin-bottom:14px;">${budgetCleanOn() ? 'Clean: the month, your categories and the list; the rest under More. The order below is for Classic.' : 'Drag a line by its handle, or use the arrows. Your order is saved and goes to your other devices.'}</div>
      <div class="eyebrow">Transactions tab (Classic)</div>
      ${list('sections', BUDGET_SECTIONS)}
      <div class="eyebrow" style="margin-top:18px;">Charts</div>
      ${list('charts', BUDGET_CHARTS)}
      <div class="modal-actions"><button class="btn ghost" onclick="budgetLayoutReset()">Usual order</button><button class="btn primary" onclick="closeModal()">Done</button></div>`;
  };

  /* ---- Edit in place ---- */
  /* Turns el into a field. Enter or leaving it saves (o.save returns an error to show, or
     nothing); Escape puts it back as it was. */
  function inlineEdit(el, o) {
    if (!el || el.querySelector('input')) return;
    const was = el.innerHTML, inp = document.createElement('input');
    inp.className = 'il-input';
    inp.value = o.value;
    inp.setAttribute('aria-label', o.label);
    if (o.decimal) inp.setAttribute('inputmode', 'decimal');
    inp.style.width = Math.max(o.decimal ? 80 : 120, Math.min(260, el.offsetWidth + 28)) + 'px';
    el.innerHTML = '';
    el.appendChild(inp);
    el.classList.add('editing');
    ['click', 'pointerdown', 'mousedown', 'touchstart'].forEach(ev => inp.addEventListener(ev, e => e.stopPropagation(), { passive: true }));
    let done = false;
    const finish = commit => {
      if (done) return;
      done = true;
      const v = inp.value.trim();
      const err = commit && v !== String(o.value).trim() ? o.save(v) : null;
      if (err) alert(err);
      // Saved: render() has drawn the new value. Otherwise put back what was there.
      if (el.isConnected && el.contains(inp)) { el.innerHTML = was; el.classList.remove('editing'); }
      if (ui.renderDeferred) setTimeout(renderWhenIdle, 0);
    };
    inp.addEventListener('keydown', e => {
      if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); finish(true); }
      else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); finish(false); }
    });
    inp.addEventListener('blur', () => finish(true));
    inp.focus();
    inp.select();
  }
  window.inlineEdit = inlineEdit;

  const txById = id => (data.budgetTransactions || []).find(x => x.id === id);
  window.txInline = function (e, id, field) {
    e.stopPropagation();
    if (typeof bulkSelecting === 'function' && bulkSelecting()) { bulkToggle(id); return; }
    const t = txById(id); if (!t) return;
    const amount = field === 'amount';
    inlineEdit(e.currentTarget, {
      value: amount ? String(Math.abs(t.amount)) : (t.comment || ''),
      decimal: amount,
      label: amount ? `Amount of ${t.comment || 'this transaction'}` : 'Name of this transaction',
      save: v => txInlineSave(id, field, v),
    });
  };
  /* The same checks as the expense form: balances follow, a pocket never goes below zero. */
  window.txInlineSave = function (id, field, v) {
    const t = txById(id); if (!t) return null;
    const next = {};
    if (field === 'amount') {
      const n = parseAmountInput(v);
      if (!(n > 0)) return 'Enter an amount greater than zero.';
      if (n === Math.abs(t.amount)) return null;
      next.amount = t.amount < 0 ? -n : n;
    } else {
      if (v === (t.comment || '')) return null;
      next.comment = v;
      // One logo per name, like the expense form.
      if (v && t.type !== 'transfer') {
        const logo = txLogoForName(v, t.id) || (typeof builtinLogoFor === 'function' ? builtinLogoFor(v) : '');
        if (logo && logo !== t.logo) next.logo = logo;
      }
    }
    const before = JSON.stringify(data), oldEUR = toEUR(Math.abs(t.amount), t.currency);
    const record = Object.assign({}, t, next), src = txSource(record);
    applyTxToAccountBalance(t, -1);
    if (src && !txSourceHolds(src, record)) { applyTxToAccountBalance(t, 1); return `${src.label} doesn't hold enough for that.`; }
    Object.assign(t, next);
    applyTxToAccountBalance(t, 1);
    if (next.logo && t.comment) shareTxLogoByName(t.comment, next.logo);
    save(); render();
    offerUndo(field === 'amount' ? 'Amount changed' : 'Name changed', before);
    if (field === 'amount' && typeof budgetCheckAfterSave === 'function') budgetCheckAfterSave(t, toEUR(Math.abs(t.amount), t.currency) - oldEUR);
    return null;
  };
  window.catInline = function (e, kind, catId, subId) {
    e.stopPropagation();
    const node = getCategoryNode(kind, catId, subId); if (!node) return;
    const el = e.currentTarget.classList.contains('il') ? e.currentTarget : e.currentTarget.closest('.row-flex').querySelector('.il');
    inlineEdit(el, {
      value: node.name, label: `New name for ${node.name}`,
      save: v => {
        if (!v) return "A category needs a name.";
        const before = JSON.stringify(data);
        node.name = v;
        save(); render();
        offerUndo('Category renamed', before);
        return null;
      },
    });
  };

  /* ---- Charts that filter the list ---- */
  const knownCat = kind => id => !!categoryById(kind, id);
  window.budgetCatFilterOn = (kind, id) => !!(ui.txCatFilter && ui.txCatFilter.kind === kind && (ui.txCatFilter.id || null) === (id || null));
  window.budgetFilterTxs = function (txs) {
    const f = ui.txCatFilter;
    return f ? txs.filter(t => txInCategory(t, f.kind, f.id, knownCat(f.kind))) : txs;
  };
  /* ---- Month at a glance (4 Dec 2026) ---- */
  window.budgetGlanceHtml = function (m) {
    const ym = dateToYmd(m).slice(0, 7), today = todayYmd();
    const inc = monthIncome(m), out = monthExpenses(m), kept = inc - out;
    const segs = categorySpendingSegments(m, 'expense').filter(x => x.value > 0);
    const prev = new Date(m.getFullYear(), m.getMonth() - 1, 1);
    const prevBy = {}; categorySpendingSegments(prev, 'expense').forEach(x => { prevBy[x.id || 'u'] = x.value; });
    // The biggest change against last month (at least €10 either way, so pennies don't win).
    const changes = segs.map(x => ({ x, d: x.value - (prevBy[x.id || 'u'] || 0), p: prevBy[x.id || 'u'] ? (x.value - prevBy[x.id || 'u']) / prevBy[x.id || 'u'] * 100 : null })).filter(c => Math.abs(c.d) >= 10).sort((a, b) => Math.abs(b.d) - Math.abs(a.d));
    const big = changes[0];
    const nextBill = (typeof activeRecurringSeries === 'function' ? activeRecurringSeries() : []).find(x => x.model && x.model.type === 'expense' && x.next >= today);
    const daysTo = d => Math.round((ymdToDate(d) - ymdToDate(today)) / 864e5);
    const flow = `<div class="bg-panel bg-flow">
      <div class="eyebrow">Flow</div>
      <div class="bg-io">
        <button class="bg-box in" onclick="drillMonth('in')"><span>In</span><b>${fmtMoney(inc)}</b></button><span class="bg-arrow" aria-hidden="true">→</span>
        <button class="bg-box out" onclick="drillMonth('out')"><span>Out</span><b>${fmtMoney(out)}</b></button><span class="bg-arrow" aria-hidden="true">→</span>
        <button class="bg-box kept ${kept < 0 ? 'neg' : ''}" onclick="drillMonth('net')"><span>Kept</span><b class="${kept < 0 ? 'negative' : ''}">${kept < 0 ? '−' : ''}${fmtMoney(Math.abs(kept))}</b></button>
      </div>
      ${segs.length ? `<div class="bg-split" role="img" aria-label="Where it went">${segs.slice(0, 8).map(x => `<button style="flex:${x.value};background:${x.color}" title="${escHtml(x.label)} · ${fmtMoney(x.value)}" aria-label="${escHtml(x.label)}" onclick="budgetFilterCat('expense', ${x.id ? `'${x.id}'` : 'null'})"></button>`).join('')}</div>
        <div class="bg-leg">${segs.slice(0, 4).map(x => `<span><i style="background:${x.color}"></i>${escHtml(x.label)}</span>`).join('')}${segs.length > 4 ? `<span class="dim">+${segs.length - 4}</span>` : ''}</div>` : '<div class="dim bg-none">Nothing spent yet.</div>'}
      <div class="bg-facts">
        ${big ? `<button onclick="budgetFilterCat('expense', ${big.x.id ? `'${big.x.id}'` : 'null'})"><span>Biggest change</span><b class="${big.d > 0 ? 'negative' : 'positive'}">${escHtml(big.x.label)} ${big.p != null ? `${big.d > 0 ? '+' : '−'}${Math.abs(big.p).toFixed(0)}%` : 'new'}</b></button>` : ''}
        ${nextBill ? `<button onclick="setBudgetTab('recurring')"><span>Next bill</span><b>${escHtml(nextBill.model.comment || 'Bill')} · ${daysTo(nextBill.next) === 0 ? 'today' : daysTo(nextBill.next) === 1 ? 'tomorrow' : `in ${daysTo(nextBill.next)} days`}</b></button>` : ''}
      </div>
    </div>`;
    const envelopes = budgetEnvelopesHtml(m, 6, 'Envelopes');
    const calendar = budgetCalendarHtml(m);
    return `<section class="card bg3" aria-label="Month at a glance">
      <div class="bg3-strip" tabindex="0" onscroll="budgetGlanceScroll(this)">${flow}${envelopes}${calendar}</div>
      <div class="bg3-dots" aria-hidden="true"><i class="on"></i><i></i><i></i></div>
    </section>`;
  };
  /* Envelopes: per expense category, its budget when there is one, else this month against the
     usual (the average of the last 3 months). Budgets first, then the fullest. */
  window.budgetEnvelopes = function (m) {
    const segs = categorySpendingSegments(m, 'expense').filter(x => x.value > 0);
    const usual = {};
    [1, 2, 3].forEach(k => categorySpendingSegments(new Date(m.getFullYear(), m.getMonth() - k, 1), 'expense').forEach(x => { usual[x.id || 'u'] = (usual[x.id || 'u'] || 0) + x.value / 3; }));
    return (data.categories.expense || []).map(c => {
      const st = typeof budgetStatus === 'function' ? budgetStatus(c.id, m) : null;
      const spent = (segs.find(x => x.id === c.id) || {}).value || 0;
      const aim = st ? st.limit : usual[c.id] || 0;
      return { c, spent, aim, budget: !!st, pct: aim > 0 ? spent / aim * 100 : spent > 0 ? 100 : 0 };
    }).filter(e => e.spent > 0 || e.budget).sort((a, b) => (b.budget - a.budget) || b.pct - a.pct);
  };
  window.budgetEnvelopesHtml = function (m, max, title) {
    const all = budgetEnvelopes(m), env = all.slice(0, max);
    const more = all.length - env.length;
    return `<div class="bg-panel bg-env">
      <div class="row-flex"><div class="eyebrow">${escHtml(title)}</div>${typeof budgetLimitsOn === 'function' && budgetLimitsOn() ? `<button class="link-btn" onclick="setBudgetTab('budgets')">Budgets ${ic('chevronRight', 13)}</button>` : ''}</div>
      ${env.length ? env.map(e => {
        const left = e.aim - e.spent, over = e.aim > 0 && left < 0, on = budgetCatFilterOn('expense', e.c.id);
        return `<button class="bg-envrow ${on ? 'on' : ''}" aria-pressed="${on}" onclick="budgetFilterCat('expense','${e.c.id}')">
          <span class="bg-env-top"><span>${escHtml(e.c.icon || '')} ${escHtml(e.c.name)}</span><span class="${over ? 'negative' : ''}">${e.aim > 0 ? (over ? `${fmtMoney(-left)} over` : `${fmtMoney(left)} left`) : fmtMoney(e.spent)}</span></span>
          <span class="bg-env-bar"><i style="width:${Math.min(100, e.pct).toFixed(1)}%;background:${over ? 'var(--negative)' : categoryChartColor('expense', e.c.id)}"></i></span>
          <span class="bg-env-sub">${fmtMoney(e.spent)} of ${e.aim > 0 ? fmtMoney(e.aim) : '—'} ${e.budget ? 'budget' : e.aim > 0 ? 'usual' : ''}</span>
        </button>`;
      }).join('') : '<div class="dim bg-none">No spending yet this month.</div>'}
      ${more > 0 ? `<button class="link-btn b2-allcats" onclick="ui.budgetEnvAll=!ui.budgetEnvAll;render()">${ui.budgetEnvAll ? 'Fewer' : `${more} more`}</button>` : ''}
    </div>`;
  };
  /* Calendar: Monday first; darker = more spent; a tap lists that day. */
  window.budgetCalendarHtml = function (m) {
    const ym = dateToYmd(m).slice(0, 7), today = todayYmd();
    const byDay = {};
    monthTransactions(m).filter(t => t.type === 'expense').forEach(t => { byDay[t.date] = (byDay[t.date] || 0) + txEUR(t); });
    const shade = budgetDayShades(byDay);
    const days = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate(), lead = (new Date(m.getFullYear(), m.getMonth(), 1).getDay() + 6) % 7;
    const cells = [];
    for (let i = 0; i < lead; i++) cells.push('<span class="bg-day empty"></span>');
    for (let d = 1; d <= days; d++) {
      const ymd = `${ym}-${String(d).padStart(2, '0')}`, v = byDay[ymd] || 0;
      cells.push(`<button class="bg-day s${shade[ymd] || 0} ${ymd === today ? 'today' : ''} ${ymd > today ? 'future' : ''}" onclick="drillCalendarDay('${ymd}')" aria-label="${d}: ${v ? fmtMoney(v) + ' spent' : 'nothing spent'}" title="${v ? fmtMoney(v) : ''}">${d}</button>`);
    }
    const daysSpent = Object.keys(byDay).filter(k => byDay[k] > 0).length, passed = ym < today.slice(0, 7) ? days : ym === today.slice(0, 7) ? +today.slice(8, 10) : 0;
    const calendar = `<div class="bg-panel bg-cal">
      <div class="row-flex"><div class="eyebrow">Calendar</div><span class="dim" style="font-size:11.5px;">${passed ? `${Math.max(0, passed - daysSpent)} no-spend day${passed - daysSpent === 1 ? '' : 's'}` : ''}</span></div>
      <div class="bg-wk">${['M', 'T', 'W', 'T', 'F', 'S', 'S'].map(x => `<span>${x}</span>`).join('')}</div>
      <div class="bg-grid">${cells.join('')}</div>
      <div class="bg-cal-key"><span>Less</span>${[0, 1, 2, 3, 4].map(k => `<i class="bg-day s${k}"></i>`).join('')}<span>More</span></div>
    </div>`;
    return calendar;
  };

  /* ---- The clean Budget page (5 Dec 2026: "la page budget, c'est un bordel") ----
     What the best budget apps share (Copilot, Monarch, EveryDollar): the month and what's left
     first, then categories against their plan, then the transactions; the rest one tap away.
     So: one header (month, kept / in / out, where it went), the transactions as one calm list,
     categories and the calendar beside it (above the list on a phone), everything else (charts,
     every month, import, export, cards) folded under "More". Nothing is removed: "Classic
     layout" in Layout brings back every part in your order. */
  window.budgetCleanOn = () => !(data.settings && data.settings.budgetLayout && data.settings.budgetLayout.style === 'classic');
  window.budgetSetStyle = function (style) {
    const before = JSON.stringify(data);
    if (!data.settings.budgetLayout || typeof data.settings.budgetLayout !== 'object') data.settings.budgetLayout = {};
    if (style === 'classic') data.settings.budgetLayout.style = 'classic'; else delete data.settings.budgetLayout.style;
    save(); render();
    offerUndo(style === 'classic' ? 'Classic layout' : 'Clean layout', before);
  };
  window.budgetHeroHtml = function (m) {
    const now = appToday(), same = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth();
    const min = budgetMinMonth(), max = budgetMaxMonth();
    const atMin = same(m, min) || m < min, atMax = same(m, max) || m > max;
    const n = monthTransactions(m).length;
    const daysLeft = same(m, now) ? new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate() - now.getDate() : null;
    const inc = monthIncome(m), out = monthExpenses(m), kept = inc - out, invested = monthInvested(m).net;
    const segs = categorySpendingSegments(m, 'expense').filter(x => x.value > 0);
    const cards = (data.cards || []).length;
    return `<section class="card b2-hero" aria-label="${escHtml(monthLabel(m))}">
      <div class="b2-top bt-head">
        <button class="icon-btn-round" onclick="shiftBudgetMonth(-1)" ${atMin ? 'disabled' : ''} aria-label="Previous month">${ic('chevronLeft', 16)}</button>
        <button class="b2-month" onclick="ui.budgetMore=true;ui.budgetMonths=true;render();setTimeout(()=>drillScroll&&drillScroll('.b2-more'),30)" title="Every month">
          <b>${escHtml(monthLabel(m))}</b><span>${[n ? `${n} transaction${n === 1 ? '' : 's'}` : 'Nothing logged yet', daysLeft != null ? `${daysLeft} day${daysLeft === 1 ? '' : 's'} left` : ''].filter(Boolean).join(' · ')}</span>
        </button>
        <button class="icon-btn-round" onclick="shiftBudgetMonth(1)" ${atMax ? 'disabled' : ''} aria-label="Next month">${ic('chevronRight', 16)}</button>
        <span class="b2-sp"></span>
        <button class="btn small b2-cards" onclick="openCardsSheet()" title="Your bank cards">${ic('wallet', 14)} Cards${cards ? ` · ${cards}` : ''}</button>
        <button class="btn small primary" onclick="openTxForm()">${ic('plus', 14)} Add</button>
      </div>
      <div class="b2-nums bt-summary">
        <button class="b2-kept drill" onclick="drillMonth('net')"><span>${kept < 0 ? 'Short by' : 'Kept'}</span><b class="${kept < 0 ? 'negative' : ''}">${fmtMoney(Math.abs(kept))}</b></button>
        <button class="drill" onclick="drillMonth('in')"><span>In</span><b class="positive">${fmtMoney(inc)}</b></button>
        <button class="drill" onclick="drillMonth('out')"><span>Out</span><b class="negative">${fmtMoney(out)}</b></button>
        ${invested ? `<button class="drill" onclick="drillMonth('invested')"><span>Invested</span><b>${fmtMoney(invested)}</b></button>` : ''}
      </div>
      ${segs.length ? `<div class="bg-split b2-split" role="group" aria-label="Where it went">${segs.slice(0, 8).map(x => `<button class="${budgetCatFilterOn('expense', x.id) ? 'on' : ''}" style="flex:${x.value};background:${x.color}" title="${escHtml(x.label)} · ${fmtMoney(x.value)}" aria-label="${escHtml(x.label)} ${fmtMoney(x.value)}" onclick="budgetFilterCat('expense', ${x.id ? `'${x.id}'` : 'null'})"></button>`).join('')}</div>
        <div class="bg-leg b2-leg">${segs.slice(0, 5).map(x => `<button onclick="budgetFilterCat('expense', ${x.id ? `'${x.id}'` : 'null'})"><i style="background:${x.color}"></i>${escHtml(x.label)} <span class="dim">${fmtMoney(x.value)}</span></button>`).join('')}</div>` : ''}
    </section>`;
  };
  window.budgetCleanHtml = function (m, parts) {
    const more = !!ui.budgetMore;
    const goals = typeof completedGoalsHtml === 'function' ? completedGoalsHtml() : '';
    return `${budgetHeroHtml(m)}
    ${parts.review || ''}
    ${budgetHubHtml()}
    <div class="b2">
      <div class="b2-list">${parts.list}</div>
      <section class="card b2-cats">${budgetEnvelopesHtml(m, ui.budgetEnvAll ? 99 : 5, 'Categories')}</section>
      <section class="card b2-cal">${budgetCalendarHtml(m)}</section>
      <section class="card b2-tools" aria-label="Tools">
        <button class="b2-tool" onclick="setBudgetTab('import')">${ic('folder', 15)}<span>Import</span></button>
        <button class="b2-tool" onclick="exportBudgetTransactionsExcel()">${ic('download', 15)}<span>Export</span></button>
        <button class="b2-tool" onclick="openBudgetArrange()">${ic('grip', 15)}<span>Layout</span></button>
        <button class="b2-tool" onclick="openCardsSheet()">${ic('wallet', 15)}<span>Cards</span></button>
      </section>
    </div>
    <section class="b2-more card ${more ? 'open' : ''}">
      <button class="bt-charts-head" onclick="ui.budgetMore=!ui.budgetMore;render()" aria-expanded="${more}">
        <span style="min-width:0;"><span class="eyebrow" style="margin:0;">More</span><span class="bt-charts-sub">Charts, every month, completed goals</span></span>
        <span aria-hidden="true">${more ? '⌃' : '⌄'}</span>
      </button>
      ${more ? `<div class="b2-more-body">${parts.months || ''}${parts.charts || ''}${goals}</div>` : ''}
    </section>`;
  };
  /* ---- The Budget dashboard (6 Dec 2026): "pas un vieux menu" ----
     Instead of the Transactions / Totals / Planning / Setup tabs, the month comes first, then one
     tile per place to go, each with its live figure; a tile opens its view, which has "‹ Budget"
     to come back (and its neighbours, for Planning and Setup). */
  const VIEW_TITLES = { totals: 'Totals', recurring: 'Recurring', forecast: 'Forecast', budgets: 'Budgets', shops: 'Where you shop', close: 'Accounts & close', categories: 'Categories & rules', import: 'Imports' };
  window.budgetViewTitle = id => VIEW_TITLES[id] || 'Budget';
  const safe = f => { try { return f(); } catch (e) { return null; } };
  function hubTiles() {
    const now = appToday(), y = now.getFullYear(), m = ui.budgetMonth || now, ym = ymOf(dateToYmd(m));
    const tiles = [];
    // Totals: what you kept this year.
    const year = safe(() => { let inc = 0, out = 0; for (let i = 0; i <= now.getMonth(); i++) { const d = new Date(y, i, 1); inc += monthIncome(d); out += monthExpenses(d); } return { inc, out }; }) || { inc: 0, out: 0 };
    const kept = year.inc - year.out;
    tiles.push({ id: 'totals', icon: 'pie', label: 'Totals', value: `${kept < 0 ? '−' : ''}${fmtMoney(Math.abs(kept))}`, tone: kept < 0 ? 'negative' : '', sub: `${kept < 0 ? 'short' : 'kept'} in ${y} · in ${fmtMoney(year.inc)}, out ${fmtMoney(year.out)}` });
    // Recurring: fixed costs a month, and what waits for you.
    const series = safe(() => activeRecurringSeries()) || [];
    const fixedOut = series.filter(x => x.model.type === 'expense').reduce((s, x) => s + toEUR(x.perMonth, x.model.currency), 0);
    const waiting = series.filter(x => { const st = safe(() => recurringMonthState(x, ym)); return st && st.state === 'expected'; }).length;
    const next = series.find(x => x.next >= todayYmd());
    tiles.push({ id: 'recurring', icon: 'refresh', label: 'Recurring', value: `${fmtMoney(fixedOut)}<small> /month</small>`, sub: waiting ? `${waiting} to confirm` : next ? `next: ${escHtml(next.model.comment || 'item')} · ${escHtml(shortDay(next.next))}` : `${series.length} repeating`, dot: waiting > 0 });
    // Forecast: the bank total in 30 days.
    if (typeof forecastData === 'function') {
      const F = safe(() => forecastData(30));
      if (F && F.end) tiles.push({ id: 'forecast', icon: 'trend', label: 'Forecast', value: fmtMoney(F.end.balance), sub: F.lowest && F.lowest.balance < F.end.balance - 0.5 ? `in 30 days · lowest ${fmtMoney(F.lowest.balance)} on ${escHtml(shortDay(F.lowest.date))}` : 'in your accounts in 30 days' });
    }
    // Budgets: how many categories went over this month.
    if (budgetLimitsOn()) {
      const st = (data.categories.expense || []).map(c => budgetStatus(c.id, m)).filter(Boolean);
      const over = st.filter(x => x.level === 'over').length, near = st.filter(x => x.level === 'near').length;
      tiles.push({ id: 'budgets', icon: 'target', label: 'Budgets', value: st.length ? (over ? `${over} over` : 'On plan') : 'None set', tone: over ? 'negative' : '', sub: st.length ? `${st.length} with a budget${near ? ` · ${near} close` : ''} · ${escHtml(monthLabel(m))}` : 'Set a monthly amount per category', dot: over > 0 });
    }
    // Where you shop: the top one over 12 months.
    const top = typeof shopsTopLine === 'function' ? safe(() => shopsTopLine()) : null;
    tiles.push({ id: 'shops', icon: 'receipt', label: 'Where you shop', value: top ? escHtml(top.name) : '—', sub: top ? `${fmtMoney(top.total)} · ${top.count}× in 12 months` : 'Name your expenses to see it', text: true });
    // Accounts & close: every balance month by month, and the month to close.
    if (typeof monthCloseTile === 'function') { const c = safe(() => monthCloseTile()); if (c) tiles.push({ id: 'close', icon: 'lock', label: 'Accounts & close', value: c.value, sub: c.sub, dot: c.dot, text: true }); }
    // Categories & rules.
    const cats = (data.categories.expense || []).length + (data.categories.income || []).length, rules = typeof txRules === 'function' ? txRules().length : 0;
    tiles.push({ id: 'categories', icon: 'list', label: 'Categories & rules', value: `${cats}`, sub: `categor${cats === 1 ? 'y' : 'ies'} · ${rules} rule${rules === 1 ? '' : 's'}` });
    // Imports: the last one, to undo.
    const imps = typeof recentImports === 'function' ? safe(() => recentImports()) || [] : [];
    const last = imps[0];
    tiles.push({ id: 'import', icon: 'folder', label: 'Imports', value: imps.length ? `${imps.length}` : 'Import', sub: last ? `last ${escHtml(shortDay(dateToYmd(new Date(last.at))))} · take one back here` : 'a bank file (Excel, CSV)' });
    return tiles;
  }
  window.budgetHubHtml = function () {
    return `<nav class="bh" aria-label="Budget">${hubTiles().map(t => `<button class="bh-tile ${t.text ? 'text' : ''}" onclick="setBudgetTab('${t.id}')">
        <span class="bh-top"><span class="bh-ic" aria-hidden="true">${ic(t.icon, 15)}</span><span class="bh-l">${t.label}</span>${t.dot ? '<i class="bh-dot" aria-label="needs you"></i>' : ''}<span class="bh-go" aria-hidden="true">${ic('chevronRight', 14)}</span></span>
        <b class="bh-v ${t.tone || ''}">${t.value}</b>
        <small class="bh-s">${t.sub}</small>
      </button>`).join('')}</nav>`;
  };
  /* The top of a view opened from a tile: back to Budget, its title, and its neighbours. */
  window.budgetViewHeadHtml = function (group) {
    const id = ui.budgetTab;
    return `<div class="bh-head">
      <button class="bh-back" onclick="setBudgetTab('transactions')">${ic('chevronLeft', 16)}<span>Budget</span></button>
      <h2 class="bh-title">${escHtml(budgetViewTitle(id))}</h2>
      ${group && group.tabs.length > 1 ? `<div class="seg-row budget-subtabs" style="margin:0;">${group.tabs.map(t => `<button class="seg ${id === t.id ? 'on' : ''}" onclick="setBudgetTab('${t.id}')">${t.label}</button>`).join('')}</div>` : ''}
    </div>`;
  };
  /* Your cards, one tap from Budget (they left the top of the page on 5 Dec 2026; still on Accounts). */
  window.openCardsSheet = function () { ui.modal = { type: 'cardsSheet' }; render(); };
  window.__modalRenderers.cardsSheet = function () {
    return `<div class="modal-head"><div class="modal-title">Your cards</div><button class="close-x" aria-label="Close" onclick="closeModal()">✕</button></div>
      ${typeof cardsHtml === 'function' ? cardsHtml() : ''}`;
  };
  window.budgetGlanceScroll = function (el) {
    const i = Math.round(el.scrollLeft / Math.max(1, el.clientWidth * 0.86));
    el.parentElement.querySelectorAll('.bg3-dots i').forEach((d, k) => d.classList.toggle('on', k === i));
  };
  window.budgetFilterCat = function (kind, id) {
    ui.txCatFilter = budgetCatFilterOn(kind, id) ? null : { kind, id: id || null };
    if (ui.txCatFilter) { ui.budgetTab = 'transactions'; ui.txSelect = null; }
    render();
    if (ui.txCatFilter && typeof drillScroll === 'function') setTimeout(() => drillScroll('.tx-list-tools'), 30);
  };
  window.budgetDonutTap = function (e, kind) {
    const seg = e.target.closest && e.target.closest('[data-cat]');
    if (seg) budgetFilterCat(kind, seg.getAttribute('data-cat') || null);
  };
  window.budgetFilterChipHtml = function (n) {
    const f = ui.txCatFilter; if (!f) return '';
    const c = f.id ? categoryById(f.kind, f.id) : null;
    const name = c ? `${c.icon ? c.icon + ' ' : ''}${c.name}` : 'Uncategorized';
    return `<div class="bl-filter"><span>${f.kind === 'income' ? 'Income' : 'Spending'}: <b>${escHtml(name)}</b> · ${n} transaction${n === 1 ? '' : 's'}</span><button class="btn small" onclick="budgetFilterCat('${f.kind}', ${f.id ? `'${escHtml(f.id)}'` : 'null'})" aria-label="Show every category">${ic('x', 13)} All categories</button></div>`;
  };

  /* ---- Drag: categories into order, a transaction onto a category ---- */
  function sortable(el, opts) {
    if (el.sortable || typeof loadSortable !== 'function') return;
    el.sortable = true;
    loadSortable().then(Sortable => {
      if (!el.isConnected) return;
      el.sortable = Sortable.create(el, Object.assign({ animation: reduced() ? 0 : 160, forceFallback: true, fallbackTolerance: 4, delay: 220, delayOnTouchOnly: true, touchStartThreshold: 6 }, opts));
    }).catch(() => { el.sortable = null; });
  }
  function reorderCategories(kind, catId, ids) {
    const before = JSON.stringify(data);
    if (catId) {
      const cat = (data.categories[kind] || []).find(c => c.id === catId); if (!cat) return;
      const by = new Map((cat.subcategories || []).map(s => [s.id, s]));
      const next = ids.map(id => by.get(id)).filter(Boolean);
      (cat.subcategories || []).forEach(s => { if (!next.includes(s)) next.push(s); });
      cat.subcategories = next;
    } else {
      const by = new Map((data.categories[kind] || []).map(c => [c.id, c]));
      const next = ids.map(id => by.get(id)).filter(Boolean);
      (data.categories[kind] || []).forEach(c => { if (!next.includes(c)) next.push(c); });
      data.categories[kind] = next;
    }
    if (before === JSON.stringify(data)) return;
    save(); render();
    offerUndo('Categories reordered', before);
  }
  window.reorderCategories = reorderCategories;

  /* Dragging a transaction: a tray of its categories comes up; let go on one to move it there. */
  let drag = null;
  const point = e => {
    const p = e && (e.changedTouches && e.changedTouches[0] || e.touches && e.touches[0] || e);
    return p && p.clientX != null ? [p.clientX, p.clientY] : null;
  };
  function trayAt(xy) {
    const el = xy && document.elementFromPoint(xy[0], xy[1]);
    return el && el.closest ? el.closest('.tx-tray-cat') : null;
  }
  function trackDrag(e) {
    if (!drag) return;
    const xy = point(e); if (!xy) return;
    drag.xy = xy;
    const over = trayAt(xy);
    if (over !== drag.over) { if (drag.over) drag.over.classList.remove('over'); if (over) over.classList.add('over'); drag.over = over; }
  }
  ['pointermove', 'mousemove', 'touchmove'].forEach(ev => document.addEventListener(ev, trackDrag, { passive: true }));
  function trayOpen(t) {
    const kind = t.type === 'income' ? 'income' : 'expense';
    const tray = document.createElement('div');
    tray.className = 'tx-tray';
    tray.innerHTML = `<div class="tx-tray-t">Drop on a category to move <b>${escHtml(t.comment || 'it')}</b></div>
      <div class="tx-tray-cats">${(data.categories[kind] || []).map(c => `<div class="tx-tray-cat ${c.id === t.categoryId ? 'cur' : ''}" data-cat="${escHtml(c.id)}">${c.icon ? `<span>${c.icon}</span>` : ''}${escHtml(c.name)}</div>`).join('')}</div>`;
    document.body.appendChild(tray);
    requestAnimationFrame(() => tray.classList.add('show'));
    return tray;
  }
  window.txSetCategory = function (id, catId) {
    const t = txById(id); if (!t || !catId || t.categoryId === catId) return;
    const kind = t.type === 'income' ? 'income' : 'expense', c = categoryById(kind, catId); if (!c) return;
    const before = JSON.stringify(data);
    t.categoryId = catId; t.subCategoryId = null;
    if (t.toReview || isToReview(t)) t.reviewed = true;
    delete t.toReview;
    save(); render();
    offerUndo(`Moved to ${c.name}`, before);
  };
  function txDraggable(day) {
    sortable(day, {
      sort: false, draggable: '[data-tx-kind="expense"], [data-tx-kind="income"]', filter: 'button, input, .editing', preventOnFilter: false,
      delay: 350, fallbackOnBody: true, ghostClass: 'tx-drag-ghost', chosenClass: 'tx-drag-chosen',
      onStart: evt => {
        const t = txById(evt.item.dataset.tx); if (!t) return;
        drag = { id: t.id, tray: trayOpen(t), over: null, xy: null };
        document.documentElement.classList.add('tx-dragging');
      },
      onEnd: evt => {
        const d = drag; drag = null;
        document.documentElement.classList.remove('tx-dragging');
        if (!d) return;
        const target = trayAt(point(evt.originalEvent) || d.xy) || d.over;
        d.tray.remove();
        if (target) txSetCategory(d.id, target.dataset.cat);
        // SortableJS swallows the next click after a touch drag (meant for the dragged row); the row
        // was dropped on the tray, which is gone, so it would eat your next tap (Undo). Spend it here.
        setTimeout(() => { const dummy = document.createElement('i'); dummy.hidden = true; document.body.appendChild(dummy); dummy.click(); dummy.remove(); }, 0);
      },
    });
  }

  /* ---- Swipe a month ---- */
  let swallowUntil = 0;
  document.addEventListener('click', e => { if (Date.now() < swallowUntil) { e.stopPropagation(); e.preventDefault(); } }, true);
  function swipeable(el) {
    if (el.dataset.swipe) return;
    el.dataset.swipe = '1';
    let s = null;
    el.addEventListener('pointerdown', e => { s = e.pointerType === 'mouse' ? null : { x: e.clientX, y: e.clientY, t: Date.now() }; }, { passive: true });
    el.addEventListener('pointercancel', () => { s = null; });
    el.addEventListener('pointerup', e => {
      if (!s) return;
      const step = swipeMonthStep(e.clientX - s.x, e.clientY - s.y, Date.now() - s.t);
      s = null;
      if (!step) return;
      swallowUntil = Date.now() + 400;
      ui.budgetSlide = step;
      shiftBudgetMonth(step);
    });
  }

  /* ---- After each redraw ---- */
  let lastView = null;
  window.budgetLiveAfterRender = function (app) {
    document.querySelectorAll('.ba-list').forEach(list => sortable(list, {
      handle: '.ba-h', delay: 0,
      onEnd: () => setLayout(list.dataset.kind, Array.from(list.children).map(el => el.dataset.id)),
    }));
    if (ui.page !== 'budget') { lastView = null; return; }
    app.querySelectorAll('.cat-sort').forEach(list => sortable(list, {
      handle: '.drag-cat', delay: 0,
      onEnd: () => reorderCategories(list.dataset.kind, null, Array.from(list.children).map(el => el.dataset.id)),
    }));
    app.querySelectorAll('.sub-sort').forEach(list => sortable(list, {
      handle: '.drag-sub', delay: 0,
      onEnd: () => reorderCategories(list.dataset.kind, list.dataset.cat, Array.from(list.children).map(el => el.dataset.id)),
    }));
    if (!(typeof bulkSelecting === 'function' && bulkSelecting())) app.querySelectorAll('.tx-day').forEach(txDraggable);
    app.querySelectorAll('.bt-head, .bt-summary').forEach(swipeable);
    // The month (or tab) changed: it slides in from the side you went to; budget bars grow in.
    const m = ui.budgetMonth, view = { tab: ui.budgetTab, ym: m ? m.getFullYear() * 12 + m.getMonth() : 0 };
    const page = app.querySelector('.page');
    if (page && lastView && !reduced() && (view.tab !== lastView.tab || view.ym !== lastView.ym)) {
      const dir = view.ym > lastView.ym ? 'next' : view.ym < lastView.ym ? 'prev' : 'tab';
      page.classList.add('bl-enter', 'bl-' + dir);
      setTimeout(() => page.classList.remove('bl-enter', 'bl-next', 'bl-prev', 'bl-tab'), 900);
    }
    ui.budgetSlide = 0;
    lastView = view;
  };
}
