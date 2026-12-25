/* ---------- Title page, progress, add and edit ---------- */
const titleParts = { actions: [], recap: [], main: [] };   // feature modules add their sections here
VIEWS.title = {
  title: id => (S.titles.get(id) || {}).title || 'Not found',
  view(id) {
    const t = S.titles.get(id);
    if (!t || t.deleted) return html`<header class="top"><button type="button" class="icb" data-act="back" aria-label="Back">${icon('back')}</button><h1>Not in your archive</h1></header><p class="none">This title was deleted or never added. ${t && !t.purged ? html`<button type="button" class="lnk" data-act="restore" data-id="${id}">Restore it</button>` : ''}</p>`;
    const M = MEDIA[t.medium], evs = eventsOf(id), p = percentOf(t), rel = t.related.map(r => S.titles.get(r)).filter(x => x && !x.deleted), tot = t.totals[t.track], canStep = !['dropped', 'completed'].includes(t.status);
    return html`<header class="top"><button type="button" class="icb" data-act="back" aria-label="Back">${icon('back')}</button><span class="sp"></span><button type="button" class="icb ${t.fav ? 'lit' : ''}" data-act="fav" data-id="${id}" aria-pressed="${t.fav}" aria-label="Favourite">${icon('star')}</button><button type="button" class="icb" data-act="edit" data-id="${id}" aria-label="Edit">${icon('edit')}</button><button type="button" class="icb" data-act="del" data-id="${id}" aria-label="Delete">${icon('trash')}</button></header>
    <section class="hero title"><div class="altar">${ring(t)}${cover(t, 'l')}</div><div class="ht"><h1>${t.title}</h1><p>${M.label}${t.creator ? ' by ' + t.creator : ''}</p>
      <p class="pos">${progressText(t.medium, t.progress)}${tot && has(t.progress[t.track]) ? html`<small> of ${t.track === 'time' ? sayTime(tot) : fmtNum(tot)}</small>` : ''}${p !== null && t.track !== 'percent' && !has(t.progress.percent) ? html`<small> (${Math.floor(p)}%)</small>` : ''}</p></div></section>
    <div class="ha wide">${canStep ? html`<button type="button" class="btn pri big" data-act="advance" data-id="${id}">${has(t.progress[t.track]) ? html`${icon('plus')}${t.track === 'time' ? '15 minutes' : t.track === 'percent' ? '5 percent' : 'Next ' + FIELDS[t.track].label.toLowerCase()}` : 'Record progress'}</button>` : ''}<button type="button" class="btn" data-act="setProgress" data-id="${id}">Set progress</button><button type="button" class="btn icon" data-act="undo" data-id="${id}" aria-label="Undo the last change" ${evs.length && evs[evs.length - 1].before ? '' : raw('disabled')}>${icon('undo')}</button></div>
    ${titleParts.recap.map(f => f(t))}
    <div class="meta"><button type="button" class="stat ${t.status}" data-act="status" data-id="${id}"><small>Status</small><b>${statusLabel(t.status, t.medium)}</b></button><button type="button" class="stat" data-act="rate" data-id="${id}"><small>Rating</small><b>${has(t.rating) ? fmtNum(t.rating) + ' / 10' : 'Not rated'}</b></button>${titleParts.actions.map(f => f(t))}</div>
    ${titleParts.main.map(f => f(t))}
    <section><h2 class="hd">About</h2>${t.link ? html`<p><a class="btn" href="${t.link}" target="_blank" rel="noopener noreferrer">${icon('link')}Open ${t.platform ? 'on ' + t.platform : 'link'}</a></p>` : ''}
      ${t.notes ? html`<p class="note">${t.notes}</p>` : ''}${t.genres.length || t.tags.length ? html`<p class="tags">${[...t.genres, ...t.tags].map(g => html`<span>${g}</span>`)}</p>` : ''}
      <dl class="facts">${[['Also known as', t.alt.join(', ')], ['Universe', t.universe], ['Platform', t.link ? '' : t.platform], ['Release', t.pub === 'unknown' ? '' : PUB[t.pub]], ['Collections', t.collections.map(c => (meta('collections').find(x => x.id === c) || {}).name).filter(Boolean).join(', ')], ['Started', fmtDate(t.dateStarted)], ['Completed', fmtDate(t.dateCompleted)], ['Dropped because', t.status === 'dropped' ? [...t.drop.reasons, t.drop.note].filter(Boolean).join(', ') : ''], ['Times through', t.run > 1 ? t.run : ''], ['Added', fmtDate(t.dateAdded)], ['Last updated', fmtDate(t.updatedAt)]].filter(x => x[1]).map(([k, v]) => html`<div><dt>${k}</dt><dd>${v}</dd></div>`)}</dl></section>
    <section><h2 class="hd">Related adaptations</h2>${rel.length ? html`<p class="sub">Progress is kept separately for each one.</p><ul class="rows">${rel.map(r => row(r, html`<button type="button" class="icb" data-act="unlink" data-id="${id}" data-v="${r.id}" aria-label="Unlink ${r.title}">${icon('close')}</button>`))}</ul>` : ''}<button type="button" class="btn" data-act="relate" data-id="${id}">Link an adaptation</button></section>
    <section><h2 class="hd">History</h2>${evs.length ? html`<ol class="hist">${[...evs].reverse().slice(0, 6).map(histLine)}</ol>${evs.length > 6 ? html`<button type="button" class="lnk" data-act="history" data-id="${id}">All ${evs.length} entries</button>` : ''}` : html`<p class="none">Nothing recorded yet.</p>`}</section>`;
  },
  after(el, id) { touch(id); },
};
function histLine(e) {
  const b = e.before, a = e.after; let s;
  if (!b) s = `Added${has(a.progress[e.track]) ? ' at ' + progressText(e.medium, a.progress).toLowerCase() : ''}`;
  else { const parts = []; if (JSON.stringify(b.progress) !== JSON.stringify(a.progress)) parts.push(a.run > b.run ? 'Started again' : progressText(e.medium, a.progress, 'Progress cleared')); if (b.status !== a.status) parts.push(statusLabel(a.status, e.medium)); s = parts.join(', ') || 'Updated'; }
  return html`<li><b>${s}</b><small>${fmtDate(e.at)}${e.mode === 'record' && b ? ', corrected record' : ''}</small></li>`;
}
ACT.history = b => { const t = S.titles.get(b.dataset.id); sheet('History of ' + t.title, html`<ol class="hist">${[...eventsOf(t.id)].reverse().slice(0, 1000).map(histLine)}</ol>`); };
ACT.restore = b => restoreTitles([b.dataset.id]);
ACT.fav = b => { const t = S.titles.get(b.dataset.id); patchTitle(t.id, { fav: !t.fav }); };
ACT.del = b => { const t = S.titles.get(b.dataset.id); ask(`Delete ${t.title}?`, 'It moves to Recently deleted in Settings with its progress and notes, and you can restore it from there.', 'Delete', () => { go('archive'); removeTitles([t.id]); }, true); };
ACT.unlink = b => link(b.dataset.id, b.dataset.v, false);
ACT.relate = b => { const id = b.dataset.id, t = S.titles.get(id), k = norm(t.title), l = live().filter(x => x.id !== id && !t.related.includes(x.id)).sort((a, c) => (norm(c.title) === k) - (norm(a.title) === k) || a.title.localeCompare(c.title));
  sheet('Link an adaptation', l.length ? html`<p class="sub">Pick another version of this story in your archive.</p><ul class="rows">${l.map(x => html`<li class="row"><button type="button" class="prow" data-act="relateTo" data-id="${id}" data-v="${x.id}">${cover(x, 's')}<span class="rt"><b>${x.title}</b><small>${MEDIA[x.medium].label}</small></span></button></li>`)}</ul>` : html`<p>There is nothing else to link yet. Add the other version first.</p>`); };
