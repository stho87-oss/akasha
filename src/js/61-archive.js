/* ---------- The Archive ---------- */
const AF = { q: '', medium: [], status: [], genre: '', tag: '', coll: '', fav: false, rating: 0, limit: 60 };
let picking = null;
const matches = (t, q) => { const hay = norm([t.title, ...t.alt, t.creator, t.universe, t.platform, ...t.genres, ...t.tags, MEDIA[t.medium].label].join(' ')); return q.split(' ').every(w => hay.includes(w)); };
const STATUS_FILTERS = [['active:Reading', 'Reading'], ['active:Watching', 'Watching'], ['active:Listening', 'Listening'], ['caughtup', 'Caught Up'], ['completed', 'Completed'], ['hold', 'On Hold'], ['dropped', 'Dropped'], ['planned', 'Plan to Start'], ['reread', 'Rereading']];
const SORTS = { touched: 'Last touched', title: 'Title', rating: 'Rating', added: 'Date added', progress: 'Progress' };
function filtered() {
  const q = norm(AF.q), f = AF, s = meta('settings').sort;
  const l = live().filter(t => (!q || matches(t, q)) && (!f.medium.length || f.medium.includes(t.medium)) && (!f.status.length || f.status.some(x => x === t.status || x === t.status + ':' + MEDIA[t.medium].verb)) && (!f.genre || t.genres.includes(f.genre)) && (!f.tag || t.tags.includes(f.tag)) && (!f.coll || t.collections.includes(f.coll)) && (!f.fav || t.fav) && (!f.rating || (t.rating || 0) >= f.rating));
  const c = { touched: byTouch, title: (a, b) => a.title.localeCompare(b.title, undefined, { numeric: true, sensitivity: 'base' }), rating: (a, b) => (b.rating ?? -1) - (a.rating ?? -1), added: (a, b) => b.dateAdded - a.dateAdded, progress: (a, b) => (percentOf(b) ?? -1) - (percentOf(a) ?? -1) };
  return l.sort(c[s] || byTouch);
}
const filterCount = () => AF.medium.length + AF.status.length + !!AF.genre + !!AF.tag + !!AF.coll + !!AF.fav + !!AF.rating;
VIEWS.archive = {
  title: () => 'The Archive',
  view() {
    const s = meta('settings'), n = filterCount();
    if (!live().length) return html`<header class="top"><h1>The Archive</h1></header>${hallTabs()}<section class="welcome"><p>No titles yet. Add one, or start from the starter library.</p><button type="button" class="btn pri" data-act="quickAdd">Add a title</button><button type="button" class="btn" data-act="starter">Review the starter library</button></section>`;
    return html`<header class="top"><h1>The Archive</h1><button type="button" class="icb" data-act="view" aria-label="${s.view === 'grid' ? 'Show as a list' : 'Show as a grid'}">${icon(s.view === 'grid' ? 'list' : 'grid')}</button><button type="button" class="icb" data-act="pick" aria-label="Select several titles" aria-pressed="${!!picking}">${icon('check')}</button></header>${hallTabs()}
    <div class="find"><div class="sbox">${icon('search')}<input type="search" data-input="afq" value="${AF.q}" placeholder="Search your library" aria-label="Search your library" enterkeyhint="search"></div><button type="button" class="btn ${n ? 'on' : ''}" data-act="filters">${icon('filter')}Filter${n ? ` (${n})` : ''}</button></div>
    <div class="chips scroll">${Object.entries(MEDIA).filter(([k]) => live().some(t => t.medium === k)).map(([k, m]) => html`<button type="button" class="chip b" data-act="afMedium" data-v="${k}" aria-pressed="${AF.medium.includes(k)}">${m.many}</button>`)}</div>
    <div id="results"></div>${picking ? html`<div class="pickbar"><b>${picking.size} selected</b><button type="button" class="btn" data-act="pickAll">All shown</button><button type="button" class="btn pri" data-act="bulk" ${picking.size ? '' : raw('disabled')}>Edit</button><button type="button" class="btn" data-act="pick">Done</button></div>` : ''}`;
  },
  after() { if ($('#results')) drawResults(); },
};
function drawResults() {
  const l = filtered(), el = $('#results'), g = meta('settings').view === 'grid', n = filterCount();
  el.innerHTML = html`<p class="count" aria-live="polite">${plural(l.length, 'title')}${n || AF.q ? html` <button type="button" class="lnk" data-act="clearFilters">Clear filters</button>` : ''}<label class="sort">Sort <select data-change="sort">${Object.entries(SORTS).map(([k, v]) => opt(k, v, meta('settings').sort))}</select></label></p>
  ${!l.length ? html`<p class="none">Nothing here matches. Loosen a filter or clear them all.</p>` : g ? html`<div class="grid">${l.slice(0, AF.limit).map(tile)}</div>` : html`<ul class="rows">${l.slice(0, AF.limit).map(t => picking ? html`<li class="row"><button type="button" class="prow" data-act="toggle" data-id="${t.id}" aria-pressed="${picking.has(t.id)}">${cover(t, 's')}<span class="rt"><b>${t.title}</b><small>${progressText(t.medium, t.progress)}</small></span>${icon('check', 'pk')}</button></li>` : row(t))}</ul>`}${l.length > AF.limit ? html`<div class="moremark" data-hydrate="more"></div>` : ''}`.s;
  hydrate(el);
}
HYDRATE.more = e => { const io = new IntersectionObserver(x => { if (x[0].isIntersecting) { io.disconnect(); AF.limit += 60; drawResults(); } }, { rootMargin: '800px' }); io.observe(e); };
const tile = t => { const inner = html`${cover(t, 'g')}${t.fav ? html`<i class="fv">${icon('star')}</i>` : ''}<span class="tt">${t.title}</span><small>${t.status === 'completed' ? 'Completed' : t.status === 'dropped' ? 'Dropped' : has(t.progress[t.track]) ? progressText(t.medium, t.progress) : statusLabel(t.status, t.medium)}</small>${bar(t)}`; return picking ? html`<button type="button" class="tile" data-act="toggle" data-id="${t.id}" aria-pressed="${picking.has(t.id)}">${inner}</button>` : html`<a class="tile" href="#/title/${t.id}">${inner}</a>`; };
CHANGE.afq = i => { AF.q = i.value; AF.limit = 60; drawResults(); };
CHANGE.sort = i => commit([setMeta('settings', { ...meta('settings'), sort: i.value })]);
ACT.view = () => commit([setMeta('settings', { ...meta('settings'), view: meta('settings').view === 'grid' ? 'list' : 'grid' })]);
ACT.afMedium = b => { const v = b.dataset.v, i = AF.medium.indexOf(v); i < 0 ? AF.medium.push(v) : AF.medium.splice(i, 1); AF.limit = 60; render(); };
ACT.clearFilters = () => { Object.assign(AF, { q: '', medium: [], status: [], genre: '', tag: '', coll: '', fav: false, rating: 0, limit: 60 }); render(); };
ACT.pick = () => { picking = picking ? null : new Set(); render(); };
ACT.toggle = b => { const id = b.dataset.id; picking.has(id) ? picking.delete(id) : picking.add(id); render(); };
ACT.pickAll = () => { const l = filtered(), all = l.every(t => picking.has(t.id)); picking = new Set(all ? [] : l.map(t => t.id)); render(); };
const used = k => [...new Set(live().flatMap(t => t[k]))].sort((a, b) => a.localeCompare(b));
ACT.filters = () => sheet('Filter the Archive', html`<form data-form="filters"><h3>Status</h3>${chips('status', STATUS_FILTERS, AF.status)}<h3>Medium</h3>${chips('medium', Object.entries(MEDIA).map(([k, m]) => [k, m.many]), AF.medium)}
  <div class="two"><label>Genre<select name="genre">${opt('', 'Any', AF.genre)}${used('genres').map(g => opt(g, g, AF.genre))}</select></label><label>Tag<select name="tag">${opt('', 'Any', AF.tag)}${used('tags').map(g => opt(g, g, AF.tag))}</select></label>
  <label>Collection<select name="coll">${opt('', 'Any', AF.coll)}${meta('collections').map(c => opt(c.id, c.name, AF.coll))}</select></label><label>Rated at least<select name="rating">${opt('0', 'Any', String(AF.rating))}${[5, 6, 7, 8, 9, 10].map(n => opt(String(n), n, String(AF.rating)))}</select></label></div>
  <label class="chk"><input type="checkbox" name="fav" ${AF.fav ? raw('checked') : ''}> Favourites only</label><div class="end"><button type="button" class="btn" data-act="clearClose">Clear</button><button class="btn pri">Show titles</button></div></form>`);
