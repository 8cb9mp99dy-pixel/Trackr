/* ===================== Home you arrange (overhaul, 19 Dec 2026) =====================
 * "Less clutter on screen": the Overview is one column of sections, each with a small header you
 * tap to fold it; "Edit Home" shows, hides and orders them. Kept with your data (layout.js), so the
 * iPhone and the Mac show the same Home. Removed from Home at the user's request (19 Dec 2026):
 * News (still on Watchlist and Crypto), and the side column it had on a computer.
 */
const HOME_SECTIONS = [
  ['ticker', 'Live prices'], ['notes', 'Recap and tips'], ['networth', 'Net worth'], ['tiles', 'At a glance'],
  ['extras', 'More cards'], ['month', 'This month'], ['recent', 'Recent'], ['accounts', 'Accounts'],
];
(function () {
  const title = id => (HOME_SECTIONS.find(x => x[0] === id) || [id, id])[1];
  const ids = () => layoutSectionOrder('home', HOME_SECTIONS.map(x => x[0]));
  /* parts: { id: html }. Empty parts (no recap this week…) draw nothing. */
  window.homeLayoutHtml = function (parts) {
    const out = ids().filter(id => !layoutIsHidden('home', id)).map(id => {
      const html = parts[id];
      if (!html || !String(html).trim()) return '';
      const f = layoutIsCollapsed('home:' + id, false);
      return `<section class="hs ${f ? 'folded' : ''}" data-hs="${id}"><button class="hs-h" onclick="homeFold('${id}')" aria-expanded="${!f}"><span>${escHtml(title(id))}</span>${ic('chevronDown', 16)}</button><div class="hs-b">${html}</div></section>`;
    }).join('');
    return `${out}<button class="btn small ghost hs-edit" onclick="openHomeLayout()">${ic('list', 15)} Edit Home</button>`;
  };
  /* Fold without a redraw: the section closes where it is, and the choice syncs. */
  window.homeFold = function (id) {
    const on = !layoutIsCollapsed('home:' + id, false);
    layoutStore().collapsed['home:' + id] = on;
    const el = document.querySelector(`[data-hs="${id}"]`);
    if (el) { el.classList.toggle('folded', on); el.querySelector('.hs-h').setAttribute('aria-expanded', String(!on)); }
    save();
  };
  window.openHomeLayout = function () { ui.modal = { type: 'homeLayout', payload: {} }; render(); };
  window.homeMove = function (id, d) {
    const list = ids(), i = list.indexOf(id), j = i + d;
    if (i < 0 || j < 0 || j >= list.length) return;
    [list[i], list[j]] = [list[j], list[i]];
    layoutSetSectionOrder('home', list);
    render();
  };
  window.homeShow = function (id, on) { layoutSetHidden('home', id, !on); render(); };
  window.homeReset = function () { const L = layoutStore(); delete L.order.home; delete L.hidden.home; Object.keys(L.collapsed).filter(k => k.startsWith('home:')).forEach(k => delete L.collapsed[k]); save(); render(); };
  window.__modalRenderers.homeLayout = function () {
    const list = ids();
    return `<div class="modal-head"><div class="modal-title">Edit Home</div><button class="close-x" aria-label="Close" onclick="closeModal()">✕</button></div>
      <p class="dim" style="margin:0 0 12px;">Show, hide and order what's on Home. Kept with your data: the iPhone and the Mac show the same.</p>
      <div class="hl-list">${list.map((id, i) => { const off = layoutIsHidden('home', id); return `<div class="hl-row" data-hl="${id}">
        <span class="hl-name ${off ? 'off' : ''}">${escHtml(title(id))}</span>
        <button class="tb-btn" aria-label="Move ${escHtml(title(id))} up" ${i ? '' : 'disabled'} onclick="homeMove('${id}',-1)">${ic('chevronUp', 16)}</button>
        <button class="tb-btn" aria-label="Move ${escHtml(title(id))} down" ${i < list.length - 1 ? '' : 'disabled'} onclick="homeMove('${id}',1)">${ic('chevronDown', 16)}</button>
        <label class="switch-row" style="margin:0;"><input type="checkbox" ${off ? '' : 'checked'} aria-label="Show ${escHtml(title(id))}" onchange="homeShow('${id}', this.checked)"></label>
      </div>`; }).join('')}</div>
      <div class="modal-actions"><button class="btn ghost" onclick="homeReset()">Start over</button><button class="btn primary" onclick="closeModal()">Done</button></div>`;
  };
  window.__palette.push(add => add('Actions', 'Edit Home', 'Show, hide and order the sections of Home', () => openHomeLayout(), 'list'));
})();