ACT.relateTo = b => { closeSheet(); link(b.dataset.id, b.dataset.v, true); toast('Linked. Their progress stays separate.'); };
ACT.rate = b => { const t = S.titles.get(b.dataset.id); sheet('Your rating', html`<form data-form="rate" data-id="${t.id}"><output class="rateout" id="ro">${has(t.rating) ? fmtNum(t.rating) : 'Not rated'}</output><input type="range" name="r" min="0" max="10" step="0.5" value="${t.rating ?? 5}" data-input="rate" aria-label="Rating out of 10"><div class="end"><button type="button" class="btn" data-act="unrate" data-id="${t.id}">Remove rating</button><button class="btn pri">Save rating</button></div></form>`, { cls: 'small' }); };
CHANGE.rate = i => { $('#ro').textContent = fmtNum(i.value); };
ACT.unrate = b => { closeSheet(); patchTitle(b.dataset.id, { rating: null }); };
FORM.rate = (f, d) => { closeSheet(); patchTitle(f.dataset.id, { rating: +d.get('r') }); };

/* ---- status ---- */
ACT.status = b => { const t = S.titles.get(b.dataset.id);
  sheet('Status', html`<div class="opts">${Object.entries(STATUS).map(([k, s]) => html`<button type="button" data-act="setStatus" data-id="${t.id}" data-v="${k}" aria-pressed="${t.status === k}"><b>${statusLabel(k, t.medium)}</b>${s.hint ? html`<small>${s.hint}</small>` : k === 'reread' ? html`<small>Starts a new run from the beginning. Your first run is kept.</small>` : ''}</button>`)}</div>`); };