ACT.clearClose = () => { closeSheet(); ACT.clearFilters(); };
FORM.filters = (f, d) => { Object.assign(AF, { status: d.getAll('status'), medium: d.getAll('medium'), genre: d.get('genre'), tag: d.get('tag'), coll: d.get('coll'), rating: +d.get('rating'), fav: !!d.get('fav'), limit: 60 }); closeSheet(); render(); };
ACT.bulk = () => sheet(`Edit ${plural(picking.size, 'title')}`, html`<form data-form="bulk"><p class="sub">Only what you fill in is changed.</p><label>Status<select name="status">${opt('', 'Leave as is', '')}${Object.entries(STATUS).filter(([k]) => k !== 'reread').map(([k, s]) => opt(k, s.label, ''))}</select></label>
  <label>Add genres or tags<input class="inp" name="tags" placeholder="Separate with commas"></label><label>Add to collection<input class="inp" name="coll" list="colls" placeholder="Existing or new name"></label><datalist id="colls">${meta('collections').map(c => html`<option value="${c.name}">`)}</datalist>
  <label>Favourite<select name="fav">${opt('', 'Leave as is', '')}${opt('1', 'Mark as favourite', '')}${opt('0', 'Remove from favourites', '')}</select></label><div class="end"><button type="button" class="btn danger" data-act="bulkDelete">Delete all</button><button class="btn pri">Apply</button></div></form>`);
