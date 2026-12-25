/* ---------- Original icon set (24px strokes) ---------- */
const ICONS = {
  gate: '<path d="M5 21V10l7-7 7 7v11"/><path d="M9 21v-8l3-3 3 3v8"/>',
  archive: '<path d="M4 5.5 12 3l8 2.5M4 5.5V19l8 2 8-2V5.5"/><path d="M12 8v13M8 9.5 6.5 9M16 9.5l1.5-.5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', oracle: '<path d="M2.5 12S6 6 12 6s9.500 6 9.500 6-3.500 6-9.500 6-9.500-6-9.500-6Z"/><path d="m12 9 3 3-3 3-3-3z"/>',
  hunter: '<path d="M12 3 4.500 6v6c0 4.500 3.200 7.500 7.500 9 4.300-1.500 7.500-4.500 7.500-9V6z"/><path d="m8.500 12.500 3.500-4 3.500 4M8.500 16l3.500-4 3.500 4"/>',
  gear: '<path d="m12 3 2 2.700 3.300-.6.6 3.300L20.500 10.500 19 13.500l1 3.200-3.200 1L15 20.500l-3-1.500-3 1.500-1.800-2.800-3.200-1 1-3.200-1.500-3 2.600-2.100.6-3.300 3.300.6z"/><circle cx="12" cy="12" r="2.800"/>',
  search: '<circle cx="10.500" cy="10.500" r="6"/><path d="m15 15 5.500 5.500"/>', close: '<path d="m6 6 12 12M18 6 6 18"/>', back: '<path d="m14.500 5-7 7 7 7"/>', next: '<path d="m9.500 5 7 7-7 7"/>',
  star: '<path d="m12 3.500 2.300 6.200 6.200 2.300-6.200 2.300L12 20.500l-2.300-6.200L3.500 12l6.200-2.300z"/>', more: '<circle cx="5.500" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="18.500" cy="12" r="1"/>',
  undo: '<path d="M8 5 4 9l4 4"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>', filter: '<path d="M4 6h16M7 12h10M10 18h4"/>', grid: '<path d="M4 4h6v7H4zM14 4h6v7h-6zM4 14h6v6H4zM14 14h6v6h-6z"/>', list: '<path d="M4 6h2M10 6h10M4 12h2M10 12h10M4 18h2M10 18h10"/>',
  check: '<path d="m4.500 12.500 5 5 10-11"/>', edit: '<path d="M4 20l1-4.500L16 4.500 19.500 8 8.500 19z"/>', trash: '<path d="M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13"/>', link: '<path d="M13.500 5H19v5.500M19 5l-8.500 8.500"/><path d="M16 14v5H5V8h5"/>',
  shield: '<path d="M12 3 4.500 6v6c0 4.500 3.200 7.500 7.500 9 4.300-1.500 7.500-4.500 7.500-9V6z"/><path d="M8 12h8"/>', fragment: '<path d="M12 3 5 9l2.500 11h9L19 9z"/><path d="m5 9 7 3 7-3M12 12v8"/>', copy: '<path d="M9 9h11v11H9z"/><path d="M15 9V4H4v11h5"/>',
  map: '<circle cx="6" cy="7" r="2"/><circle cx="17.500" cy="5.500" r="1.500"/><circle cx="13" cy="13" r="2.500"/><circle cx="5.500" cy="18" r="1.500"/><circle cx="19" cy="18.500" r="2"/><path d="m7.700 8.200 3.200 3M14.200 10.800l2.500-4M10.800 14.300 7 17M15.300 14.200l2.300 2.800"/>',
  backlog: '<path d="M6 3.500h12v17l-6-4-6 4z"/><path d="M12 7v5M9.500 9.500h5"/>', grave: '<path d="M7 20V10a5 5 0 0 1 10 0v10M4 20.500h16"/><path d="M12 9v6M10 11h4"/>', up: '<path d="m5 14.500 7-7 7 7"/>', down: '<path d="m5 9.500 7 7 7-7"/>', drag: '<path d="M5 9h14M5 15h14"/>',
  image: '<path d="M4 5h16v14H4z"/><path d="m4 16 5-5 4 4 2.500-2.500L20 17"/><circle cx="15.500" cy="9" r="1.200"/>', play: '<path d="M8 5v14l11-7z"/>', dice: '<path d="M12 2.500 20 7v10l-8 4.500L4 17V7z"/><path d="M4 7l8 4.500L20 7M12 11.500V21"/>',
};
const icon = (n, c = '') => raw(`<svg class="ic ${c}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n]}</svg>`);
/* The AKASHA mark: a gate standing inside an open eye. */
const MARK = '<path d="M4 32S15 13 32 13s28 19 28 19-11 19-28 19S4 32 4 32Z"/><path d="M22 47V29L32 17l10 12v18"/><path d="M32 25v20M27 35l5-5 5 5"/><path d="M32 4v5M32 55v5"/>';
const mark = (c = '') => raw(`<svg class="mark ${c}" viewBox="0 0 64 64" aria-hidden="true">${MARK}</svg>`);