ACT.setStatus = b => {
  const { id, v } = b.dataset, t = S.titles.get(id); closeSheet(); if (t.status === v) return;
  if (v === 'dropped') return openDrop(id);
  if (v === 'completed' && t.pub === 'ongoing') return ask('Is this story finished?', 'You marked it as still releasing. If more is coming, Caught Up fits better.', 'It is finished', () => setStatus(id, 'completed', x => { x.pub = 'finished'; }));
  setStatus(id, v);
};
function openDrop(id) { const t = S.titles.get(id); sheet(t.status === 'dropped' ? `Why you dropped ${t.title}` : `Drop ${t.title}`, html`<form data-form="drop" data-id="${id}"><p class="sub">Your progress and notes stay with it. You can bring it back whenever you like.</p><h3>What went wrong?</h3>${chips('reasons', DROP_REASONS.map(r => [r, r]), t.drop.reasons)}<label>Anything else worth remembering<textarea name="note" rows="3">${t.drop.note}</textarea></label><div class="end"><button class="btn pri">${t.status === 'dropped' ? 'Save reason' : 'Drop it'}</button></div></form>`); }
/* You reached the known total. Finished and caught up are different things, so ask. */
function openEnd(id) {
  const t = S.titles.get(id), sf = scopeField(t.medium, t.track), n = sf ? (t.progress[sf] || 1) + 1 : null;
  sheet('You reached the end', html`<p>${progressText(t.medium, t.progress)} is the last one you have on record.</p><div class="opts"><button type="button" data-act="endAs" data-id="${id}" data-v="completed"><b>The story is finished</b><small>Marks it Completed.</small></button><button type="button" data-act="endAs" data-id="${id}" data-v="caughtup"><b>More is coming</b><small>Marks it Caught Up.</small></button>${sf ? html`<button type="button" data-act="endAs" data-id="${id}" data-v="next"><b>On to ${sf} ${n}</b><small>Starts at the first ${FIELDS[t.track].label.toLowerCase()} with an unknown total.</small></button>` : ''}${t.track !== 'percent' ? html`<button type="button" data-act="endAs" data-id="${id}" data-v="more"><b>There is more than ${t.track === 'time' ? sayTime(t.totals.time) : fmtNum(t.totals[t.track])}</b><small>Clears the total so you can keep going.</small></button>` : ''}</div>`);
}
ACT.endAs = b => { const { id, v } = b.dataset; closeSheet();
  if (v === 'completed') return setStatus(id, v, t => { t.pub = 'finished'; }); if (v === 'caughtup') return setStatus(id, v, t => { t.pub = 'ongoing'; });
  if (v === 'more') { const t = clone(S.titles.get(id)); t.totals[t.track] = null; return patchTitle(id, { totals: t.totals }); }
  changeTitle(id, t => { const sf = scopeField(t.medium, t.track); t.progress[sf] = (t.progress[sf] || 1) + 1; t.progress[t.track] = 0; for (const f of MEDIA[t.medium].fields) if (f !== sf && f !== t.track && MEDIA[t.medium].scope[f] === sf) t.progress[f] = null; t.totals[t.track] = null; if (t.status !== 'reread') t.status = 'active'; });
  toast(html`On to ${progressText(S.titles.get(id).medium, S.titles.get(id).progress).toLowerCase()}`, [{ label: 'Undo', run: () => undoLast(id) }]);
};

