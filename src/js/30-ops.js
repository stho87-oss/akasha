/* ---------- Operations on the library. Every progress or status change writes one event. ---------- */
const sideOf = t => ({ progress: clone(t.progress), status: t.status, run: t.run, dateStarted: t.dateStarted, dateCompleted: t.dateCompleted, total: t.totals[t.track] });
/* mode 'live' = you just read or watched it. mode 'record' = catching the archive up with the past. */
function makeEvent(before, after, mode, kind = 'change') {
  const at = Date.now();
  return { id: uid(), titleId: after.id, at, day: dayOf(at), mode, kind, medium: after.medium, track: after.track, before: before ? sideOf(before) : null, after: sideOf(after), void: false, updatedAt: at };
}
const lastAt = { v: 0 };
function changeTitle(id, fn, { mode = 'live', extra = [] } = {}) {
  const cur = S.titles.get(id); if (!cur) return null;
  const t = clone(cur); fn(t); t.updatedAt = t.lastAccessed = Date.now();
  if (t.status !== cur.status) {
    if ((t.status === 'active') && !t.dateStarted && mode === 'live' && cur.status === 'planned') t.dateStarted = today();
    if (t.status === 'completed' && !t.dateCompleted && mode === 'live') t.dateCompleted = today();
  }
  const ops = [{ s: 'titles', v: t }, ...extra];
  let ev = null;
  if (JSON.stringify(cur.progress) !== JSON.stringify(t.progress) || cur.status !== t.status || cur.run !== t.run) {
    ev = makeEvent(cur, t, mode); ev.at = Math.max(ev.at, lastAt.v + 1); lastAt.v = ev.at; ops.push({ s: 'events', v: ev });
  }
  commit(ops); afterActivity(ev);
  return { t, ev, cur };
}
/* Feature modules can listen for activity (achievements, rank). */
const activityHooks = []; const afterActivity = (ev, undone) => activityHooks.forEach(f => f(ev, undone));