/* ---------- Sigils: every title has its own, drawn from its name. The number of sides tells the medium. ---------- */
const poly = (n, r, rot = 0, step = 1) => { const p = []; for (let i = 0; i < n; i++) { const a = rot + i * step * 2 * Math.PI / n - Math.PI / 2; p.push((Math.cos(a) * r).toFixed(2) + ',' + (Math.sin(a) * r).toFixed(2)); } return p.join(' '); };
const sigilCache = new Map();
function sigil(seed, sides = 6) {
  const key = seed + sides; if (sigilCache.has(key)) return sigilCache.get(key);
  const r = rng(hash(seed)), n = sides, a = r() * Math.PI, P = [];
  P.push(`<polygon points="${poly(n, 40, 0)}"/>`, `<polygon points="${poly(n, 40, Math.PI / n)}" opacity=".45"/>`);
  if (n > 4) { const st = n % 2 && r() > .4 ? 2 : n > 6 && n % 3 ? 3 : 0; if (st) P.push(`<polygon points="${poly(n, 34, 0, st)}" opacity=".8"/>`); }
  const ir = 14 + r() * 10; P.push(`<circle r="${ir.toFixed(1)}"/>`);
  const k = 3 + Math.floor(r() * 4); P.push(`<polygon points="${poly(k, ir, a)}"/>`);
  const m = 2 + Math.floor(r() * 5); for (let i = 0; i < m; i++) { const b = a + i * 2 * Math.PI / m; P.push(`<path d="M${(Math.cos(b) * (ir + 3)).toFixed(1)} ${(Math.sin(b) * (ir + 3)).toFixed(1)}L${(Math.cos(b) * 33).toFixed(1)} ${(Math.sin(b) * 33).toFixed(1)}"/>`); if (r() > .45) P.push(`<circle class="f" cx="${(Math.cos(b) * 36).toFixed(1)}" cy="${(Math.sin(b) * 36).toFixed(1)}" r="1.600"/>`); }
  P.push(`<circle class="f" r="${(2 + r() * 3).toFixed(1)}"/>`);
  const s = P.join(''); if (sigilCache.size > 2000) sigilCache.clear(); sigilCache.set(key, s); return s;
}
const sigilSvg = (seed, sides, c = '') => raw(`<svg class="sigil ${c}" viewBox="-50 -50 100 100" aria-hidden="true">${sigil(seed, sides)}</svg>`);
const cover = (t, c = '') => html`<span class="cover ${c}" style="--tilt:${hash(t.id) % 360}deg">${sigilSvg(t.title, MEDIA[t.medium].sides)}${t.artId ? html`<img data-art="${t.artId}" alt="">` : ''}</span>`;
/* The progress ring. Solid arc = known share. Broken ring = the total is unknown. Double ring = finished. */
function ring(t, c = '') {
  const p = percentOf(t), k = t.status === 'completed' ? 'done' : t.status === 'caughtup' ? 'caught' : p === null ? 'open' : '';
  return raw(`<svg class="ring ${c} ${k}" viewBox="0 0 120 120" aria-hidden="true"><circle class="tk" cx="60" cy="60" r="56"/>${k === 'open' ? '' : `<circle class="ar" pathLength="100" cx="60" cy="60" r="56" stroke-dasharray="${k === 'caught' ? '97 3' : (p ?? 100).toFixed(1) + ' 200'}"/>`}${k === 'done' ? '<circle class="in" cx="60" cy="60" r="51"/>' : ''}</svg>`);
}
const bar = t => { const p = percentOf(t); return t.status === 'caughtup' ? raw('<span class="bar caught"><i></i></span>') : p === null ? raw('<span class="bar open"></span>') : raw(`<span class="bar"><i style="width:${p.toFixed(1)}%"></i></span>`); };