/* ---- progress sheet ---- */
const numIn = (name, v, f, aria) => html`<input class="inp" name="${name}" aria-label="${aria}" value="${!has(v) ? '' : f === 'time' ? fmtTime(v) : v}" placeholder="${f === 'time' ? 'h:mm:ss' : 'Unknown'}" inputmode="${f === 'time' ? 'text' : 'decimal'}" autocomplete="off">`;
const progFields = (medium, p, tot) => html`<div class="pf">${MEDIA[medium].fields.map(f => html`<fieldset><legend>${FIELDS[f].label}</legend>${numIn('p_' + f, p[f], f, FIELDS[f].label)}${f === 'percent' ? '' : html`<span>of</span>${numIn('t_' + f, tot[f], f, FIELDS[f].label + ', known total')}`}</fieldset>`)}</div>`;
/* Reads progress inputs. Blank stays unknown (null). Returns an error string when a value makes no sense. */
function readProg(medium, d) {
  const p = cleanProg({}), t = cleanProg({});
  for (const f of MEDIA[medium].fields) for (const [pre, o] of [['p_', p], ['t_', t]]) {
    const s = String(d.get(pre + f) || '').trim().replace(',', '.'); if (!s) continue;
    const v = f === 'time' ? parseTime(s) : Number(s), lab = FIELDS[f].label.toLowerCase();
    if (!isFinite(v) || v < 0 || v > 1e7) return f === 'time' ? 'Write the timestamp as h:mm or h:mm:ss, for example 4:12:30.' : `The ${lab} needs to be a number.`;
    if (FIELDS[f].int && !Number.isInteger(v)) return `The ${lab} needs to be a whole number.`;
    if (f === 'percent' && v > 100) return 'Percent cannot be more than 100.';
    if (pre === 't_' && v === 0) continue; o[f] = v;
  }
  for (const f of MEDIA[medium].fields) if (has(t[f]) && has(p[f]) && p[f] > t[f]) return `The ${FIELDS[f].label.toLowerCase()} is past its known total. Raise the total or leave it blank.`;
  return { p, t };
}
const formErr = (f, m) => { let e = $('.err', f); if (!e) { e = document.createElement('p'); e.className = 'err'; e.setAttribute('role', 'alert'); $('.end', f).before(e); } e.textContent = m; e.scrollIntoView({ block: 'nearest' }); };
function openProgress(id, fresh) {
  const t = S.titles.get(id), M = MEDIA[t.medium], unknown = !has(t.progress[t.track]);
  const d = sheet('Set progress', html`<form data-form="progress" data-id="${id}"><p class="sub">${t.title}. Leave anything you do not know blank.</p>${progFields(t.medium, t.progress, t.totals)}
    ${M.tracks.length > 1 ? html`<label>One tap moves<select name="track">${M.tracks.map(x => opt(x, FIELDS[x].label, t.track))}</select></label>` : ''}
    <h3>Is this new?</h3><div class="opts tight"><label><input type="radio" name="mode" value="live" ${unknown && !fresh ? '' : raw('checked')}><span><b>I just ${t.medium === 'anime' ? 'watched' : t.medium === 'audiobook' ? 'listened to' : 'read'} this</b><small>Counts as activity.</small></span></label><label><input type="radio" name="mode" value="record" ${unknown && !fresh ? raw('checked') : ''}><span><b>I am correcting the record</b><small>For progress from before, or a mistake.</small></span></label></div><div class="end"><button class="btn pri">Save progress</button></div></form>`);
  const i = $(`[name="p_${t.track}"]`, d); i.focus(); i.select();
  /* A big jump or a step back is almost always a correction, so preselect that until you choose. */
  let chosen = false; $$('[name=mode]', d).forEach(r => r.addEventListener('change', () => { chosen = true; }));
  i.addEventListener('input', () => { if (chosen || unknown) return; const v = t.track === 'time' ? parseTime(i.value) : +i.value, j = (v - t.progress[t.track]) * unitMins(t); $(`[name=mode][value=${j > 360 || j < 0 ? 'record' : 'live'}]`, d).checked = true; });
}
ACT.setProgress = b => openProgress(b.dataset.id);
FORM.progress = (f, d) => {
  const id = f.dataset.id, cur = S.titles.get(id), r = readProg(cur.medium, d); if (typeof r === 'string') return formErr(f, r);
  closeSheet(); const mode = d.get('mode');
  const x = changeTitle(id, t => { t.track = d.get('track') || t.track; t.progress = { ...t.progress, ...Object.fromEntries(MEDIA[t.medium].fields.map(k => [k, r.p[k]])) }; for (const k of MEDIA[t.medium].fields) t.totals[k] = r.t[k]; if (mode === 'live' && ['planned', 'hold'].includes(t.status) && has(t.progress[t.track])) t.status = 'active'; }, { mode });
  const ends = atEnd(x.t) && !['completed', 'caughtup'].includes(x.t.status);
  toast(html`<b>${cur.title}</b> ${progressText(cur.medium, x.t.progress).toLowerCase()}`, [x.ev && { label: 'Undo', run: () => undoLast(id) }, ends && { label: 'That was the last one', run: () => openEnd(id) }]);
};