ACT.bulkDelete = () => { const ids = [...picking]; ask(`Delete ${plural(ids.length, 'title')}?`, 'They move to Recently deleted in Settings, where you can restore them.', 'Delete', () => { closeSheet(); picking = null; removeTitles(ids); }, true); };
/* Bulk status changes are record keeping, not activity, so they never earn XP. */
FORM.bulk = (f, d) => {
  const ops = [], ids = [...picking], add = list(d.get('tags')), g = add.filter(x => GENRES.some(y => norm(y) === norm(x))).map(x => GENRES.find(y => norm(y) === norm(x))), tg = add.filter(x => !GENRES.some(y => norm(y) === norm(x)));
  const c = d.get('coll').trim() ? collectionFor(d.get('coll').trim(), ops) : null;
  for (const id of ids) {
    const cur = S.titles.get(id), t = clone(cur); if (d.get('status') && d.get('status') !== 'reread') t.status = d.get('status'); if (d.get('fav')) t.fav = d.get('fav') === '1';
    t.genres = [...new Set([...t.genres, ...g])]; t.tags = [...new Set([...t.tags, ...tg])]; if (c) t.collections = [...new Set([...t.collections, c])]; t.updatedAt = Date.now(); ops.push({ s: 'titles', v: t });
    if (t.status !== cur.status) { if (t.status === 'dropped') t.drop.at = today(); ops.push({ s: 'events', v: makeEvent(cur, t, 'record') }); }
  }
  picking = null; closeSheet(); commit(ops); toast(plural(ids.length, 'title') + ' updated');
};
function collectionFor(name, ops) { const l = meta('collections'), hit = l.find(c => norm(c.name) === norm(name)); if (hit) return hit.id; const c = { id: uid(), name }; const prev = ops.find(o => o.s === 'meta' && o.v.k === 'collections'); prev ? prev.v.v.push(c) : ops.push(setMeta('collections', [...l, c])); return c.id; }
