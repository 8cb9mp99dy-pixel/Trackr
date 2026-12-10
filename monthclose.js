/* ===================== Month close =====================
 * Its own file. Asked for on 10 Dec 2026 ("each month, a close of the accounts"): balances that
 * moved without a reason, and no way to see which amount took a card down by how much.
 *
 * Every month from December 2026 (settings.monthCloseFrom) is closed once it is over:
 *   - From the 1st of the next month, Trackr asks (a window when the app opens, and Action
 *     required until it's done). "Later" asks again tomorrow; "Add a transaction first" opens the
 *     form and asks again the next time the app opens. You decide when.
 *   - Every place money sits (bank accounts and their pockets, cash, broker cash, exchange cash)
 *     shows Trackr's balance on the month's last day. You type what the bank app showed that day.
 *     Equal: it matches. Not equal: you decide, place by place: look at the month line by line
 *     (the statement points at what may explain the gap), keep the gap as a correction marked
 *     "not explained" (dated the last day), or ignore that place this month.
 *   - "Close" locks the month (the user's choice): nothing dated on or before its last day can move
 *     a balance any more (balances.js refuses the save and says why); a name or a category still
 *     can. "Reopen" unlocks it, and every month closed after it.
 * The month-end check that was here (to review, recurring, a note) stays inside the close, and
 * past months with their notes stay in "Month notes".
 *
 * data.monthClose = { 'YYYY-MM': { at, note, locked, closedAt, reopenedAt, snoozeUntil,
 *   places: { ref: { bank, skip, accept } while open; { trackr, bank, gap, how, corrId } once closed } } }
 *
 * monthToClose(), closeChecklist(), monthEnd(), ymAdd(), closeDue(), closeLockDate(),
 * closePlaceState() are pure (Node-tested).
 */
/* The month to look at today: from the 26th, this one; until the 7th, the one before; else null. */
function monthToClose(today) {
  const [y, m, d] = String(today).split('-').map(Number);
  if (d >= 26) return `${y}-${String(m).padStart(2, '0')}`;
  if (d <= 7) { const p = new Date(Date.UTC(y, m - 2, 1)); return p.toISOString().slice(0, 7); }
  return null;
}
/* Steps from counts: [{ key, done, … }] and how many are done. */
function closeChecklist(c) {
  const steps = [
    { key: 'balances', done: c.balancesToCheck === 0, count: c.balancesToCheck },
    { key: 'review', done: c.toReview === 0, count: c.toReview },
    { key: 'recurring', done: c.recurringExpected === 0, count: c.recurringExpected },
    { key: 'prices', done: c.stalePrices === 0, count: c.stalePrices },
    { key: 'invoices', done: c.overdueInvoices === 0, count: c.overdueInvoices, skip: !c.hasInvoices },
  ].filter(s => !s.skip);
  return { steps, done: steps.filter(s => s.done).length, total: steps.length };
}
/* 'YYYY-MM' → its last day, 'YYYY-MM-DD'. */
function monthEnd(ym) {
  const [y, m] = String(ym).split('-').map(Number);
  return `${ym}-${String(new Date(Date.UTC(y, m, 0)).getUTCDate()).padStart(2, '0')}`;
}
function ymAdd(ym, n) {
  const [y, m] = String(ym).split('-').map(Number), d = new Date(Date.UTC(y, m - 1 + n, 1));
  return d.toISOString().slice(0, 7);
}
/* The oldest month from `from` that is over and not closed yet, or null. */
function closeDue(today, from, store) {
  if (!from) return null;
  const cur = String(today).slice(0, 7);
  for (let ym = from, i = 0; ym < cur && i < 240; ym = ymAdd(ym, 1), i++) if (!(store && store[ym] && store[ym].locked)) return ym;
  return null;
}
/* The last day of the latest closed month ('' when none): nothing on or before it moves a balance. */
function closeLockDate(store) {
  const months = Object.keys(store || {}).filter(ym => /^\d{4}-\d\d$/.test(ym) && store[ym] && store[ym].locked).sort();
  return months.length ? monthEnd(months[months.length - 1]) : '';
}
/* One place at the close: trackr (its balance on the last day), what you typed or chose (rec).
   → { state: 'todo' | 'gap' | 'match' | 'accept' | 'skip', gap, done } */