/* ---- add and edit ---- */
const mediumSel = (v, { name = 'medium', reactive = true, aria } = {}) => html`<select name="${name}" ${aria ? html`aria-label="${aria}"` : ''} ${reactive ? raw('data-change="medium"') : ''} required>${v ? '' : html`<option value="">Choose one</option>`}${Object.entries(MEDIA).map(([k, m]) => opt(k, m.label, v))}</select>`;
const statusSel = (m, v, name = 'status', aria = 'Status') => html`<select name="${name}" aria-label="${aria}">${Object.keys(STATUS).filter(k => k !== 'reread' || v === 'reread').map(k => opt(k, m ? statusLabel(k, m) : STATUS[k].label, v))}</select>`;
ACT.quickAdd = b => { const pre = b && b.dataset && b.dataset.title || ''; if (topSheet()) closeSheet();
  const last = [...live()].sort((a, c) => c.dateAdded - a.dateAdded)[0], m = last ? last.medium : 'manhwa';
  const d = sheet('Add a title', html`<form data-form="add"><label>Title<input class="inp" name="title" value="${pre}" required maxlength="300" data-input="dupe" autocomplete="off"></label><p class="dupe" id="dupe"></p>
    <div class="two"><label>Medium${mediumSel(m)}</label><label>Status${statusSel(m, 'active')}</label></div>
    <h3>Where are you now?</h3><p class="sub">Leave anything you do not know blank.</p><div id="mf">${progFields(m, {}, {})}</div>
    <div class="end"><button class="btn" name="more" value="1">Save and add details</button><button class="btn pri">Add title</button></div></form>`);
  $('[name=title]', d).focus(); if (pre) CHANGE.dupe($('[name=title]', d)); };