/* ---------- Toasts and sheets ---------- */
let toastTimer, toastAt = 0;
function toast(msg, actions = [], ms = 6000) {
  const host = $('#toast'); toastAt = Date.now(); actions = actions.filter(Boolean).slice(0, 2);
  host.innerHTML = html`<p>${msg}</p>${actions.map((a, i) => html`<button type="button" data-ta="${i}">${a.label}</button>`)}`.s;
  $$('[data-ta]', host).forEach(b => b.onclick = () => { hide(); actions[+b.dataset.ta].run(); });
  const hide = () => { host.classList.remove('on'); try { host.hidePopover && host.hidePopover(); } catch {} };
  try { if (host.hidePopover) { try { host.hidePopover(); } catch {} host.showPopover(); } } catch {}
  host.classList.remove('on'); void host.offsetWidth; host.classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(hide, ms);
}
/* Sheets are native dialogs, so focus is held inside and Escape or the Android back button closes them. */
function sheet(title, body, { cls = '', onclose, foot } = {}) {
  const d = document.createElement('dialog'); d.className = 'sheet ' + cls; d.setAttribute('aria-label', title);
  d.innerHTML = html`<div class="sh"><h2>${title}</h2><button type="button" class="icb" data-act="close" aria-label="Close">${icon('close')}</button></div><div class="sb">${body}</div>${foot ? html`<div class="sf">${foot}</div>` : ''}`.s;
  document.body.append(d);
  d.addEventListener('input', e => { if (e.target.closest('form')) d.dataset.dirty = '1'; });
  const tryClose = () => { if (d.dataset.dirty && !d.dataset.sure) { ask('Discard what you typed?', 'Your changes have not been saved.', 'Discard', () => { d.dataset.sure = '1'; d.close(); }, true); } else d.close(); };
  d.tryClose = tryClose;
  d.addEventListener('cancel', e => { e.preventDefault(); tryClose(); });
  d.addEventListener('click', e => { if (e.target === d) tryClose(); });
  d.addEventListener('close', () => { d.remove(); if (onclose) onclose(); });
  d.showModal(); hydrate(d); return d;
}
const topSheet = () => $$('dialog[open]').pop();
const closeSheet = () => { const d = topSheet(); if (d) { d.dataset.sure = '1'; d.close(); } };
function ask(title, text, yes, fn, danger) {
  const d = sheet(title, html`<p>${text}</p>`, { cls: 'small', foot: html`<button type="button" class="btn" data-no>Cancel</button><button type="button" class="btn ${danger ? 'danger' : 'pri'}" data-yes>${yes}</button>` });
  $('[data-no]', d).onclick = () => d.close(); $('[data-yes]', d).onclick = () => { d.close(); fn(); };
}

/* ---------- Artwork is loaded only when it is near the screen ---------- */
const artSeen = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { artSeen.unobserve(e.target); fillArt(e.target); } }), { rootMargin: '300px' }) : null;
async function fillArt(im) { const d = await getArt(im.dataset.art); if (d) { im.onload = () => im.classList.add('on'); im.src = d; } }
function hydrate(root) { $$('img[data-art]:not([src])', root).forEach(i => { const c = S.art.get(i.dataset.art); if (c) { i.src = c.data; i.classList.add('on'); } else artSeen ? artSeen.observe(i) : fillArt(i); }); $$('[data-hydrate]', root).forEach(e => { const f = HYDRATE[e.dataset.hydrate]; if (f && !e.dataset.done) { e.dataset.done = 1; f(e); } }); }
const HYDRATE = {};