function closePlaceState(trackr, rec) {
  rec = rec || {};
  if (rec.skip) return { state: 'skip', gap: null, done: true };
  const bank = rec.bank == null || rec.bank === '' ? null : +rec.bank;
  if (bank == null || !Number.isFinite(bank)) return { state: 'todo', gap: null, done: false };
  const gap = Math.round((bank - trackr) * 100) / 100;
  if (Math.abs(gap) < 0.005) return { state: 'match', gap: 0, done: true };
  if (rec.accept != null && Math.abs(+rec.accept - gap) < 0.005) return { state: 'accept', gap, done: true };
  return { state: 'gap', gap, done: false };
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { monthToClose, closeChecklist, monthEnd, ymAdd, closeDue, closeLockDate, closePlaceState };
} else {
  const store = () => (data.monthClose = data.monthClose || {});
  const ymDate = ym => new Date(+ym.slice(0, 4), +ym.slice(5, 7) - 1, 1);
  const label = ym => ymDate(ym).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
  const monthName = ym => ymDate(ym).toLocaleDateString('en-GB', { month: 'long' });
  const closeFrom = () => (data.settings && data.settings.monthCloseFrom) || '2026-12';
  window.monthLockDate = () => closeLockDate(store());
  window.monthCloseDue = () => closeDue(todayYmd(), closeFrom(), store());
  window.monthIsLocked = ym => !!(store()[ym] && store()[ym].locked);
  /* What the close kept for one place ({ trackr, bank, gap, how } or null). */
  window.monthCloseRecord = function (ym, ref) {
    const x = store()[ym];
    return x && x.locked && x.places && x.places[ref] && x.places[ref].how ? x.places[ref] : null;
  };
  function counts(ym) {
    return {
      toReview: typeof toReviewList === 'function' ? toReviewList().length : 0,
      recurringExpected: typeof recurringMonthState === 'function' ? activeRecurringSeries().map(x => recurringMonthState(x, ym)).filter(st => st && st.state === 'expected').length : 0,
    };
  }
  function monthNumbers(ym) {
    const d = ymDate(ym), prev = new Date(d.getFullYear(), d.getMonth() - 1, 1);
    const inc = monthIncome(d), out = monthExpenses(d), pin = monthIncome(prev), pout = monthExpenses(prev);
    const cats = {};
    (data.budgetTransactions || []).filter(t => t.type === 'expense' && String(t.date).slice(0, 7) === ym).forEach(t => {
      const c = categoryById('expense', t.categoryId), k = c ? c.name : 'Other';
      cats[k] = (cats[k] || 0) + txEUR(t);
    });
    return { inc, out, kept: inc > 0 ? (inc - out) / inc * 100 : null, outDiff: out - pout, inDiff: inc - pin, top: Object.entries(cats).sort((a, b) => b[1] - a[1]).slice(0, 4) };
  }

  /* ---- The places, grouped like the bank apps ---- */
  const GROUPS = [['bank', 'Bank accounts'], ['cash', 'Cash'], ['brk', 'Brokers (cash)'], ['cx', 'Exchanges (cash)']];
  function closePlaces(ym) {
    if (!balancesFromTx()) return [];
    const end = monthEnd(ym), at = balancesAt(end), first = ym + '-01', out = [];
    at.places.forEach((p, ref) => {
      const v = at.values[ref];
      if (v == null) return;
      const mo = balanceMonth(ref, ym), moved = !!(mo && mo.rows.length);
      if (p.kind === 'pk' && (p.obj.finishedAt || p.obj.closed) && Math.abs(v) < 0.005 && !moved) return;
      if (p.kind === 'pk' && p.obj.finishedAt && p.obj.finishedAt.slice(0, 10) < first && !moved) return;
      const acc = p.kind === 'acc' ? p.obj : p.kind === 'pk' ? accountById(p.accountId) : null;
      if (acc && acc.archived && Math.abs(v) < 0.005 && !moved) return;
      const group = p.kind === 'brk' ? 'brk' : p.kind === 'cx' ? 'cx' : acc && acc.kind === 'cash' ? 'cash' : 'bank';
      const name = p.kind === 'acc' ? `${acc.name}${(acc.pockets || []).length && typeof mainBalanceName === 'function' ? ' · ' + mainBalanceName(acc) : ''}` : p.kind === 'pk' ? `${(p.obj.icon ? p.obj.icon + ' ' : '')}${p.obj.name}` : p.name;
      out.push({ ref, kind: p.kind, group, name, account: acc, ccy: p.ccy, trackr: v, moved, mo });
    });
    // Accounts in their order, each pocket right under its account.
    const accIdx = id => (data.accounts || []).findIndex(a => a.id === id);
    const order = x => [GROUPS.findIndex(g => g[0] === x.group), x.account ? accIdx(x.account.id) : 0, x.kind === 'pk' ? 1 : 0];
    return out.sort((a, b) => { const A = order(a), B = order(b); for (let i = 0; i < 3; i++) if (A[i] !== B[i]) return A[i] - B[i]; return a.name.localeCompare(b.name); });
  }
  const recOf = (ym, ref) => { const x = store()[ym]; return (x && x.places && x.places[ref]) || {}; };
  const setRec = (ym, ref, patch) => {
    const x = store()[ym] || (store()[ym] = {});
    x.places = x.places || {};
    x.places[ref] = Object.assign({}, x.places[ref], patch);
  };
  const num = v => { const n = parseFloat(String(v == null ? '' : v).replace(/\s/g, '').replace(/[€$£]|CHF/g, '').replace(',', '.')); return Number.isFinite(n) ? Math.round(n * 100) / 100 : null; };
  window.closeBank = function (ym, ref, v) { const n = num(v); setRec(ym, ref, { bank: n, skip: false, accept: null }); save(); render(); };
  window.closeSame = function (ym, ref) { const pl = closePlaces(ym).find(x => x.ref === ref); if (!pl) return; setRec(ym, ref, { bank: pl.trackr, skip: false, accept: null }); save(); render(); };
  window.closeSkip = function (ym, ref, on) { setRec(ym, ref, { skip: !!on, accept: null }); save(); render(); };
  window.closeAccept = function (ym, ref) {
    const pl = closePlaces(ym).find(x => x.ref === ref); if (!pl) return;
    const st = closePlaceState(pl.trackr, recOf(ym, ref));
    if (st.state === 'gap') { setRec(ym, ref, { accept: st.gap }); save(); render(); }
  };
  window.closeLook = function (ym, ref) {
    const pl = closePlaces(ym).find(x => x.ref === ref); if (!pl) return;
    const st = closePlaceState(pl.trackr, recOf(ym, ref));
    openStatement(ref, { month: ym, gap: st.gap, back: `openMonthClose('${ym}')` });
  };

  /* ---- The window ---- */
  window.openMonthClose = function (ym) {
    ym = ym || monthCloseDue() || monthToClose(todayYmd()) || todayYmd().slice(0, 7);
    ui.modal = { type: 'monthClose', payload: { ym, note: null, tab: 'close' } };
    render();
  };
  const head = t => `<div class="modal-head"><div class="modal-title">${t}</div><button class="close-x" aria-label="Close" onclick="closeModal()">✕</button></div>`;
  const tabs = on => `<div class="seg-row" role="group" aria-label="View" style="margin:0 0 14px;"><button class="seg ${on === 'close' ? 'on' : ''}" onclick="ui.modal.payload.tab='close';render()">The close</button><button class="seg ${on === 'notes' ? 'on' : ''}" onclick="ui.modal.payload.tab='notes';render()">Month notes</button></div>`;
  window.__modalRenderers.monthClose = function (p) {
    const ym = p.ym, x = store()[ym] || {};
    if (p.tab === 'notes') return notesHtml();
    if (x.locked) return closedHtml(p);
    const n = monthNumbers(ym), c = counts(ym), end = monthEnd(ym);
    const note = p.note != null ? p.note : x.note || '';
    const sign = v => `${v > 0 ? '+' : v < 0 ? '−' : ''}${fmtMoney(Math.abs(v))}`;
    const over = ym < todayYmd().slice(0, 7);
    if (!balancesFromTx()) return `${head(`Close ${escHtml(label(ym))}`)}
      <p style="font-size:14px;line-height:1.5;margin:0 0 10px;">To close a month, Trackr needs your balances to follow your transactions: then each balance on the last day can be compared with the bank.</p>
      <div class="modal-actions"><button class="btn ghost" onclick="closeModal()">Not now</button><button class="btn primary" onclick="openBalanceSwitch()">Start the balance check</button></div>`;
    const places = closePlaces(ym), states = places.map(pl => Object.assign({ pl }, closePlaceState(pl.trackr, recOf(ym, pl.ref))));
    const done = states.filter(s => s.done).length, left = states.length - done;
    const row = s => {
      const pl = s.pl, r = recOf(ym, pl.ref), ref = escHtml(pl.ref), m = v => fmtMoney(v, pl.ccy);
      const status = s.state === 'match' ? `<span class="mcl-ok">${ic('check', 13)} Matches</span>`
        : s.state === 'skip' ? `<span class="dim">Ignored this month</span> <button class="link-btn" onclick="closeSkip('${ym}','${ref}',false)">Undo</button>`
        : s.state === 'accept' ? `<span class="dim">Gap of ${m(Math.abs(s.gap))} kept as not explained</span> <button class="link-btn" onclick="closeBank('${ym}','${ref}',${s.gap + pl.trackr})">Change</button>`
        : s.state === 'gap' ? `<div class="mcl-gap"><b>${m(Math.abs(s.gap))} ${s.gap > 0 ? 'more' : 'less'} at the bank</b>
            <div class="mcl-acts"><button class="btn small primary" onclick="closeLook('${ym}','${ref}')">See ${escHtml(monthName(ym))}</button><button class="btn small" onclick="closeAccept('${ym}','${ref}')">Keep it as not explained</button><button class="btn small ghost" onclick="closeSkip('${ym}','${ref}',true)">Ignore this month</button></div></div>`
        : `<div class="mcl-acts"><button class="btn small" onclick="closeSame('${ym}','${ref}')">Same as Trackr</button><button class="btn small ghost" onclick="closeSkip('${ym}','${ref}',true)">Ignore this month</button></div>`;
      return `<div class="mcl-row ${pl.kind === 'pk' ? 'pk' : ''} ${s.done ? 'done' : ''}" data-ref="${ref}">
        <div class="mcl-name"><b>${escHtml(pl.name)}</b><button class="link-btn" onclick="closeLook('${ym}','${ref}')">${pl.moved ? `${pl.mo.rows.length} move${pl.mo.rows.length === 1 ? '' : 's'}` : 'no move'} in ${escHtml(monthName(ym))}</button></div>
        <div class="mcl-nums"><div><span class="eyebrow">Trackr on ${escHtml(shortDay(end))}</span><b class="num">${m(pl.trackr)}</b></div>
          <label class="field mcl-in"><span class="label-text">The bank on ${escHtml(shortDay(end))}</span><input inputmode="decimal" autocomplete="off" placeholder="${escHtml(String(pl.trackr))}" value="${r.bank == null || r.skip ? '' : escHtml(String(r.bank))}" onchange="closeBank('${ym}','${ref}',this.value)" aria-label="What the bank showed for ${escHtml(pl.name)} on ${escHtml(shortDay(end))}"></label></div>
        <div class="mcl-status">${status}</div></div>`;
    };
    const groups = GROUPS.map(([g, title]) => { const list = states.filter(s => s.pl.group === g); return list.length ? `<div class="mcl-group"><div class="eyebrow">${title}</div>${list.map(row).join('')}</div>` : ''; }).join('');
    const extra = [c.toReview ? `<div class="mc-step"><span class="mc-tick"></span><div class="mc-txt"><b>${c.toReview} transaction${c.toReview === 1 ? '' : 's'} to review</b><span class="dim">their category isn't checked yet</span></div><button class="btn small" onclick="closeModal();openToReview()">Look</button></div>` : '',
      c.recurringExpected ? `<div class="mc-step"><span class="mc-tick"></span><div class="mc-txt"><b>${c.recurringExpected} recurring payment${c.recurringExpected === 1 ? '' : 's'} not confirmed</b><span class="dim">confirm them before you close, or they can't be dated in ${escHtml(monthName(ym))} after</span></div><button class="btn small" onclick="closeModal();goPage('budget');setBudgetTab('recurring')">Look</button></div>` : ''].join('');
    return `${head(`Close ${escHtml(label(ym))}`)}
      ${tabs('close')}
      <p class="mcl-intro">${over ? `For each balance, type what the bank app showed on <b>${escHtml(shortDay(end))}</b> (most apps show the balance after each payment). ` : `${escHtml(label(ym))} isn't over yet: you can prepare it, and close it from ${escHtml(shortDay(ymAdd(ym, 1) + '-01'))}. `}A gap is yours to decide: look at the month line by line, keep it as not explained, or ignore that balance this month. Once closed, nothing dated on or before ${escHtml(shortDay(end))} can move a balance until you reopen the month.</p>
      <div class="mc-progress" aria-label="${done} of ${states.length} done"><span style="width:${states.length ? (done / states.length * 100).toFixed(0) : 100}%"></span></div>
      ${groups || '<div class="dim" style="padding:8px 0;">No balance to check this month.</div>'}
      ${extra ? `<div class="mc-steps mcl-extra"><div class="eyebrow">Also worth a look</div>${extra}</div>` : ''}
      <div class="mc-nums">
        <div><span class="eyebrow">In</span><b class="positive">${fmtMoney(n.inc)}</b><small class="dim">${sign(n.inDiff)} vs before</small></div>
        <div><span class="eyebrow">Out</span><b class="negative">${fmtMoney(n.out)}</b><small class="dim">${sign(n.outDiff)} vs before</small></div>
        <div><span class="eyebrow">Kept</span><b>${n.kept == null ? '—' : Math.round(n.kept) + '%'}</b><small class="dim">${fmtMoney(n.inc - n.out)}</small></div>
      </div>
      <label class="field" style="margin-top:14px;"><span class="label-text">A note on this month (only for you)</span><textarea rows="2" placeholder="What went well, what to change next month…" oninput="ui.modal.payload.note=this.value" onchange="monthCloseNote('${ym}',this.value)">${escHtml(note)}</textarea></label>
      <div class="modal-actions mcl-foot">
        <button class="btn ghost" onclick="monthCloseLater('${ym}')">Later</button>
        <button class="btn" onclick="monthCloseAddTx('${ym}')">${ic('plus', 14)} Add a transaction first</button>
        <button class="btn primary" ${over && !left ? '' : 'disabled'} onclick="monthCloseLock('${ym}')">${over ? (left ? `Close ${escHtml(monthName(ym))} (${left} left)` : `Close ${escHtml(monthName(ym))}`) : `Closes from ${escHtml(shortDay(ymAdd(ym, 1) + '-01'))}`}</button>
      </div>`;
  };
  function closedHtml(p) {
    const ym = p.ym, x = store()[ym], end = monthEnd(ym), places = x.places || {};
    const rows = closePlaces(ym).map(pl => {
      const r = places[pl.ref] || {}, m = v => fmtMoney(v, pl.ccy);
      const what = r.how === 'match' ? `${ic('check', 13)} ${m(r.bank)}` : r.how === 'accept' ? `${m(r.bank)} <span class="dim">· ${m(Math.abs(r.gap))} not explained</span>` : r.how === 'skip' ? '<span class="dim">Ignored</span>' : '<span class="dim">Not there at the close</span>';
      return `<button type="button" class="mcl-sum ${pl.kind === 'pk' ? 'pk' : ''}" onclick="openStatement('${escHtml(pl.ref)}',{month:'${ym}',back:&quot;openMonthClose('${ym}')&quot;})"><span>${escHtml(pl.name)}</span><span class="num">${what}</span><span class="dim num">${m(pl.trackr)}</span></button>`;
    }).join('');
    return `${head(`${escHtml(label(ym))} · closed`)}
      ${tabs('close')}
      <p class="mcl-intro">${ic('lock', 13)} Closed on ${escHtml(shortDay(dateToYmd(new Date(x.closedAt || x.at))))}. Nothing dated on or before ${escHtml(shortDay(end))} moves a balance. Tap a balance to see its month line by line.</p>
      <div class="mcl-sum mcl-sum-h dim"><span>Balance</span><span>The bank on ${escHtml(shortDay(end))}</span><span>Trackr now</span></div>
      ${rows}
      ${x.note ? `<p class="mcl-note">${escHtml(x.note)}</p>` : ''}
      <div class="modal-actions"><button class="btn ghost" onclick="monthCloseReopen('${ym}')">${ic('undo', 14)} Reopen ${escHtml(monthName(ym))}</button>${typeof downloadMonthReport === 'function' ? `<button class="btn" onclick="downloadMonthReport('${ym}')">${ic('download', 14)} Report for AI</button>` : ''}<button class="btn primary" onclick="closeModal()">OK</button></div>`;
  }
  function notesHtml() {
    const months = Object.keys(store()).filter(ym => store()[ym] && (store()[ym].locked || store()[ym].at || store()[ym].note)).sort().reverse();
    return `${head('Month notes')}${tabs('notes')}
      ${months.length ? `<div class="mc-journal">${months.map(ym => { const n = monthNumbers(ym), x = store()[ym]; return `<div class="mc-entry"><div class="row-flex"><b>${escHtml(label(ym))}${x.locked ? ` ${ic('lock', 12)}` : ''}</b><span class="dim">${n.kept == null ? '' : `kept ${Math.round(n.kept)}%`}</span></div>${x.note ? `<p>${escHtml(x.note)}</p>` : '<p class="dim">No note.</p>'}<button class="link-btn" onclick="ui.modal.payload.ym='${ym}';ui.modal.payload.tab='close';ui.modal.payload.note=null;render()">Open</button></div>`; }).join('')}</div>`
        : '<div class="empty-state"><div class="sub">Closed months and their notes show here.</div></div>'}`;
  }
  window.monthCloseNote = function (ym, v) {
    const x = store()[ym] || (store()[ym] = {});
    x.note = String(v || '').slice(0, 4000);
    save();
  };
  /* Kept for older buttons: saves the note. */
  window.monthCloseSave = function (ym) { monthCloseNote(ym, ui.modal && ui.modal.payload && ui.modal.payload.note != null ? ui.modal.payload.note : (store()[ym] || {}).note); closeModal(); };
  const tomorrow = () => { const d = appToday(); d.setDate(d.getDate() + 1); return dateToYmd(d); };
  let askedThisSession = false;
  window.monthCloseLater = function (ym) {
    const x = store()[ym] || (store()[ym] = {});
    x.snoozeUntil = tomorrow();
    save(); closeModal();
    if (typeof fxSuccess === 'function') fxSuccess(`I'll ask again tomorrow`);
  };
  window.monthCloseAddTx = function () { askedThisSession = true; closeModal(); openTxForm(); };
  /* Close: the gaps kept become corrections on the last day, then the month is locked. */
  window.monthCloseLock = function (ym) {
    if (!balancesFromTx() || ym >= todayYmd().slice(0, 7)) return;
    const end = monthEnd(ym), places = closePlaces(ym), x = store()[ym] || (store()[ym] = {});
    const states = places.map(pl => Object.assign({ pl }, closePlaceState(pl.trackr, recOf(ym, pl.ref))));
    if (states.some(s => !s.done)) return;
    const first = monthCloseDue(), earlier = first && first < ym ? [first] : [];
    if (earlier.length && !confirm(`${label(earlier[0])} isn't closed yet. Close ${label(ym)} anyway?\n\nIts balances would be locked too.`)) return;
    const accepted = states.filter(s => s.state === 'accept');
    if (!confirm(`Close ${label(ym)}?\n\n${states.filter(s => s.state === 'match').length} match the bank${accepted.length ? `, ${accepted.length} gap${accepted.length === 1 ? '' : 's'} kept as not explained (a correction each, dated ${shortDay(end)})` : ''}${states.some(s => s.state === 'skip') ? `, ${states.filter(s => s.state === 'skip').length} ignored` : ''}.\n\nAfter this, nothing dated on or before ${shortDay(end)} can move a balance until you reopen the month.`)) return;
    const before = JSON.stringify(data), now = new Date().toISOString(), kept = {};
    states.forEach(s => {
      const pl = s.pl, r = recOf(ym, pl.ref), out = { trackr: pl.trackr, bank: s.state === 'skip' ? null : +r.bank, gap: s.state === 'accept' ? s.gap : 0, how: s.state };
      if (s.state === 'accept') {
        const t = balCorrection(pl.ref, s.gap, end, pl.ccy, pl.name, uid('tx'));
        t.description = `Not explained at the close of ${label(ym)}`;
        t.createdAt = now;
        data.budgetTransactions.push(t);
        out.corrId = t.id;
      }
      kept[pl.ref] = out;
    });
    Object.assign(x, { places: kept, locked: true, closedAt: now, at: x.at || now, snoozeUntil: null });
    if (ui.modal && ui.modal.payload && ui.modal.payload.note != null) x.note = String(ui.modal.payload.note).slice(0, 4000);
    save({ closing: true });
    if (typeof offerUndo === 'function') offerUndo(`${label(ym)} closed`, before);
    render();
    if (typeof fxSuccess === 'function') fxSuccess(`${label(ym)} closed`);
    // The month's report for an AI outside Trackr lands in Downloads (month-report.js).
    if (typeof downloadMonthReport === 'function') setTimeout(() => downloadMonthReport(ym, true), 400);
  };
  /* Reopen: this month and every month closed after it. The corrections made at the close stay
     (they're in Budget, marked "not explained": delete them there if you don't want them). */
  window.monthCloseReopen = function (ym) {
    const later = Object.keys(store()).filter(k => k > ym && store()[k] && store()[k].locked).sort();
    if (!confirm(`Reopen ${label(ym)}${later.length ? ` and ${later.map(label).join(', ')}` : ''}?\n\nTransactions dated in ${later.length ? 'those months' : 'it'} can move balances again. What the bank showed stays filled in, so closing again is quick. Corrections made at the close stay in Budget.`)) return;
    const before = JSON.stringify(data), now = new Date().toISOString();
    [ym].concat(later).forEach(k => {
      const x = store()[k];
      const places = {};
      Object.keys(x.places || {}).forEach(ref => { const r = x.places[ref]; places[ref] = r.how === 'skip' ? { skip: true } : { bank: r.bank, accept: null }; });
      Object.assign(x, { locked: false, reopenedAt: now, places });
    });
    save();
    if (typeof offerUndo === 'function') offerUndo(`${label(ym)} reopened`, before);
    render();
  };

  /* ---- Asked from the 1st of the month: a window when the app opens, until done or postponed ---- */
  window.monthCloseAsk = function () {
    const ym = monthCloseDue();
    if (!ym || askedThisSession || ui.modal || document.hidden) return false;
    const x = store()[ym];
    if (x && x.snoozeUntil && x.snoozeUntil > todayYmd()) return false;
    const a = document.activeElement;
    if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return false;
    askedThisSession = true;
    openMonthClose(ym);
    return true;
  };
  setTimeout(() => { try { monthCloseAsk(); } catch (e) { console.error(e); } }, 2500);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) setTimeout(() => { try { monthCloseAsk(); } catch (e) {} }, 800); });
  setInterval(() => { try { monthCloseAsk(); } catch (e) {} }, 30 * 60 * 1000);

  window.__attention.push(() => {
    const ym = monthCloseDue();
    if (!ym) return [];
    const ready = balancesFromTx() ? closePlaces(ym).filter(pl => closePlaceState(pl.trackr, recOf(ym, pl.ref)).done).length : 0;
    return [{ key: 'close:' + ym, icon: `<span class="add-ic" style="width:30px;height:30px;">${ic('lock', 16)}</span>`,
      name: `Close ${label(ym)}`, detail: `Compare each balance with the bank on ${shortDay(monthEnd(ym))}${ready ? ` · ${ready} already done` : ''}.`,
      actions: [{ label: 'Start', onclick: `closeModal();openMonthClose('${ym}')`, primary: true }] }];
  });
  /* The expense form: a date in a closed month says so before you save. */
  window.txLockNoteHtml = function (p) {
    const lock = monthLockDate();
    if (!lock || !p || !p.date || p.date > lock || !balancesFromTx()) return '';
    const ym = p.date.slice(0, 7), shut = monthIsLocked(ym) ? ym : lock.slice(0, 7);
    return `<div class="mcl-formnote">${ic('lock', 13)} <span>${escHtml(label(shut))} is closed: a transaction dated on or before ${escHtml(shortDay(lock))} can't move a balance. Date it after, or <button type="button" class="link-btn" onclick="closeModal();openMonthClose('${shut}')">reopen the month</button>. A name or a category can still change.</span></div>`;
  };
  window.__palette.push(add => { add('Actions', 'Month close', 'Compare your balances with the bank and lock the month', () => openMonthClose(), 'lock'); add('Pages', 'Month notes', 'Your notes on past months', () => { openMonthClose(); ui.modal.payload.tab = 'notes'; render(); }, 'list'); });

  /* ---- Budget → Accounts & close: every balance in the month, each one line by line ---- */
  window.monthCloseViewHtml = function () {
    const m = ui.budgetMonth || appToday(), ym = dateToYmd(m).slice(0, 7), x = store()[ym] || {}, cur = todayYmd().slice(0, 7);
    if (!balancesFromTx()) return `<div class="card"><div class="empty-state"><div class="title">Balances don't follow your transactions yet</div><div class="sub">Switch first: then every balance shows month by month, and each month can be closed.</div><button class="btn primary" style="margin-top:10px;" onclick="openBalanceSwitch()">Start the balance check</button></div></div>`;
    const due = monthCloseDue();
    const status = x.locked ? `<div class="mcv-status ok">${ic('lock', 15)}<span><b>${escHtml(label(ym))} is closed.</b> Every balance was compared with the bank.</span><button class="btn small" onclick="openMonthClose('${ym}')">See the close</button>${typeof downloadMonthReport === 'function' ? `<button class="btn small" onclick="downloadMonthReport('${ym}')">${ic('download', 13)} Report for AI</button>` : ''}</div>`
      : ym < closeFrom() ? `<div class="mcv-status"><span>Month closes start with ${escHtml(label(closeFrom()))}.</span></div>`
      : ym >= cur ? `<div class="mcv-status ${due ? 'due' : ''}"><span>${escHtml(label(ym))} closes from ${escHtml(shortDay(ymAdd(ym, 1) + '-01'))}: Trackr will ask you.${due ? ` <b>${escHtml(label(due))} isn't closed yet.</b>` : ''}</span>${due ? `<button class="btn small primary" onclick="openMonthClose('${due}')">Close ${escHtml(monthName(due))}</button>` : `<button class="btn small ghost" onclick="openMonthClose('${ym}')">Prepare</button>`}</div>`
      : `<div class="mcv-status due"><span><b>${escHtml(label(ym))} isn't closed yet.</b>${due && due !== ym ? ` ${escHtml(label(due))} comes first.` : ''}</span><button class="btn small primary" onclick="openMonthClose('${due && due < ym ? due : ym}')">Close ${escHtml(monthName(due && due < ym ? due : ym))}</button></div>`;
    const places = closePlaces(ym);
    const row = pl => {
      const mo = pl.mo, r = x.locked ? monthCloseRecord(ym, pl.ref) : null, mm = v => fmtMoney(v, pl.ccy);
      const ch = mo ? mo.end - mo.start : 0;
      return `<button type="button" class="mcv-row ${pl.kind === 'pk' ? 'pk' : ''}" onclick="openStatement('${escHtml(pl.ref)}',{month:'${ym}'})">
        <span class="mcv-name"><b>${escHtml(pl.name)}</b><span class="dim">${mo && mo.rows.length ? `${mo.rows.length} move${mo.rows.length === 1 ? '' : 's'}${mo.out ? ` · ${mm(mo.out)} out` : ''}${mo.in ? ` · ${mm(mo.in)} in` : ''}` : 'no move'}</span></span>
        <span class="mcv-nums num"><span class="dim">${mo ? mm(mo.start) : '—'} →</span> <b>${mm(pl.trackr)}</b>${Math.abs(ch) >= 0.005 ? ` <span class="${ch > 0 ? 'positive' : 'negative'}">${ch > 0 ? '+' : '−'}${mm(Math.abs(ch))}</span>` : ''}</span>
        <span class="mcv-ok">${r && r.how !== 'skip' ? ic('check', 14) : ''}</span></button>`;
    };
    const groups = GROUPS.map(([g, title]) => { const list = places.filter(p => p.group === g); return list.length ? `<div class="mcv-group"><div class="eyebrow">${title}</div>${list.map(row).join('')}</div>` : ''; }).join('');
    return `<div class="card mcv">
      <div class="mcv-month"><button class="btn small ghost" aria-label="Month before" onclick="budgetCloseMonth(-1)">${ic('chevronLeft', 15)}</button><b>${escHtml(label(ym))}</b><button class="btn small ghost" aria-label="Month after" ${ym >= cur ? 'disabled' : ''} onclick="budgetCloseMonth(1)">${ic('chevronRight', 15)}</button></div>
      ${status}
      <p class="dim mcv-help">Each balance from the 1st to the last day of the month. Tap one to see every move: when, how much, and the balance after it.</p>
      ${groups || '<div class="dim" style="padding:10px 0;">No balance in this month.</div>'}
    </div>`;
  };
  window.budgetCloseMonth = function (n) { const m = ui.budgetMonth || appToday(); ui.budgetMonth = new Date(m.getFullYear(), m.getMonth() + n, 1); render(); };
  /* For the Budget tile: what waits, or the last month closed. */
  window.monthCloseTile = function () {
    const due = monthCloseDue(), lock = monthLockDate();
    if (due) return { value: `Close ${escHtml(monthName(due))}`, sub: 'compare each balance with the bank', dot: true };
    return { value: lock ? `${escHtml(monthName(lock.slice(0, 7)))} closed` : 'Accounts', sub: lock ? 'every balance month by month, line by line' : `month closes start with ${escHtml(label(closeFrom()))}` };
  };
}