CHANGE.dupe = i => { const f = i.form, h = findDupes(i.value, null, f.dataset.id), m = f.elements.medium && f.elements.medium.value, o = $('#dupe'); if (!o) return; const same = h.filter(t => t.medium === m); o.innerHTML = !h.length ? '' : same.length ? html`You already have this as ${MEDIA[m].label.toLowerCase()}. <button type="button" class="lnk" data-act="openDupe" data-id="${same[0].id}">Open it</button>`.s : html`You have this as ${h.map(t => MEDIA[t.medium].label.toLowerCase()).join(' and ')}. A new entry keeps its own progress and is linked to it.`.s; };
ACT.openDupe = b => { closeSheet(); go('title/' + b.dataset.id); };
CHANGE.medium = i => { const f = i.form, m = i.value, d = new FormData(f), keep = readKeep(d); const mf = $('#mf', f); if (mf && m) mf.innerHTML = progFields(m, keep.p, keep.t).s; const st = f.elements.status; if (st && m) for (const o of st.options) o.textContent = statusLabel(o.value, m); if (f.elements.title && $('#dupe')) CHANGE.dupe(f.elements.title); };
const readKeep = d => { const p = {}, t = {}; for (const k in FIELDS) for (const [a, o] of [['p_', p], ['t_', t]]) { const s = d.get(a + k); if (s) { const v = k === 'time' ? parseTime(s) : +s; if (isFinite(v)) o[k] = v; } } return { p, t }; };
function insertTitles(arr, extra = []) {
  const ops = []; for (const t of arr) { const e = makeEvent(null, t, 'record', 'add'); ops.push({ s: 'titles', v: t }, { s: 'events', v: e }); }
  commit([...ops, ...extra]); afterActivity(null); Store.askPersist().then(() => { if (route.name === 'settings') render(); });
}
FORM.add = (f, d, sub) => {
  const medium = d.get('medium'), r = readProg(medium, d); if (typeof r === 'string') return formErr(f, r);
  const title = d.get('title').trim(); if (!title) return formErr(f, 'Give it a title first.');
  const dupes = findDupes(title), more = document.activeElement && document.activeElement.name === 'more';
  if (dupes.some(t => t.medium === medium) && !f.dataset.sure) { f.dataset.sure = 1; return formErr(f, 'You already have this title in this medium. Press Add again to keep a second copy anyway.'); }
  const stub = [...S.titles.values()].find(t => t.deleted && t.xpKey === norm(title) + '|' + medium);
  const t = newTitle({ title, medium, status: d.get('status'), progress: r.p, totals: r.t, lastAccessed: Date.now(), related: dupes.filter(x => x.medium !== medium).map(x => x.id), xpKey: stub ? stub.xpKey : undefined });
  const firstTrack = MEDIA[medium].tracks.find(x => has(t.progress[x])); if (firstTrack) t.track = firstTrack;
  closeSheet(); insertTitles([t], dupes.filter(x => x.medium !== medium).map(x => ({ s: 'titles', v: { ...clone(x), related: [...new Set([...x.related, t.id])], updatedAt: Date.now() } })));
  if (more) { go('title/' + t.id); setTimeout(() => openEdit(t.id), 60); } else toast(html`<b>${t.title}</b> added`, [{ label: 'Open', run: () => go('title/' + t.id) }]);
};
ACT.edit = b => openEdit(b.dataset.id);
function openEdit(id) {
  const t = S.titles.get(id), colls = meta('collections');
  const d = sheet('Edit title', html`<form data-form="edit" data-id="${id}"><div class="covedit">${cover(t, 'm')}<div><label class="btn">${icon('image')}Choose cover<input type="file" accept="image/*" data-change="coverPick" hidden></label><button type="button" class="lnk" data-act="coverClear">Use its sigil instead</button><input type="hidden" name="art" value="${t.artId || ''}"></div></div>
    <label>Title<input class="inp" name="title" value="${t.title}" required maxlength="300"></label><label>Alternative titles<input class="inp" name="alt" value="${t.alt.join(', ')}" placeholder="Separate with commas"></label>
    <label>${MEDIA[t.medium].creator}<input class="inp" name="creator" value="${t.creator}"></label>
    <div class="two"><label>Medium${mediumSel(t.medium, { reactive: false })}</label><label>Release<select name="pub">${Object.entries(PUB).map(([k, l]) => opt(k, l, t.pub))}</select></label></div>
    <h3>Genres</h3>${chips('genres', [...new Set([...GENRES, ...t.genres])].map(g => [g, g]), t.genres)}<h3>What it is like</h3><p class="sub">Used for filtering and recommendations.</p>${chips('traits', TRAITS.map(g => [g, g]), t.tags)}
    <label>Your own tags<input class="inp" name="tags" value="${t.tags.filter(x => !TRAITS.includes(x)).join(', ')}" placeholder="Separate with commas"></label>
    <label>Universe or series<input class="inp" name="universe" value="${t.universe}" list="unis"></label><datalist id="unis">${[...new Set(live().map(x => x.universe).filter(Boolean))].map(u => html`<option value="${u}">`)}</datalist>
    <h3>Collections</h3>${colls.length ? chips('colls', colls.map(c => [c.id, c.name]), t.collections) : ''}<label>New collection<input class="inp" name="newcoll" placeholder="Name"></label>
    <div class="two"><label>Platform<input class="inp" name="platform" value="${t.platform}" list="plats"></label><label>Minutes per ${t.track === 'time' ? 'session unit' : FIELDS[t.track].label.toLowerCase()}<input class="inp" name="mins" inputmode="decimal" value="${t.unitMinutes || ''}" placeholder="${t.track === 'time' ? 'Not used' : unitMins(t)}"></label></div><datalist id="plats">${[...new Set(live().map(x => x.platform).filter(Boolean))].map(u => html`<option value="${u}">`)}</datalist>
    <label>Link<input class="inp" name="link" type="url" value="${t.link}" placeholder="https://"></label>
    <div class="two"><label>Started<input class="inp" type="date" name="ds" value="${t.dateStarted || ''}"></label><label>Completed<input class="inp" type="date" name="dc" value="${t.dateCompleted || ''}"></label></div>
    <label>Notes<textarea name="notes" rows="4">${t.notes}</textarea></label><div class="end"><button class="btn pri">Save changes</button></div></form>`);
  return d;
}
let pendingArt = null;
CHANGE.coverPick = async i => { const f = i.form; try { const data = await readImage(i.files[0]); pendingArt = { id: uid(), data, updatedAt: Date.now() }; f.elements.art.value = pendingArt.id; const c = $('.covedit .cover', f); let im = $('img', c); if (!im) { im = document.createElement('img'); im.alt = ''; c.append(im); } im.src = data; im.classList.add('on'); topSheet().dataset.dirty = 1; } catch (e) { toast(e.message); } };
ACT.coverClear = b => { const f = b.closest('form'); f.elements.art.value = ''; pendingArt = null; const im = $('.covedit img', f); if (im) im.remove(); topSheet().dataset.dirty = 1; };
FORM.edit = (f, d) => {
  const id = f.dataset.id, cur = S.titles.get(id), t = clone(cur), ops = [], medium = d.get('medium');
  const linkv = d.get('link').trim(); if (linkv && !safeUrl(linkv)) return formErr(f, 'Links need to start with http:// or https://.');
  const mins = d.get('mins').trim() ? +d.get('mins').replace(',', '.') : null; if (mins !== null && !(mins > 0 && mins < 10000)) return formErr(f, 'Minutes need to be a number above zero.');
  if (!d.get('title').trim()) return formErr(f, 'Give it a title first.');
  Object.assign(t, { title: d.get('title').trim(), alt: list(d.get('alt')), creator: d.get('creator').trim(), pub: d.get('pub'), genres: d.getAll('genres'), tags: [...new Set([...d.getAll('traits'), ...list(d.get('tags'))])], universe: d.get('universe').trim(), platform: d.get('platform').trim(), link: safeUrl(linkv), unitMinutes: mins, dateStarted: d.get('ds') || null, dateCompleted: d.get('dc') || null, notes: d.get('notes').trim(), collections: d.getAll('colls'), updatedAt: Date.now() });
  if (medium !== t.medium) { t.medium = medium; if (!MEDIA[medium].tracks.includes(t.track)) t.track = MEDIA[medium].tracks.find(x => has(t.progress[x])) || MEDIA[medium].tracks[0]; }
  if (d.get('newcoll').trim()) t.collections = [...new Set([...t.collections, collectionFor(d.get('newcoll').trim(), ops)])];
  const art = d.get('art') || null; if (art !== t.artId) { if (t.artId) ops.push({ s: 'art', del: t.artId }); t.artId = art; if (art && pendingArt && pendingArt.id === art) ops.push({ s: 'art', v: pendingArt }); } pendingArt = null;
  ops.push({ s: 'titles', v: t }); closeSheet(); commit(ops); afterActivity(null); toast(html`<b>${t.title}</b> saved`);
};