/* ---------- Router and actions ---------- */
/* VIEWS drives the navigation: a hall that is not registered does not appear anywhere. */
const VIEWS = {}; const ACT = {}; const FORM = {}; const CHANGE = {};
const HALLS = [['archive', 'Library'], ['backlog', 'Backlog'], ['graveyard', 'Graveyard'], ['map', 'World Map']];
const NAV = [['gate', 'Gate', 'gate'], ['archive', 'Archive', 'archive'], ['+'], ['oracle', 'Oracle', 'oracle'], ['hunter', 'Hunter', 'hunter'], ['settings', 'Settings', 'gear']];
let route = { name: 'gate', arg: null };
const go = h => { location.hash = '#/' + h; };
function parseRoute() { const [n, a] = location.hash.replace(/^#\//, '').split('/'); return VIEWS[n] ? { name: n, arg: a ? decodeURIComponent(a) : null } : { name: 'gate', arg: null }; }
const motionOn = () => { const m = meta('settings').motion; return m === 'on' || (m !== 'off' && !matchMedia('(prefers-reduced-motion: reduce)').matches); };
function applyLook() {
  const s = meta('settings'), r = document.documentElement; r.dataset.theme = s.theme || 'midnight'; r.dataset.motion = motionOn() ? 'on' : 'off';
  const m = $('meta[name=theme-color]'); if (m) m.content = getComputedStyle(r).getPropertyValue('--bg').trim();
}
const inHalls = n => HALLS.some(h => h[0] === n) || n === 'title';
function renderNav() {
  const cur = route.name, items = NAV.filter(n => n[0] === '+' || VIEWS[n[0]]);
  $('#nav').innerHTML = html`<a class="brand" href="#/gate" aria-label="AKASHA, go to the Gate">${mark()}<b>AKASHA</b></a>${items.map(n => n[0] === '+' ? html`<button type="button" class="add" data-act="quickAdd" aria-label="Add a title"><span>${icon('plus')}</span></button>` : html`<a href="#/${n[0]}" class="nv ${n[0]}" ${cur === n[0] || (n[0] === 'archive' && inHalls(cur)) ? raw('aria-current="page"') : ''}>${icon(n[2])}<span>${n[1]}</span></a>`)}`.s;
}
const hallTabs = () => { const h = HALLS.filter(x => VIEWS[x[0]]); return h.length < 2 ? '' : html`<nav class="tabs" aria-label="Halls of the Archive">${h.map(x => html`<a href="#/${x[0]}" ${route.name === x[0] ? raw('aria-current="page"') : ''}>${x[1]}</a>`)}</nav>`; };
let rendering = false;
function render() {
  if (!$('#view')) return;
  applyLook(); renderNav(); renderAlarm();
  const v = VIEWS[route.name], y = scrollY, el = $('#view');
  const af = document.activeElement, key = af && el.contains(af) ? af.dataset.act && `[data-act="${af.dataset.act}"]${af.dataset.id ? `[data-id="${CSS.escape(af.dataset.id)}"]` : ''}${af.dataset.v ? `[data-v="${CSS.escape(af.dataset.v)}"]` : ''}` : null;
  el.className = 'v-' + route.name; el.innerHTML = v.view(route.arg).s; hydrate(el); if (v.after) v.after(el, route.arg);
  if (scrollY !== y) scrollTo(0, y);
  if (key) { const n = $(key, el); if (n) n.focus({ preventScroll: true }); }
}
const scrolls = {};
function onRoute() {
  /* A message about the last screen should not follow you to the next one. */
  if (Date.now() - toastAt > 800) $('#toast').classList.remove('on');
  scrolls[route.name + (route.arg || '')] = lastY; $$('dialog[open]').forEach(d => { d.dataset.sure = 1; d.close(); });
  const back = navBack; navBack = false; route = parseRoute(); render();
  scrollTo(0, back ? scrolls[route.name + (route.arg || '')] || 0 : 0);
  document.title = (VIEWS[route.name].title ? VIEWS[route.name].title(route.arg) + ', ' : '') + 'AKASHA';
  const h = $('#view h1'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
}
let navBack = false, lastY = 0;
addEventListener('scroll', () => { lastY = scrollY; }, { passive: true });
addEventListener('popstate', () => { navBack = true; });
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#/"]'); if (a) setTimeout(() => { navBack = false; });
  const b = e.target.closest('[data-act]'); if (!b) return; if (b.tagName === 'A') e.preventDefault();
  const f = ACT[b.dataset.act]; if (f) f(b, e);
});
document.addEventListener('submit', e => { const f = FORM[e.target.dataset.form]; if (f) { e.preventDefault(); f(e.target, new FormData(e.target)); } });
document.addEventListener('change', e => { const k = e.target.dataset.change; if (k && CHANGE[k]) CHANGE[k](e.target, e); });
document.addEventListener('input', e => { const k = e.target.dataset.input; if (k && CHANGE[k]) CHANGE[k](e.target, e); });
document.addEventListener('keydown', e => { if (e.key === '/' && !topSheet() && !/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) { e.preventDefault(); ACT.search(); } });
ACT.close = b => b.closest('dialog').tryClose();
ACT.go = b => go(b.dataset.to);
ACT.back = () => history.length > 1 ? history.back() : go('archive');

/* ---------- Storage alarm: says plainly when saving is not working ---------- */
Store.onmode = () => render();
function renderAlarm() {
  const el = $('#alarm'); let m = '';
  if (Store.mode === 'memory') m = html`<b>Nothing is being saved.</b> ${Store.reason} Anything you add disappears when you close this page, so export a backup before you leave.`;
  else if (Store.mode === 'failing') m = html`<b>Your latest changes are not saved.</b> ${Store.reason} They are still on screen. Export a backup now. AKASHA keeps retrying each time you make a change.`;
  else if (Store.lost && !Store.lostSeen) m = html`<b>Your library was on this device before, and it is gone now.</b> The browser cleared its storage. If you have a backup, import it.`;
  el.innerHTML = m ? html`<p>${m}</p><div>${Store.lost ? html`<button type="button" class="btn" data-act="importPick">Import a backup</button>` : ''}${Store.mode !== 'ok' ? html`<button type="button" class="btn" data-act="export">Export a backup</button>` : html`<button type="button" class="btn" data-act="lostOk">Dismiss</button>`}</div>`.s : '';
}
ACT.lostOk = () => { Store.lostSeen = true; lsSet('akasha.count', String(live().length)); render(); };

/* ---------- Shared pieces ---------- */
const chips = (name, opts, sel, type = 'checkbox') => html`<div class="chips">${opts.map(([v, l]) => html`<label class="chip"><input type="${type}" name="${name}" value="${v}" ${sel.includes(v) ? raw('checked') : ''}><span>${l}</span></label>`)}</div>`;
const opt = (v, l, sel) => html`<option value="${v}" ${v === sel ? raw('selected') : ''}>${l}</option>`;
const stepBtn = (t, c = '') => ['dropped', 'completed'].includes(t.status) ? '' : html`<button type="button" class="step ${c}" data-act="advance" data-id="${t.id}" aria-label="${has(t.progress[t.track]) ? `Advance ${t.title} by one step` : `Record progress for ${t.title}`}">${has(t.progress[t.track]) ? stepLabel(t) : 'Set'}</button>`;
const row = (t, extra = '') => html`<li class="row"><a href="#/title/${t.id}">${cover(t, 's')}<span class="rt"><b>${t.title}</b><small>${progressText(t.medium, t.progress, t.status === 'planned' ? 'Not started' : 'Progress not recorded')}</small>${bar(t)}</span></a>${extra || stepBtn(t)}</li>`;
ACT.advance = b => advance(b.dataset.id);
ACT.undo = b => undoLast(b.dataset.id);
