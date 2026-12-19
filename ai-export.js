/* ===================== Export for AI (one Excel file) =====================
 * Its own file, loaded after the pages (uses their globals: wealthAssetRows, goalState,
 * activeRecurringSeries, loanModel, TrackrExcelBackup…).
 *
 * Settings → Backup & Restore → "Export for AI" (and More → "All my data in Excel"): one workbook
 * an AI (or you) can read and analyse. Unlike the Excel backup it's made for reading, not for
 * restoring:
 *   - a "Read me" sheet explaining every sheet, the conventions (EUR, signs, dates) and what
 *     isn't counted (the invested loan is not the user's money), plus questions to ask;
 *   - Summary (today's numbers and averages), Monthly, Monthly by category;
 *   - every transaction, with its amount in EUR and signed, year / month / weekday columns;
 *   - everything owned today with its value, cost and gain; accounts, pockets, recurring items,
 *     goals, net worth history; then the detailed sheets of the Excel backup (positions, crypto,
 *     staking, loans, debts…).
 * Dates are text (YYYY-MM-DD) so no tool reads them differently. Real amounts are written even
 * when the eye hides them on screen, so it asks first in that case.
 */
(function () {
  const r2 = n => (n == null || !isFinite(+n) ? '' : Math.round(+n * 100) / 100);
  const pct = n => (n == null || !isFinite(+n) ? '' : Math.round(+n * 10) / 10);
  const str = v => (v == null ? '' : String(v));
  const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const safe = (fn, fallback) => { try { return fn(); } catch (e) { return fallback; } };

  function catLabel(t) {
    if (t.type === 'transfer') return ['', ''];
    const c = categoryById(t.type, t.categoryId);
    const s = c && t.subCategoryId ? (c.subcategories || []).find(x => x.id === t.subCategoryId) : null;
    return [c ? c.name : '', s ? s.name : ''];
  }
  const placeLabel = ref => { if (!ref) return ''; const e = transferEndpoint(ref); return e ? e.label : ref; };
  const signedEUR = t => (t.type === 'transfer' ? 0 : toEUR(t.type === 'income' ? +t.amount || 0 : -(+t.amount || 0), t.currency));

  function transactionsSheet(txs) {
    const pm = id => ((data.paymentMethods || []).find(p => p.id === id) || {}).name || '';
    return ['Transactions', ['Date', 'Year', 'Month', 'Weekday', 'Type', 'Category', 'Sub-category', 'Name', 'Amount', 'Currency', 'Amount EUR', 'Signed EUR', 'Account', 'Pocket', 'Paid with', 'From', 'To', 'Recurring', 'Added by the app', 'Place', 'Note', 'Impact'],
      txs.map(t => {
        const [c, s] = catLabel(t), d = ymdToDate(t.date);
        return [str(t.date), d.getFullYear(), str(t.date).slice(0, 7), WEEKDAYS[d.getDay()], t.type, c, s, str(t.comment), r2(t.amount), str(t.currency), r2(txEUR(t)), r2(signedEUR(t)),
          t.accountId ? (accountById(t.accountId) || {}).name || '' : '', (txPocket(t) || {}).name || '', pm(t.paymentMethodId), placeLabel(t.from), placeLabel(t.to),
          t.recurringId || t.nature === 'Fixed' ? 'yes' : 'no', t.auto ? 'yes' : 'no', str(t.location), str(t.description), str(t.impact)];
      })];
  }
  function monthlySheets(txs) {
    const by = {}, byCat = {}, byCatMonth = {};
    txs.forEach(t => {
      const m = str(t.date).slice(0, 7); if (!m) return;
      const o = by[m] = by[m] || { income: 0, expense: 0, invested: 0, count: 0 };
      const eur = txEUR(t);
      o.count++;
      if (t.type === 'income') o.income += eur;
      else if (t.type === 'expense') o.expense += eur;
      if (txInvestSign(t)) o.invested += txInvestSign(t) * eur;
      if (t.type !== 'transfer') {
        const [c, s] = catLabel(t), k = [m, t.type, c, s].join('|');
        const x = byCat[k] = byCat[k] || { m, type: t.type, c, s, sum: 0, n: 0 };
        x.sum += eur; x.n++;
        if (t.type === 'expense') { const y = byCatMonth[m] = byCatMonth[m] || {}; y[c || 'No category'] = (y[c || 'No category'] || 0) + eur; }
      }
    });
    const months = Object.keys(by).sort();
    const monthly = ['Monthly', ['Month', 'Income EUR', 'Spending EUR', 'Net EUR', 'Savings rate %', 'Invested EUR (to brokers / exchanges, net)', 'Transactions'],
      months.map(m => { const o = by[m]; return [m, r2(o.income), r2(o.expense), r2(o.income - o.expense), o.income > 0 ? pct((o.income - o.expense) / o.income * 100) : '', r2(o.invested), o.count]; })];
    const cats = ['Monthly by category', ['Month', 'Type', 'Category', 'Sub-category', 'Total EUR', 'Transactions'],
      Object.values(byCat).sort((a, b) => (a.m < b.m ? -1 : a.m > b.m ? 1 : b.sum - a.sum)).map(x => [x.m, x.type, x.c, x.s, r2(x.sum), x.n])];
    return { monthly, cats, by, months, byCatMonth };
  }
  function summarySheet(M) {
    const rows = [];
    const add = (k, v, note) => rows.push([k, v, note || '']);
    const thisMonth = todayYmd().slice(0, 7);
    const done = M.months.filter(m => m < thisMonth);
    const avg = (n, key) => { const ms = done.slice(-n); return ms.length ? r2(ms.reduce((s, m) => s + (key === 'net' ? M.by[m].income - M.by[m].expense : M.by[m][key]), 0) / ms.length) : ''; };
    add('Made on', todayYmd(), 'All amounts in EUR unless a column says otherwise.');
    add('Net worth', r2(safe(() => netWorthTotal(), '')), 'Bank accounts + pockets + investments + crypto + broker/exchange cash + things you own (losing value each year) − debts. The invested bank loan is NOT included (see below).');
    add('Bank accounts and pockets', r2(safe(() => bankTotal(), '')), 'Accounts counted in totals.');
    add('Investments (incl. crypto and broker cash)', r2(safe(() => portfolioValue(), '')), 'At the latest known prices.');
    add('Invested amount (cost)', r2(safe(() => investedTotal(), '')), 'What was paid for the holdings still owned.');
    add('Unrealised gain', r2(safe(() => portfolioPL(), '')), '');
    add('Debts typed by hand', r2(safe(() => manualLiabilitiesTotal(), '')), '');
    (typeof loanList === 'function' ? loanList() : []).forEach(L => {
      const m = safe(() => loanModel(L), null);
      if (m) add(`Loan "${L.name || 'Loan'}" (NOT counted in net worth)`, r2(m.debtNow), `Owed today. Its separate portfolio is worth ${r2(m.valueNow)} EUR. Borrowed money invested apart: not the user's money.`);
    });
    [3, 6, 12].forEach(n => {
      add(`Average monthly income, last ${n} full months`, avg(n, 'income'));
      add(`Average monthly spending, last ${n} full months`, avg(n, 'expense'));
      add(`Average monthly net, last ${n} full months`, avg(n, 'net'));
    });
    const series = safe(() => activeRecurringSeries(), []);
    const fixed = type => r2(series.filter(x => x.model.type === type).reduce((s, x) => s + toEUR(+x.perMonth || 0, x.model.currency), 0));
    add('Fixed income per month (recurring)', fixed('income'));
    add('Fixed spending per month (recurring)', fixed('expense'));
    add('Moved per month by recurring transfers', fixed('transfer'));
    add('Transactions in the file', (data.budgetTransactions || []).length, `From ${M.months[0] || '—'} to ${M.months[M.months.length - 1] || '—'}.`);
    return ['Summary', ['What', 'Value', 'Note'], rows];
  }
  function ownedSheet() {
    const rows = safe(() => wealthAssetRows(), []).filter(r => !r.loan);
    const total = rows.reduce((s, r) => s + (+r.value || 0), 0) || 1;
    return ['Everything I own', ['Name', 'Type', 'Where', 'Value EUR', 'Cost EUR', 'Gain EUR', 'Gain %', 'Share of total %', 'Detail'],
      rows.sort((a, b) => b.value - a.value).map(r => {
        const cost = r.cost != null ? +r.cost : null;
        return [str(r.name), str(r.type), str(r.institution), r2(r.value), cost != null ? r2(cost) : '', cost != null ? r2(r.value - cost) : '', cost ? pct((r.value - cost) / cost * 100) : '', pct(r.value / total * 100), str(r.sub)];
      })];
  }
  function accountsSheets() {
    const accs = ['Accounts', ['Name', 'Kind', 'Currency', 'Main balance', 'Pockets total', 'Total', 'Total EUR', 'Counted in totals', 'Balance last checked'],
      (data.accounts || []).map(a => { const p = (a.pockets || []).reduce((s, x) => s + (+x.amountSaved || 0), 0), tot = (+a.balance || 0) + p;
        return [a.name, a.kind === 'cash' ? 'cash wallet' : 'bank account', a.currency, r2(a.balance), r2(p), r2(tot), r2(toEUR(tot, a.currency)), a.visibleInTotals ? 'yes' : 'no', str(a.balanceCheckedAt).slice(0, 10)]; })];
    const pockets = ['Pockets', ['Account', 'Pocket', 'Saved', 'Target', '% of target'],
      (data.accounts || []).flatMap(a => (a.pockets || []).map(p => [a.name, p.name, r2(p.amountSaved), r2(p.targetAmount), +p.targetAmount > 0 ? pct(p.amountSaved / p.targetAmount * 100) : '']))];
    return [accs, pockets];
  }
  function recurringSheet() {
    const ym = todayYmd().slice(0, 7);
    return ['Recurring', ['Name', 'Type', 'Category', 'Amount', 'Currency', 'Amount EUR', 'Repeats', 'EUR per month', 'Day of month', 'Account / from → to', 'Next date', 'This month'],
      safe(() => activeRecurringSeries(), []).map(x => {
        const t = x.model, [c] = catLabel(t);
        const st = typeof recurringMonthState === 'function' ? safe(() => recurringMonthState(x, ym), null) : null;
        return [str(t.comment), t.type, c, r2(t.amount), str(t.currency), r2(txEUR(t)), recurLabel(x.st), r2(toEUR(+x.perMonth || 0, t.currency)), x.st.day,
          t.type === 'transfer' ? `${placeLabel(t.from)} → ${placeLabel(t.to)}` : t.accountId ? (accountById(t.accountId) || {}).name || '' : '', str(x.next),
          st && typeof RECURRING_STATE_LABEL !== 'undefined' ? RECURRING_STATE_LABEL[st.state] : ''];
      })];
  }
  function goalsSheet() {
    return ['Goals', ['Goal', 'Target EUR', 'Saved now EUR', 'Progress %', 'Left EUR', 'Aim date', 'Monthly amount', 'Status'],
      (data.goals || []).map(g => { const s = typeof goalState === 'function' ? safe(() => goalState(g), {}) : {};
        return [str(g.name), r2(s.target != null ? s.target : g.target), r2(s.current), pct(s.pct), r2(s.left), str(g.targetDate), r2(s.perMonth != null ? s.perMonth : g.monthly), str(s.status)]; })];
  }
  function historySheet() {
    const hist = (typeof historyLive === 'function' ? historyLive() : data.history || []);
    const types = Array.from(new Set(hist.flatMap(h => Object.keys(h.byType || {})))).sort();
    return ['Net worth history', ['Date', 'Net worth EUR', 'Investments EUR'].concat(types.map(t => t + ' EUR')),
      hist.map(h => [h.date, r2(h.netWorth), r2(h.portfolioValue)].concat(types.map(t => r2((h.byType || {})[t])))) ];
  }
  function rulesSheet() {
    return ['Rules', ['If the name', 'Text', 'Only for', 'Amount from', 'Amount to', 'Then category', 'Rename to', 'Mark recurring'],
      (data.txRules || []).map(r => { const w = r.when || {}, t = r.then || {}; const c = t.categoryId ? categoryById(w.type || 'expense', t.categoryId) || categoryById('income', t.categoryId) : null;
        return [({ is: 'is', starts: 'starts with', contains: 'contains' })[w.op] || 'contains', str(w.text), str(w.type), r2(w.min), r2(w.max), c ? c.name : '', str(t.comment), t.nature ? 'yes' : '']; })];
  }
  function invoicesSheet() {
    return ['Invoices', ['Number', 'Client', 'Invoice date', 'Due date', 'Before VAT', 'VAT %', 'VAT', 'Total', 'Status', 'Paid on', 'Note'],
      invoiceList().map(i => [str(i.number), str(i.client), str(i.issueDate), str(i.dueDate), r2(i.net), +i.vatRate || 0, r2(invoiceVat(i)), r2(invoiceGross(i)), invoiceState(i), str(i.paidDate), str(i.note)])];
  }
  function vatSheet() {
    const ys = Array.from(new Set(invoiceList().map(i => +String(i.issueDate).slice(0, 4)).concat([appToday().getFullYear()]))).filter(Boolean).sort();
    const rows = [];
    ys.forEach(y => [1, 2, 3, 4].forEach(q => { const Q = vatQuarter(y, q); if (Q.from > todayYmd()) return; rows.push([Q.key, Q.from, Q.to, Q.deadline, r2(Q.fromInvoices), r2(Q.fromIncome), r2(Q.deductible), r2(Q.due), Q.paid ? 'yes' : 'no', Q.paid ? str(Q.paid.date) : '']); }));
    return ['VAT', ['Quarter', 'From', 'To', 'Deadline', 'VAT on invoices', 'VAT in income without invoice', 'VAT on business expenses', 'To pay', 'Paid', 'Paid on'], rows];
  }
  const SHEET_GUIDE = {
    'Charts': 'Real Excel charts: money in and out per month, net worth at the end of each month, where the money went over the last 12 months. They are drawn from the cells beside them.',
    'Summary': "Today's key numbers and monthly averages. Start here.",
    'Monthly': 'One row per month: income, spending, net, savings rate, money sent to investments.',
    'Monthly by category': 'One row per month × category × sub-category: totals, to compare spending over time.',
    'Transactions': 'Every income, expense and transfer. "Signed EUR": income +, spending −, transfers 0 (money only moved between the user\'s own places).',
    'Everything I own': 'Every place money sits today, with value, cost and gain (bank accounts, holdings, coins, cash at brokers).',
    'Accounts': 'Bank accounts and the cash wallet, with their pockets total.',
    'Pockets': 'Savings pockets inside bank accounts, with targets.',
    'Recurring': 'Recurring income, bills and transfers, how often each comes, and how this month went.',
    'Goals': 'Savings goals and progress.',
    'Net worth history': 'One row per day the app was opened: net worth and value by asset type.',
    'Rules': 'The user\'s automatic categorisation rules.',
    'Invoices': 'Freelance invoices: amounts before VAT, VAT, totals and whether they were paid.',
    'VAT': 'VAT per quarter: collected, deductible, to pay, deadline (Dutch rule), paid or not. The user\'s only tax is VAT on freelance work.',
  };
  function readMe(sheets, txs) {
    const rows = [
      ['Trackr: all my data, for analysis'], [],
      ['Made on', new Date().toISOString().slice(0, 16).replace('T', ' ')],
      ['Person', 'One person living in the EU; base currency EUR.'],
      ['Period', `${txs.length ? txs[txs.length - 1].date : '—'} to ${txs.length ? txs[0].date : '—'} (${txs.length} transactions)`], [],
      ['How to read it'],
      ['Currency', 'Amounts are in EUR unless a column names another currency. "… EUR" columns are converted at today\'s exchange rate.'],
      ['Signs', 'In Transactions, "Amount" is always positive; "Signed EUR" is + for income, − for spending, 0 for transfers.'],
      ['Transfers', 'Money moved between the user\'s own accounts, pockets, brokers and exchanges. Not income, not spending. Transfers to brokers/exchanges = money invested.'],
      ['Dates', 'Text in YYYY-MM-DD form.'],
      ['The loan', 'A bank loan whose money is invested apart is NOT the user\'s money: it is left out of net worth on purpose. It appears only in Summary, Loans and Loan portfolio.'],
      ['Added by the app', 'Recurring items are added automatically on their day; "Added by the app = yes" means not confirmed from a bank statement.'], [],
      ['Sheets'],
      ...sheets.map(([name]) => [name, SHEET_GUIDE[name] || 'Detail sheet from the app (raw values as typed).']), [],
      ['Questions to ask'],
      ['1', 'Where does my money go each month, and which categories grew the most over the last 6 months?'],
      ['2', 'What is my real savings rate, and how much do I invest each month on average?'],
      ['3', 'Which recurring costs could I cut, and how much would that save per year?'],
      ['4', 'Is my mix of investments diversified? What is my biggest risk?'],
      ['5', 'At my current pace, when do I reach each goal?'],
      ['6', 'Anything unusual: one-off big expenses, months that stand out, subscriptions that went up?'], [],
      ['Private', 'This file holds all of the user\'s financial data. Share it only with tools you trust.'],
    ];
    return rows;
  }
  function sheetFrom(header, rows) {
    const ws = XLSX.utils.aoa_to_sheet([header].concat(rows.length ? rows : [['(empty)']]));
    ws['!cols'] = header.map((h, i) => ({ wch: Math.min(48, Math.max(String(h).length + 2, ...rows.slice(0, 300).map(r => String(r[i] == null ? '' : r[i]).length + 1))) }));
    if (rows.length) ws['!autofilter'] = { ref: XLSX.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: rows.length, c: header.length - 1 } }) };
    ws['!freeze'] = { xSplit: 0, ySplit: 1 };
    return ws;
  }
  /* Every sheet as [name, header, rows], newest transactions first (the workbook reads these). */
  function allSheets() {
    const txs = (data.budgetTransactions || []).filter(t => t.date && t.date <= todayYmd()).slice().sort((a, b) => (a.date < b.date ? 1 : -1));
    const M = monthlySheets(txs);
    const mine = [summarySheet(M), M.monthly, M.cats, transactionsSheet(txs), ownedSheet()].concat(accountsSheets(), [recurringSheet(), goalsSheet(), historySheet(), rulesSheet()]);
    if (typeof invoiceList === 'function' && invoiceList().length) mine.push(invoicesSheet(), vatSheet());
    // Feature files add their own sheets: [name, header, rows, what it holds].
    runHooks('__aiSheets', f => { const sh = f(); if (sh && sh[2] && sh[2].length) { mine.push(sh.slice(0, 3)); if (sh[3]) SHEET_GUIDE[sh[0]] = sh[3]; } });
    // The detailed sheets of the Excel backup, minus the ones rebuilt above.
    const skip = new Set(['Accounts', 'Pockets', 'Transactions', 'Goals', 'Net worth history']);
    const more = typeof TrackrExcelBackup !== 'undefined' ? TrackrExcelBackup.readableSheets(data).filter(([n]) => !skip.has(n)) : [];
    return { all: mine.concat(more), txs, M };
  }
  /* "Charts": the last 24 months (in, out, net, net worth at the month's end) and where the money
     went over the last 12 months, with real Excel charts drawn from these cells (xlsx-charts.js,
     added once the file is written). Returns the sheet and the charts that go on it. */
  function chartsSheet(M) {
    const months = M.months.filter(m => m <= todayYmd().slice(0, 7)).slice(-24);
    const hist = (typeof historyLive === 'function' ? historyLive() : data.history || []).filter(h => h.date && isFinite(+h.netWorth)).slice().sort((a, b) => (a.date < b.date ? -1 : 1));
    const nwAt = m => { let v = ''; hist.forEach(h => { if (h.date.slice(0, 7) <= m) v = r2(h.netWorth); }); return v; };
    const from = (() => { const d = ymdToDate(todayYmd()); d.setDate(1); d.setMonth(d.getMonth() - 11); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; })();
    const spent = {};
    Object.keys(M.byCatMonth).forEach(m => { if (m >= from) Object.entries(M.byCatMonth[m]).forEach(([c, v]) => { spent[c] = (spent[c] || 0) + v; }); });
    const cats = Object.entries(spent).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).slice(0, 12);
    const rows = [['Month', 'Income EUR', 'Spending EUR', 'Net EUR', 'Net worth EUR (end of month)', '', 'Spending by category, last 12 months', 'Total EUR']];
    const n = Math.max(months.length, cats.length);
    for (let i = 0; i < n; i++) {
      const m = months[i], o = m ? M.by[m] : null, c = cats[i];
      rows.push([m || '', o ? r2(o.income) : '', o ? r2(o.expense) : '', o ? r2(o.income - o.expense) : '', m ? nwAt(m) : '', '', c ? c[0] : '', c ? r2(c[1]) : '']);
    }
    const ws = XLSX.utils.aoa_to_sheet(rows);
    ws['!cols'] = [{ wch: 10 }, { wch: 12 }, { wch: 13 }, { wch: 11 }, { wch: 26 }, { wch: 2 }, { wch: 34 }, { wch: 11 }];
    const charts = [], k = months.length + 1;
    if (months.length) {
      charts.push({ type: 'col', title: 'Money in and out per month', cat: `'Charts'!$A$2:$A$${k}`, series: [
        { name: "'Charts'!$B$1", val: `'Charts'!$B$2:$B$${k}`, color: '2A78D6' },
        { name: "'Charts'!$C$1", val: `'Charts'!$C$2:$C$${k}`, color: 'EB6834' }] });
      if (months.some(m => nwAt(m) !== '')) charts.push({ type: 'line', title: 'Net worth at the end of each month', cat: `'Charts'!$A$2:$A$${k}`, series: [{ name: "'Charts'!$E$1", val: `'Charts'!$E$2:$E$${k}`, color: '6250D6' }] });
    }
    if (cats.length) charts.push({ type: 'bar', title: 'Where the money went (last 12 months)', cat: `'Charts'!$G$2:$G$${cats.length + 1}`, series: [{ name: "'Charts'!$H$1", val: `'Charts'!$H$2:$H$${cats.length + 1}`, color: '00968F' }] });
    charts.forEach((ch, i) => { ch.from = { col: 9, row: i * 18 }; ch.to = { col: 19, row: i * 18 + 17 }; });
    return { ws, charts };
  }
  /* The workbook, without saving it (also used by the tests). wb.trackrCharts: the charts for
     sheet 2 ("Charts"), added to the bytes by trackrAiBytes. */
  window.buildAiWorkbook = function () {
    const { all, txs, M } = allSheets();
    const wb = XLSX.utils.book_new();
    const rm = XLSX.utils.aoa_to_sheet(readMe([['Charts']].concat(all), txs));
    rm['!cols'] = [{ wch: 26 }, { wch: 110 }];
    XLSX.utils.book_append_sheet(wb, rm, 'Read me');
    const ch = chartsSheet(M);
    XLSX.utils.book_append_sheet(wb, ch.ws, 'Charts');
    wb.trackrCharts = ch.charts;
    all.forEach(([name, header, rows]) => XLSX.utils.book_append_sheet(wb, sheetFrom(header, rows), name.slice(0, 31)));
    return wb;
  };
  /* The file's bytes, with the charts on "Charts" (sheet 2). If adding them fails, the workbook
     still goes out without them. */
  window.trackrAiBytes = function (wb) {
    const bytes = XLSX.write(wb, { bookType: 'xlsx', type: 'array', compression: true });
    if (typeof xlsxAddCharts !== 'function' || !(wb.trackrCharts || []).length) return bytes;
    try { return xlsxAddCharts(XLSX, bytes, 2, wb.trackrCharts); } catch (e) { console.warn('Charts left out of the export', e); return bytes; }
  };
  window.exportForAI = async function () {
    if (typeof privacyOn === 'function' && privacyOn() && !confirm('Amounts are hidden on screen, but this file will contain the real amounts. Make it anyway?')) return;
    try {
      const wb = buildAiWorkbook();
      const bytes = trackrAiBytes(wb);
      const name = `Trackr-all-data-${todayYmd()}.xlsx`;
      const blob = new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      if (typeof safetyToast === 'function') safetyToast(`<span>Downloaded ${escHtml(name)}: ${wb.SheetNames.length} sheets. Keep it private.</span>`, { ms: 6000 });
    } catch (e) {
      console.error('Export for AI failed', e);
      alert("The file couldn't be made: " + (e.message || e));
    }
  };
})();