/* ---- starter library ---- */
/* Medium here is only a suggestion for you to confirm. Nothing else is claimed about any title. */
const STARTER = [['Manga, manhwa and web novels', [['Solo Leveling', 'manhwa'], ['Eleceed', 'manhwa'], ['Shadow Slave', 'webnovel'], ['Overgeared', 'manhwa'], ['Hardcore Leveling Warrior', 'manhwa'], ['Emperor of Solo Play', 'manhwa'], ['The Last Adventurer', 'manhwa'], ['Reality Quest', 'manhwa'], ['Dungeon Crawler Carl', 'webnovel'], ['The Apothecary Diaries', 'manga']]], ['Books and audiobooks', [['The Lost Fleet', 'audiobook'], ['Online: The First Player', 'audiobook'], ['Integrated Universe', 'audiobook'], ['System Apocalypse', 'audiobook'], ['Dungeon Crawler Carl', 'audiobook']]]];
ACT.starter = () => { let i = 0; sheet('Starter library', html`<form data-form="starter"><p>Untick anything you do not want. The formats are suggestions, so check that each one matches the version you follow. Progress stays blank until you set it.</p>${STARTER.map(([h, l]) => html`<h3>${h}</h3><ul class="start">${l.map(([t, m]) => { const n = i++; const have = findDupes(t, m).length; return html`<li><label class="chk"><input type="checkbox" name="on" value="${n}" ${have ? '' : raw('checked')}><b>${t}</b></label><div class="two">${mediumSel(m, { name: 'm' + n, reactive: false, aria: 'Format of ' + t })}${statusSel(m, 'planned', 's' + n, 'Status of ' + t)}</div>${have ? html`<small>Already in your archive.</small>` : ''}</li>`; })}</ul>`)}<div class="end"><button class="btn pri">Add selected titles</button></div></form>`); };
FORM.starter = (f, d) => {
  const flat = STARTER.flatMap(x => x[1]), out = []; for (const n of d.getAll('on')) { const medium = d.get('m' + n), title = flat[n][0]; if (out.some(t => t.title === title && t.medium === medium)) continue; out.push(newTitle({ title, medium, status: d.get('s' + n), dateAdded: Date.now() - +n })); }
  if (!out.length) return formErr(f, 'Tick at least one title.');
  for (const a of out) for (const b of out) if (a !== b && a.title === b.title) a.related.push(b.id);
  closeSheet(); insertTitles(out, [setMeta('seen', { ...meta('seen'), starter: true })]); toast(`${plural(out.length, 'title')} added. Open each one to set where you are.`);
};
