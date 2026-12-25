/* ---------- The World Map: islands of related stories, drawn as SVG ---------- */
const MP = { by: 'genre', medium: '', status: '', x: 0, y: 0, k: 0, sel: null, key: '' };
const MAP_BY = { genre: 'Genre', universe: 'Universe', medium: 'Medium' };
const groupOf = t => MP.by === 'genre' ? t.genres[0] || 'Uncharted' : MP.by === 'universe' ? t.universe || 'Standing alone' : MEDIA[t.medium].many;
/* Layout is deterministic: the same library always draws the same world. */
const mapLayout = () => derived('map' + MP.by, () => {
  const g = new Map(); for (const t of [...live()].sort((a, b) => a.dateAdded - b.dateAdded || (a.id < b.id ? -1 : 1))) { const k = groupOf(t); g.has(k) ? g.get(k).push(t) : g.set(k, [t]); }
  const isles = [...g].map(([name, ts]) => ({ name, ts, r: 34 * Math.sqrt(ts.length) + 34 })).sort((a, b) => b.ts.length - a.ts.length || a.name.localeCompare(b.name)), placed = [], at = new Map();
  for (const s of isles) {
    for (let i = 0; ; i++) { const a = i * 0.37, d = i ? 14 * Math.sqrt(i) * 1.7 : 0, x = Math.cos(a) * d * .8, y = Math.sin(a) * d * 1.15; if (placed.every(p => Math.hypot(p.x - x, p.y - y) > p.r + s.r + 30)) { s.x = x; s.y = y; break; } }
    placed.push(s); const r = rng(hash('isle ' + s.name)), off = r() * 6; s.pts = [];
    s.ts.forEach((t, i) => { const a = i * 2.39996 + off, d = s.ts.length === 1 ? 0 : 34 * Math.sqrt(i + .4), p = { x: s.x + Math.cos(a) * d + (r() - .5) * 9, y: s.y + Math.sin(a) * d + (r() - .5) * 9, t, isle: s }; s.pts.push(p); at.set(t.id, p); });
    const coast = m => { const n = 11, q = Array.from({ length: n }, (_, i) => { const a = i / n * 2 * Math.PI, w = s.r * m * (.9 + .2 * r()); return [s.x + Math.cos(a) * w, s.y + Math.sin(a) * w]; }), f = v => v.toFixed(1); let d = `M${f((q[0][0] + q[n - 1][0]) / 2)} ${f((q[0][1] + q[n - 1][1]) / 2)}`; for (let i = 0; i < n; i++) { const b = q[(i + 1) % n]; d += `Q${f(q[i][0])} ${f(q[i][1])} ${f((q[i][0] + b[0]) / 2)} ${f((q[i][1] + b[1]) / 2)}`; } return d + 'Z'; }; s.coast = [coast(1), coast(.8)];
    s.lines = s.pts.slice(1).map((p, i) => { let b = null, m = 1e9; for (let j = 0; j <= i; j++) { const d = Math.hypot(s.pts[j].x - p.x, s.pts[j].y - p.y); if (d < m) { m = d; b = s.pts[j]; } } return [p, b]; });
  }
  const bridges = new Map(), byName = new Map(isles.map(s => [s.name, s]));
  if (MP.by === 'genre') for (const t of live()) for (const o of t.genres.slice(1)) { const a = groupOf(t); if (byName.has(o) && o !== a) { const k = [a, o].sort().join('|'); bridges.set(k, (bridges.get(k) || 0) + 1); } }
  const links = []; for (const [id, p] of at) for (const r of p.t.related) if (at.has(r) && id < r) links.push([p, at.get(r)]);
  const b = isles.reduce((q, s) => [Math.min(q[0], s.x - s.r), Math.min(q[1], s.y - s.r), Math.max(q[2], s.x + s.r), Math.max(q[3], s.y + s.r)], [0, 0, 0, 0]);
  return { isles, at, links, bridges: [...bridges].map(([k, n]) => { const [a, c] = k.split('|'); return [byName.get(a), byName.get(c), n]; }), box: b };
});
const NODE = { completed: `<circle r="10" class="o"/><path class="s" d="M0-8 2-2 8 0 2 2 0 8-2 2-8 0-2-2Z"/>`, active: '<circle r="9.500" class="o pulse"/><circle r="5.500" class="s"/>', reread: '<circle r="9.500" class="o pulse"/><circle r="5.500" class="s"/>', caughtup: '<circle r="9.500" class="o"/><circle r="5" class="s"/>', planned: '<circle r="6" class="h"/>', hold: '<circle r="6" class="h" stroke-dasharray="3 2.700"/>', dropped: '<path class="h" d="M-4.500-4.500 4.500 4.500M4.500-4.500-4.500 4.500"/>' };
const mapShown = t => (!MP.medium || t.medium === MP.medium) && (!MP.status || (MP.status === 'unexplored' ? !has(t.progress[t.track]) && t.status === 'planned' : t.status === MP.status));
/* What a title is connected to, strongest first. */
function ties(t) { const rel = live().filter(x => t.related.includes(x.id)), uni = t.universe ? live().filter(x => x !== t && x.universe === t.universe && !rel.includes(x)) : [], gen = live().filter(x => x !== t && !rel.includes(x) && !uni.includes(x)).map(x => [x, x.genres.filter(g => t.genres.includes(g)).length]).filter(x => x[1] > 1).sort((a, b) => b[1] - a[1]).slice(0, 6).map(x => x[0]); return { rel, uni, gen }; }
VIEWS.map = {
  title: () => 'The World Map',
  view(focus) {
    if (!live().length) return html`<header class="top"><h1>The World Map</h1></header>${hallTabs()}<section class="welcome"><p>Your map draws itself from your archive. Add a few titles and islands will appear.</p><button type="button" class="btn pri" data-act="quickAdd">Add a title</button></section>`;
    const L = mapLayout(); if (focus && L.at.has(focus) && MP.focus !== focus) { MP.focus = focus; MP.sel = focus; const p = L.at.get(focus); MP.k = 1.6; MP.x = p.x; MP.y = p.y + 45; }
    const f = n => n.toFixed(1), n = live().filter(mapShown).length;
    return html`<header class="top"><h1>The World Map</h1><button type="button" class="lnk" data-act="legend">Legend</button></header>${hallTabs()}
    <div class="mapf"><label>Islands<select data-change="mapBy">${Object.entries(MAP_BY).map(([k, l]) => opt(k, l, MP.by))}</select></label><label>Medium<select data-change="mapMedium">${opt('', 'All', MP.medium)}${Object.entries(MEDIA).map(([k, m]) => opt(k, m.many, MP.medium))}</select></label><label>Status<select data-change="mapStatus">${opt('', 'All', MP.status)}${opt('unexplored', 'Unexplored', MP.status)}${Object.entries(STATUS).map(([k, s]) => opt(k, s.label, MP.status))}</select></label></div>
    <div class="mapw"><svg id="map" role="group" aria-label="Map of ${plural(live().length, 'title')} on ${plural(L.isles.length, 'island')}"><g id="mapg">${raw(L.bridges.map(([a, b, c]) => `<path class="br" stroke-width="${Math.min(5, .8 + c * .5)}" d="M${f(a.x)} ${f(a.y)}Q${f((a.x + b.x) / 2 + (b.y - a.y) * .13)} ${f((a.y + b.y) / 2 - (b.x - a.x) * .13)} ${f(b.x)} ${f(b.y)}"/>`).join('') + L.isles.map(s => `<path class="is" d="${s.coast[0]}"/><path class="is2" d="${s.coast[1]}"/>${s.lines.map(([p, q]) => `<path class="ln" d="M${f(p.x)} ${f(p.y)}L${f(q.x)} ${f(q.y)}"/>`).join('')}<text class="iname" x="${f(s.x)}" y="${f(s.y - s.r - 8)}">${esc(s.name)}</text>`).join('') + L.links.map(([p, q]) => `<path class="lk" data-a="${esc(p.t.id)}" data-b="${esc(q.t.id)}" d="M${f(p.x)} ${f(p.y)}Q${f((p.x + q.x) / 2 + (q.y - p.y) * .2)} ${f((p.y + q.y) / 2 - (q.x - p.x) * .2)} ${f(q.x)} ${f(q.y)}"/>`).join('') + [...L.at.values()].map(p => { const on = mapShown(p.t); return `<g class="nd ${p.t.status}${on ? '' : ' off'}" transform="translate(${f(p.x)} ${f(p.y)})" data-n="${esc(p.t.id)}" ${on ? `tabindex="0" role="button" aria-label="${esc(p.t.title + ', ' + MEDIA[p.t.medium].label + ', ' + statusLabel(p.t.status, p.t.medium))}"` : 'aria-hidden="true"'}><circle r="17" class="hit"/>${NODE[p.t.status]}<text y="24">${esc(p.t.title.length > 22 ? p.t.title.slice(0, 21) + '…' : p.t.title)}</text></g>`; }).join(''))}</g></svg>
    <div class="mapz"><button type="button" class="icb" data-act="mapZ" data-v="1.500" aria-label="Zoom in">${icon('plus')}</button><button type="button" class="icb" data-act="mapZ" data-v="0.667" aria-label="Zoom out"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14"/></svg></button><button type="button" class="icb" data-act="mapFit" aria-label="Show the whole map">${icon('map')}</button></div>${n ? '' : html`<p class="mapn">No titles match these filters.</p>`}<div id="mapsel"></div></div>`;
  },
  after(el) { if ($('#map')) bindMap(); },
};
function drawMap() {
  const s = $('#map'); if (!s) return; const w = s.clientWidth, h = s.clientHeight; if (!MP.k) fitMap();
  $('#mapg').setAttribute('transform', `translate(${(w / 2 - MP.x * MP.k).toFixed(2)} ${(h / 2 - MP.y * MP.k).toFixed(2)}) scale(${MP.k.toFixed(4)})`); s.style.setProperty('--k', MP.k.toFixed(3)); s.classList.toggle('near', MP.k > 1.05);
}
function fitMap() { const b = mapLayout().box, s = $('#map'), w = s.clientWidth, h = s.clientHeight; MP.x = (b[0] + b[2]) / 2; MP.y = (b[1] + b[3]) / 2 - 8; MP.k = clamp(Math.min(w / (b[2] - b[0] + 40), h / (b[3] - b[1] + 70)), .12, 2.2); }
function selectNode(id) {
  if (id) $('#toast').classList.remove('on');
  MP.sel = id; const t = id && S.titles.get(id), box = $('#mapsel'); $$('#map .sel,#map .tie').forEach(n => n.classList.remove('sel', 'tie')); $('#map').classList.toggle('has', !!t && !t.deleted); if (!t || t.deleted) { box.innerHTML = ''; return; }
  const c = ties(t), nd = i => $(`#map .nd[data-n="${CSS.escape(i)}"]`); if (nd(id)) nd(id).classList.add('sel'); [...c.rel, ...c.uni, ...c.gen].forEach(x => { const e = nd(x.id); if (e) e.classList.add('tie'); }); $$('#map .lk').forEach(l => { if (l.dataset.a === id || l.dataset.b === id) l.classList.add('tie'); });
  const grp = (l, h) => l.length ? html`<small>${h}</small>${l.slice(0, 6).map(x => html`<button type="button" class="lnk" data-act="mapGo" data-id="${x.id}">${x.title}${x.title === t.title ? ` (${MEDIA[x.medium].label.toLowerCase()})` : ''}</button>`)}` : '';
  box.innerHTML = html`<div class="mcard"><div class="mh">${cover(t, 's')}<div><b>${t.title}</b><small>${MEDIA[t.medium].label}, ${statusLabel(t.status, t.medium).toLowerCase()}${has(t.progress[t.track]) ? ', ' + progressText(t.medium, t.progress).toLowerCase() : ''}</small></div><a class="btn pri" href="#/title/${t.id}">Open</a></div>${c.rel.length + c.uni.length + c.gen.length ? html`<div class="mt">${grp(c.rel, 'Adaptations')}${grp(c.uni, 'Same universe')}${grp(c.gen, 'Alike')}</div>` : ''}</div>`.s; hydrate(box);
}
function bindMap() {
  const s = $('#map'), P = new Map(); let moved = 0, d0 = 0; drawMap(); selectNode(MP.sel);
  s.addEventListener('pointerdown', e => { P.set(e.pointerId, [e.clientX, e.clientY]); if (P.size === 1) moved = 0; d0 = 0; });
  s.addEventListener('pointermove', e => { const o = P.get(e.pointerId); if (!o) return; const dx = e.clientX - o[0], dy = e.clientY - o[1]; moved += Math.abs(dx) + Math.abs(dy); P.set(e.pointerId, [e.clientX, e.clientY]);
    if (moved > 8 && !s.hasPointerCapture(e.pointerId)) { try { s.setPointerCapture(e.pointerId); } catch {} }
    if (P.size === 2) { const [a, b] = [...P.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (d0) zoomAt(d / d0, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); d0 = d; MP.x -= dx / 2 / MP.k; MP.y -= dy / 2 / MP.k; } else { MP.x -= dx / MP.k; MP.y -= dy / MP.k; } const b = mapLayout().box; MP.x = clamp(MP.x, b[0], b[2]); MP.y = clamp(MP.y, b[1], b[3]); drawMap(); });
  const end = e => { P.delete(e.pointerId); d0 = 0; }; s.addEventListener('pointerup', end); s.addEventListener('pointercancel', end); s.addEventListener('pointerleave', e => { if (!s.hasPointerCapture(e.pointerId)) end(e); });
  s.addEventListener('click', e => { if (moved > 8) return; const n = e.target.closest('.nd:not(.off)'); selectNode(n ? n.dataset.n : null); });
  s.addEventListener('keydown', e => { const n = e.target.closest('.nd'); if (n && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); selectNode(n.dataset.n); } });
  s.addEventListener('focusin', e => { const n = e.target.closest('.nd'); if (n && n.matches(':focus-visible')) { const p = mapLayout().at.get(n.dataset.n); MP.x = p.x; MP.y = p.y; if (MP.k < 1) MP.k = 1.2; drawMap(); } });
  s.addEventListener('wheel', e => { e.preventDefault(); zoomAt(Math.exp(-e.deltaY * .0016), e.clientX, e.clientY); drawMap(); }, { passive: false });
}
function zoomAt(f, cx, cy) { const r = $('#map').getBoundingClientRect(), k = clamp(MP.k * f, .1, 5), px = cx - r.left - r.width / 2, py = cy - r.top - r.height / 2; MP.x += px / MP.k - px / k; MP.y += py / MP.k - py / k; MP.k = k; }
ACT.mapZ = b => { MP.k = clamp(MP.k * +b.dataset.v, .1, 5); drawMap(); }; ACT.mapFit = () => { fitMap(); drawMap(); };
ACT.mapGo = b => { const p = mapLayout().at.get(b.dataset.id); MP.k = Math.max(MP.k, 1.3); MP.x = p.x; MP.y = p.y + 70 / MP.k; drawMap(); selectNode(b.dataset.id); };
CHANGE.mapBy = i => { MP.by = i.value; MP.k = 0; render(); }; CHANGE.mapMedium = i => { MP.medium = i.value; render(); }; CHANGE.mapStatus = i => { MP.status = i.value; render(); };
ACT.legend = () => sheet('Reading the map', html`<ul class="leg">${[['completed', 'Completed'], ['active', 'In progress'], ['caughtup', 'Caught up'], ['planned', 'Planned, still unexplored'], ['hold', 'On hold'], ['dropped', 'Dropped']].map(([k, l]) => html`<li>${raw(`<svg viewBox="-14 -14 28 28" class="nd ${k}" aria-hidden="true">${NODE[k]}</svg>`)}${l}</li>`)}</ul><p class="sub">Each island gathers the titles that share a first genre, a universe or a medium. Bright curves join adaptations of the same story. Broken curves join genres that your titles share, and grow thicker with each one. Drag to move, pinch to zoom, tap a point to see what it connects to.</p>`);
titleParts.main.push(t => html`<p class="onmap"><a class="lnk" href="#/map/${t.id}">Find it on the World Map</a></p>`);
addEventListener('resize', () => { if (route.name === 'map') drawMap(); });
