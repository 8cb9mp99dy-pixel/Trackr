/* ===================== Layout, the same on every device =====================
 * Asked for on 19 Dec 2026 (overhaul, phase 1C): which sections show, which are folded, and in
 * what order are kept with your data (data.settings.layout), so the Mac and the iPhone show the
 * same layout. Synced like everything else in the document.
 *
 *   order:     { page: [section ids] }     your order (sections not in it follow, in the app's order)
 *   hidden:    { page: { id: true } }      sections you hid
 *   collapsed: { id: true | false }        folds (no entry = the section's own default)
 *   prefs:     { key: value }              small view choices (the ticker period, the inbox view…)
 *
 * The Budget page's own order stays in settings.budgetLayout (budget-live.js), as before.
 * What used to be kept on one device only moves here once, the first time this runs on it:
 * the Budget charts fold (trackr-budget-charts), the categories fold (trackr-cat-fold), insights
 * you hid (trackr-insights-hidden), the inbox view (trackr-inbox-view) and the ticker period
 * (trackr-ticker-period). Light / dark and "hide amounts" stay per device, on purpose.
 *
 * Pure: layoutMerge (tests/unit/layout.test.js).
 */
/* Your order for the ids the page has now: yours first (ids gone are dropped), new ones after. */
function layoutMerge(saved, ids) {
  const have = new Set(ids || []);
  const mine = Array.from(new Set((saved || []).filter(id => have.has(id))));
  return mine.concat((ids || []).filter(id => !mine.includes(id)));
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { layoutMerge };
} else {
  (function () {
    const obj = v => v && typeof v === 'object' && !Array.isArray(v);
    window.layoutStore = function () {
      const s = data.settings || (data.settings = {});
      if (!obj(s.layout)) s.layout = {};
      ['order', 'hidden', 'collapsed', 'prefs'].forEach(k => { if (!obj(s.layout[k])) s.layout[k] = {}; });
      return s.layout;
    };
    window.layoutSectionOrder = (page, ids) => layoutMerge(layoutStore().order[page], ids);
    window.layoutSetSectionOrder = function (page, ids) { layoutStore().order[page] = (ids || []).slice(); save(); };
    window.layoutIsHidden = (page, id) => !!(layoutStore().hidden[page] || {})[id];
    window.layoutSetHidden = function (page, id, on) {
      const h = layoutStore().hidden, m = h[page] = obj(h[page]) ? h[page] : {};
      if (on) m[id] = true; else delete m[id];
      save();
    };
    window.layoutIsCollapsed = function (id, byDefault) { const c = layoutStore().collapsed; return Object.prototype.hasOwnProperty.call(c, id) ? !!c[id] : !!byDefault; };
    window.layoutSetCollapsed = function (id, on) { layoutStore().collapsed[id] = !!on; save(); };
    window.layoutPref = function (key, byDefault) { const p = layoutStore().prefs; return Object.prototype.hasOwnProperty.call(p, key) ? p[key] : byDefault; };
    window.layoutSetPref = function (key, v) { layoutStore().prefs[key] = v; save(); };

    /* Once per device: what was kept here only moves into the synced layout (never over a choice
       already synced from another device). */
    const MOVED = 'trackr-layout-moved';
    window.layoutMoveDeviceOnly = function () {
      let done = false;
      try { done = localStorage.getItem(MOVED) === '1'; } catch (e) { return false; }
      if (done) return false;
      const L = layoutStore(), get = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
      let changed = false;
      const fold = (key, id) => { const v = get(key); if (v === '1' || v === '0') { if (!(id in L.collapsed)) { L.collapsed[id] = v !== '1'; changed = true; } } };
      fold('trackr-budget-charts', 'budget:charts');
      fold('trackr-cat-fold', 'budget:categories');
      let hid = null; try { hid = JSON.parse(get('trackr-insights-hidden') || 'null'); } catch (e) {}
      if (obj(hid)) { const m = L.hidden.insights = obj(L.hidden.insights) ? L.hidden.insights : {}; Object.keys(hid).forEach(k => { if (hid[k] && !m[k]) { m[k] = true; changed = true; } }); }
      const pref = (key, name) => { const v = get(key); if (v && !(name in L.prefs)) { L.prefs[name] = v; changed = true; } };
      pref('trackr-inbox-view', 'inboxView');
      pref('trackr-ticker-period', 'tickerPeriod');
      try { localStorage.setItem(MOVED, '1'); } catch (e) {}
      if (changed) save();
      return changed;
    };
    setTimeout(() => { try { layoutMoveDeviceOnly(); } catch (e) { console.error('Layout move failed', e); } }, 1500);
  })();
}