function advance(id) {
  const t = S.titles.get(id); if (!t) return;
  const to = nextStep(t);
  if (to === null) return openProgress(id);
  if (atEnd(t) && t.status !== 'caughtup') return openEnd(id);
  const r = changeTitle(id, x => {
    x.progress[x.track] = to;
    if (x.status === 'planned' || x.status === 'hold') x.status = 'active';
    /* More came out than the total said. The old number is now wrong, so it follows your progress. */
    if (x.totals[x.track] && to > x.totals[x.track] && x.track !== 'time') x.totals[x.track] = to;
  });
  const end = atEnd(r.t) && r.t.status !== 'caughtup';
  toast(html`<b>${t.title}</b> ${progressText(t.medium, r.t.progress).toLowerCase()}`, [{ label: 'Undo', run: () => undoLast(id) }, end && { label: 'That was the last one', run: () => openEnd(id) }]);
  buzz();
}
const buzz = () => { try { if (motionOn() && navigator.vibrate) navigator.vibrate(12); } catch {} };
/* Undo restores progress and status exactly as they were before the latest event, even after a restart. */
function undoLast(id) {
  const evs = eventsOf(id), ev = evs[evs.length - 1], cur = S.titles.get(id);
  if (!ev || !ev.before || !cur) return toast('Nothing left to undo for this title.');
  const t = clone(cur), b = ev.before;
  Object.assign(t, { progress: clone(b.progress), status: b.status, run: b.run, dateStarted: b.dateStarted, dateCompleted: b.dateCompleted, updatedAt: Date.now() });
  if (t.track === ev.track) t.totals[t.track] = b.total;
  if (ev.after.run > b.run) t.runs = t.runs.filter(r => r.run < b.run);
  commit([{ s: 'titles', v: t }, { s: 'events', v: { ...ev, void: true, updatedAt: Date.now() } }]);
  afterActivity(ev, true);
  toast(html`Undone. <b>${t.title}</b> is back to ${progressText(t.medium, t.progress).toLowerCase()}`);
}
function setStatus(id, status, extraFn) {
  const cur = S.titles.get(id); if (!cur || (cur.status === status && !extraFn)) return;
  const r = changeTitle(id, t => {
    if (status === 'reread' && cur.status !== 'reread') {
      t.runs = [...t.runs, { run: t.run, progress: clone(t.progress), completed: t.dateCompleted }]; t.run += 1;
      for (const f of MEDIA[t.medium].fields) t.progress[f] = null;
      t.progress[t.track] = 0; const sf = scopeField(t.medium, t.track); if (sf) t.progress[sf] = 1;
    }
    if (cur.status === 'dropped' && status !== 'dropped') t.resurrected = (t.resurrected || 0) + 1;
    if (status === 'completed' && t.totals[t.track] && t.track !== 'percent') t.progress[t.track] = Math.max(t.progress[t.track] || 0, t.totals[t.track]);
    t.status = status; if (extraFn) extraFn(t);
  });
  toast(html`<b>${cur.title}</b> is now ${statusLabel(status, cur.medium).toLowerCase()}`, [r.ev && { label: 'Undo', run: () => undoLast(id) }]);
}
function patchTitle(id, patch) { const cur = S.titles.get(id); if (cur) return commit([{ s: 'titles', v: { ...clone(cur), ...patch, updatedAt: Date.now() } }]); }
function touch(id) { const t = S.titles.get(id); if (t && Date.now() - t.lastAccessed > 60000) { t.lastAccessed = Date.now(); Store.save([{ s: 'titles', v: t }]); } }
function removeTitles(ids) {
  const now = Date.now(), ops = ids.map(id => ({ s: 'titles', v: { ...clone(S.titles.get(id)), deleted: true, deletedAt: now, updatedAt: now } }));
  commit(ops);
  toast(ids.length > 1 ? `${ids.length} titles deleted` : html`<b>${S.titles.get(ids[0]).title}</b> deleted`, [{ label: 'Undo', run: () => restoreTitles(ids) }]);
}
function restoreTitles(ids) { commit(ids.map(id => { const t = clone(S.titles.get(id)); delete t.deleted; delete t.deletedAt; t.updatedAt = Date.now(); return { s: 'titles', v: t }; })); toast(plural(ids.length, 'title') + ' restored'); }
/* Purging removes contents but keeps a nameless stub so progress credit cannot be earned twice. */
function purgeTitles(ids) {
  const ops = [], set = new Set(ids);
  for (const id of ids) { const t = S.titles.get(id); if (t.artId) ops.push({ s: 'art', del: t.artId }); ops.push({ s: 'titles', v: { ...newTitle({ id, title: 'Deleted title', medium: t.medium, xpKey: t.xpKey }), deleted: true, purged: true, deletedAt: t.deletedAt } }); }
  for (const n of S.notes.values()) if (set.has(n.titleId)) ops.push({ s: 'notes', del: n.id });
  commit(ops);
}
function link(a, b, on) {
  const x = clone(S.titles.get(a)), y = clone(S.titles.get(b)); if (!x || !y || a === b) return;
  const f = (t, o) => { t.related = t.related.filter(r => r !== o); if (on) t.related.push(o); t.updatedAt = Date.now(); };
  f(x, b); f(y, a); commit([{ s: 'titles', v: x }, { s: 'titles', v: y }]);
}
const findDupes = (title, medium, skip) => { const k = norm(title); return live().filter(t => t.id !== skip && (norm(t.title) === k || t.alt.some(a => norm(a) === k)) && (!medium || t.medium === medium)); };
/* Images are resized on the device before saving. */
function readImage(file, max = 760) {
  return new Promise((res, rej) => {
    if (!file || !/^image\//.test(file.type || 'image/')) return rej(new Error('That file is not an image.'));
    const url = URL.createObjectURL(file), im = new Image();
    im.onload = () => { const k = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(im.width * k)); c.height = Math.max(1, Math.round(im.height * k)); const x = c.getContext('2d'); x.fillStyle = '#0a0f1f'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(url); res(c.toDataURL('image/jpeg', 0.84)); };
    im.onerror = () => { URL.revokeObjectURL(url); rej(new Error('That image could not be read.')); };
    im.src = url;
  });
}
