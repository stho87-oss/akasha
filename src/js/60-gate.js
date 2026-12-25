/* ---------- The Gate (home) ---------- */
const byTouch = (a, b) => Math.max(b.lastAccessed, b.updatedAt) - Math.max(a.lastAccessed, a.updatedAt);
const greet = () => { const h = new Date().getHours(); return h < 5 ? 'Still awake' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'; };
/* The featured title changes once a day and prefers stories you like but have not touched lately. */
function featured() {
  const pool = live().filter(t => !['dropped', 'completed'].includes(t.status)); if (!pool.length) return null;
  const w = t => (t.fav ? 3 : 1) * (1 + (t.rating || 5) / 5) * (t.status === 'planned' ? 1.200 : 1.600) * (1 + Math.min(60, (Date.now() - Math.max(t.lastAccessed, t.dateAdded)) / DAY) / 30);
  const r = rng(hash(today())); let best = null, bs = -1; for (const t of [...pool].sort((a, b) => a.id < b.id ? -1 : 1)) { const s = Math.pow(r(), 1 / w(t)); if (s > bs) { bs = s; best = t; } } return best;
}
const gateParts = { badge: null, extra: [] };
VIEWS.gate = {
  title: () => 'The Gate',
  view() {
    const all = live(), name = meta('profile').name, act = all.filter(t => t.status === 'active' || t.status === 'reread').sort(byTouch);
    if (!all.length) return emptyGate();
    const hero = act[0] || featured(), rest = act.filter(t => t !== hero);
    const watch = rest.filter(t => t.medium === 'anime'), listen = rest.filter(t => t.medium === 'audiobook'), read = rest.filter(t => !['anime', 'audiobook'].includes(t.medium));
    const added = [...all].sort((a, b) => b.dateAdded - a.dateAdded).slice(0, 10), caught = all.filter(t => t.status === 'caughtup').sort(byTouch);
    const recent = all.filter(t => t.lastAccessed && t !== hero && !act.includes(t)).sort((a, b) => b.lastAccessed - a.lastAccessed).slice(0, 8), f = featured();
    const b = meta('backup'), nag = b.changes >= 40 && Date.now() - b.at > 14 * DAY;
    return html`<header class="top"><h1>${greet()}${name ? ', ' + name : ''}</h1><button type="button" class="icb" data-act="search" aria-label="Search your library">${icon('search')}</button><a class="icb" href="#/settings" aria-label="Settings">${icon('gear')}</a></header>
    ${gateParts.badge ? gateParts.badge() : ''}
    <section class="hero"><a class="altar" tabindex="-1" aria-hidden="true" href="#/title/${hero.id}">${ring(hero)}${cover(hero, 'l')}</a>
      <div class="ht"><h2><a href="#/title/${hero.id}">${hero.title}</a></h2><p>${progressText(hero.medium, hero.progress, hero.status === 'planned' ? 'Not started' : 'Progress not recorded')}${hero.totals[hero.track] && has(hero.progress[hero.track]) && hero.track !== 'time' ? ' of ' + fmtNum(hero.totals[hero.track]) : ''}</p>
      <div class="ha">${hero.status === 'planned' ? html`<button type="button" class="btn pri" data-act="begin" data-id="${hero.id}">Begin</button>` : html`<button type="button" class="btn pri big" data-act="advance" data-id="${hero.id}">${has(hero.progress[hero.track]) ? html`${icon('plus')}${hero.track === 'time' ? '15 minutes' : hero.track === 'percent' ? '5 percent' : 'Next ' + FIELDS[hero.track].label.toLowerCase()}` : 'Record progress'}</button>`}${hero.link ? html`<a class="btn icon" href="${hero.link}" target="_blank" rel="noopener noreferrer" aria-label="Open ${hero.title} on ${hero.platform || 'its site'}">${icon('link')}</a>` : ''}</div></div></section>
    ${nag ? html`<p class="nudge">You have made ${b.changes} changes since your last backup. <button type="button" class="lnk" data-act="export">Export one</button></p>` : ''}
    ${[['Continue reading', read], ['Continue watching', watch], ['Continue listening', listen]].map(([h, l]) => l.length ? html`<section><h2 class="hd">${h}</h2><ul class="rows">${l.slice(0, 6).map(t => row(t))}</ul>${l.length > 6 ? html`<button type="button" class="lnk" data-act="showStatus" data-v="active">See all ${l.length}</button>` : ''}</section>` : '')}
    ${f && f !== hero ? html`<section><h2 class="hd">From your shelves today</h2><a class="feat" href="#/title/${f.id}">${cover(f, 'm')}<span><b>${f.title}</b><small>${MEDIA[f.medium].label}, ${statusLabel(f.status, f.medium).toLowerCase()}</small><small>${f.lastAccessed ? 'Last opened ' + ago(f.lastAccessed) : 'Added ' + ago(f.dateAdded)}</small></span></a></section>` : ''}
    ${caught.length ? html`<section><h2 class="hd">Caught up</h2><p class="sub">Tap a title's button when something new comes out and you have read it.</p><ul class="rows">${caught.slice(0, 5).map(t => row(t))}</ul></section>` : ''}
    ${recent.length ? shelf('Recently opened', recent) : ''}${shelf('Recently added', added)}`;
  },
};
const shelf = (h, l) => html`<section><h2 class="hd">${h}</h2><div class="shelf">${l.map(t => html`<a href="#/title/${t.id}">${cover(t, 'm')}<span>${t.title}</span></a>`)}</div></section>`;
const emptyGate = () => html`<section class="welcome"><div class="bigmark">${mark('draw')}</div><h1>Your archive is empty</h1><p>AKASHA remembers where you stopped, what you meant to read next, and what you left behind. Everything stays on this device.</p>
  <button type="button" class="btn pri big" data-act="starter">Review the starter library</button><button type="button" class="btn" data-act="quickAdd">Add your first title</button><button type="button" class="lnk" data-act="importPick">Import a backup</button></section>`;
ACT.begin = b => { const t = S.titles.get(b.dataset.id); setStatus(t.id, 'active'); if (!has(t.progress[t.track])) openProgress(t.id, true); };
ACT.showStatus = b => { AF.status = [b.dataset.v]; AF.medium = []; go('archive'); };
ACT.search = () => {
  const d = sheet('Search', html`<input type="search" class="inp" data-input="qsearch" placeholder="Title, author, tag" aria-label="Search your library" autocomplete="off" enterkeyhint="search"><ul class="rows" id="qs"></ul>`);
  $('input', d).focus(); CHANGE.qsearch({ value: '' });
};
CHANGE.qsearch = i => { const q = norm(i.value), l = q ? live().filter(t => matches(t, q)).sort((a, b) => norm(b.title).startsWith(q) - norm(a.title).startsWith(q) || byTouch(a, b)) : live().sort(byTouch); const u = $('#qs'); u.innerHTML = l.length ? html`${l.slice(0, 25).map(t => row(t))}`.s : html`<li class="none">Nothing matches. <button type="button" class="lnk" data-act="quickAdd" data-title="${i.value}">Add “${i.value}”</button></li>`.s; hydrate(u); };
