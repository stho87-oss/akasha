/* ---------- Backup, validation, merge ---------- */
const FORMAT = 1;
const checksum = data => hash(JSON.stringify(data)).toString(16);
async function buildBackup() {
  await Store.queue;
  let art = [...S.art.values()];
  if (Store.db) { const m = new Map((await Store.all('art')).map(a => [a.id, a])); for (const o of Store.pending) if (o.s === 'art' && o.v) m.set(o.v.id, o.v); art = [...m.values()]; }
  const m = clone(S.meta); delete m.backup;
  const data = { titles: [...S.titles.values()], notes: [...S.notes.values()], events: [...S.events.values()], art, meta: m };
  return { app: 'AKASHA', format: FORMAT, appVersion: APP_VERSION, exportedAt: new Date().toISOString(), counts: { titles: live().length, notes: data.notes.filter(n => !n.deleted).length, events: data.events.length, art: art.length }, checksum: checksum(data), data };
}
async function backupFile() {
  const b = await buildBackup(), name = `akasha-backup-${today()}-${p2(new Date().getHours())}${p2(new Date().getMinutes())}.json`;
  const file = new File([JSON.stringify(b)], name, { type: 'application/json' });
  return { b, name, file };
}
/* The file is built before the buttons appear, because phones only open the share menu right after a tap. */
async function exportBackup(share, { b, name, file }) {
  if (share) { try { await navigator.share({ files: [file], title: 'AKASHA backup' }); } catch (e) { if (e.name === 'AbortError') return toast('Backup cancelled. Nothing was saved.'); return exportBackup(false, { b, name, file }); } }
  else { const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }
  commit([setMeta('backup', { at: Date.now(), changes: 0 })]);
  afterActivity(null);
  toast(html`Backup handed over with ${plural(b.counts.titles, 'title')} and ${plural(b.counts.art, 'image')}. Check that <b>${name}</b> is where you expect it.`, [], 9000);
}
const canShareFile = () => { try { return !!navigator.canShare && navigator.canShare({ files: [new File(['{}'], 'a.json', { type: 'application/json' })] }); } catch { return false; } };

/* Returns { ok, error } or { ok, data, warnings }. Nothing is written here. */
function parseBackup(text) {
  let j; if (!text || !text.trim()) return { error: 'This file is empty.' };
  try { j = JSON.parse(text); } catch { return { error: 'This file is not readable JSON. It may be cut short or damaged. Try another copy of the backup.' }; }
  if (!j || typeof j !== 'object' || j.app !== 'AKASHA' || !j.data || typeof j.data !== 'object') return { error: 'This is not an AKASHA backup.' };
  if (typeof j.format !== 'number' || j.format < 1) return { error: 'This backup has no valid format number.' };
  if (j.format > FORMAT) return { error: `This backup comes from a newer AKASHA (format ${j.format}). Update this copy first, then import it.` };
  const d = j.data, warnings = [];
  if (!Array.isArray(d.titles)) return { error: 'This backup has no library inside it.' };
  if (j.checksum !== checksum(d)) warnings.push('The file was changed after it was exported, or is slightly damaged. Everything readable is listed below.');
  const take = (arr, fn, what) => { const m = new Map(); let bad = 0; for (const x of Array.isArray(arr) ? arr : []) { const c = fn(x); c && !m.has(c.id) ? m.set(c.id, c) : bad++; } if (bad) warnings.push(`${plural(bad, what)} could not be read and will be skipped.`); return m; };
  const r = { titles: take(d.titles, cleanTitle, 'title'), notes: take(d.notes, cleanNote, 'note'), events: take(d.events, cleanEvent, 'history entry', 'history entries'), art: take(d.art, cleanArt, 'image'), meta: {} };
  const known = id => r.titles.has(id) || S.titles.has(id);
  for (const k of ['notes', 'events']) for (const [id, x] of r[k]) if (!known(x.titleId)) r[k].delete(id);
  const m = d.meta && typeof d.meta === 'object' ? d.meta : {};
  const pr = m.profile || {}; r.meta.profile = { name: str(pr.name, 60), avatar: str(pr.avatar, 100) || null };
  const st = m.settings || {}, sd = META_DEFAULTS.settings; r.meta.settings = { ...sd, theme: str(st.theme, 30) || sd.theme, motion: oneOf(st.motion, { auto: 1, off: 1, on: 1 }, 'auto'), view: st.view === 'list' ? 'list' : 'grid', sort: str(st.sort, 20) || sd.sort };
  r.meta.collections = (Array.isArray(m.collections) ? m.collections : []).filter(c => c && str(c.id) && str(c.name)).map(c => ({ id: str(c.id, 100), name: str(c.name, 100) }));
  r.meta.ach = {}; for (const k in (m.ach && typeof m.ach === 'object' ? m.ach : {})) { const v = numOr(m.ach[k], null, 0, MAX_TS); if (v !== null && /^[\w-]{1,40}$/.test(k)) r.meta.ach[k] = v; }
  r.meta.seen = { starter: true, rank: str(m.seen && m.seen.rank, 20) || 'E' };
  return { ok: true, data: r, warnings, info: { exportedAt: str(j.exportedAt, 40), appVersion: str(j.appVersion, 20) } };
}
const sameTitle = (a, b) => { const f = t => JSON.stringify({ ...t, lastAccessed: 0, updatedAt: 0 }); return f(a) === f(b); };
/* A linked backup may use either device's ID. Keep the local key and every known alias. */
function localCopy(mine, b) {
  const mergedIds = [...new Set([...mine.mergedIds, b.id, ...b.mergedIds])].filter(id => id !== mine.id);
  return { ...b, id: mine.id, mergedIds, dateAdded: mine.dateAdded };
}
/* Works out what an import would do, title by title. */
function planImport(d) {
  const plan = { fresh: [], same: [], conflict: [], dupe: [], deletedHere: [], notesNew: 0, eventsNew: 0 };
  const merged = new Map(); for (const t of S.titles.values()) for (const m of t.mergedIds) merged.set(m, t.id);
  for (const b of d.titles.values()) {
    let mineId = S.titles.has(b.id) ? b.id : merged.get(b.id);
    if (!mineId) {
      const matches = new Set(b.mergedIds.map(id => S.titles.has(id) ? id : merged.get(id)).filter(id => id && !d.titles.has(id)));
      if (matches.size === 1) mineId = [...matches][0];
    }
    const mine = S.titles.get(mineId);
    if (b.deleted) { if (!mine) plan.same.push({ b, stub: true }); continue; }
    if (mine && mine.deleted) { plan.deletedHere.push({ b, mine }); continue; }
    if (mine) {
      const copy = localCopy(mine, b);
      if (sameTitle(mine, copy)) plan.same.push({ b, mine, into: mineId !== b.id ? mineId : null });
      else plan.conflict.push({ b, mine, pick: b.updatedAt > mine.updatedAt ? 'theirs' : 'mine' });
      continue;
    }
    const k = norm(b.title), dup = live().find(t => t.medium === b.medium && !d.titles.has(t.id) && (norm(t.title) === k || t.alt.some(a => norm(a) === k) || b.alt.some(a => norm(a) === norm(t.title))));
    dup ? plan.dupe.push({ b, mine: dup, pick: 'merge' }) : plan.fresh.push({ b });
  }
  for (const n of d.notes.values()) if (!S.notes.has(n.id) && !n.deleted) plan.notesNew++;
  for (const e of d.events.values()) if (!S.events.has(e.id)) plan.eventsNew++;
  return plan;
}
/* Same story, two records. Blank fields are filled, lists are joined, the further progress wins. */
function mergeTitles(mine, b) {
  const t = clone(mine);
  for (const k of ['creator', 'universe', 'platform', 'link', 'dateStarted', 'dateCompleted', 'artId', 'unitMinutes']) if (!t[k] && b[k]) t[k] = b[k];
  if (!has(t.rating)) t.rating = b.rating; t.fav = t.fav || b.fav; if (t.pub === 'unknown') t.pub = b.pub;
  for (const k of ['alt', 'genres', 'tags', 'collections', 'related']) t[k] = [...new Set([...t[k], ...b[k]])];
  if (b.notes && !t.notes.includes(b.notes)) t.notes = [t.notes, b.notes].filter(Boolean).join('\n\n');
  for (const f in t.totals) if (!has(t.totals[f])) t.totals[f] = b.totals[f];
  const track = has(t.progress[t.track]) ? t.track : b.track, c = comparePos(t.medium, track, t.progress, b.progress);
  if (c === -1 || (!has(t.progress[t.track]) && has(b.progress[b.track]))) { t.progress = clone(b.progress); t.track = b.track; t.status = b.status; }
  if (!t.backlog.reason) t.backlog.reason = b.backlog.reason; if (!t.backlog.by) t.backlog.by = b.backlog.by;
  t.mergedIds = [...new Set([...t.mergedIds, b.id, ...b.mergedIds])].filter(id => id !== t.id);
  if (b.platform === 'Tachimanga') t.lastAccessed = Math.max(t.lastAccessed, b.lastAccessed);
  if (JSON.stringify(t) !== JSON.stringify(mine)) t.updatedAt = Date.now();
  return t;
}
function importOps(d, plan, { revive = false } = {}) {
  const ops = [], to = new Map(), artNeeded = new Set(), idFix = new Map();
  const put = t => { ops.push({ s: 'titles', v: t }); if (t.artId) artNeeded.add(t.artId); };
  const collMap = new Map(), mine = meta('collections'), colls = [...mine];
  for (const c of d.meta.collections) { const hit = colls.find(x => x.id === c.id || norm(x.name) === norm(c.name)); if (hit) collMap.set(c.id, hit.id); else { colls.push(c); collMap.set(c.id, c.id); } }
  const fix = t => ({ ...t, collections: [...new Set(t.collections.map(c => collMap.get(c)).filter(Boolean))] });
  for (const x of plan.fresh) { put(fix(x.b)); to.set(x.b.id, x.b.id); }
  for (const x of plan.same) { if (x.stub) ops.push({ s: 'titles', v: x.b }); to.set(x.b.id, x.into || x.b.id); if (x.into) idFix.set(x.b.id, x.into); if (x.mine && x.mine.artId) artNeeded.add(x.mine.artId); }
  const linked = ({ mine, b }, useBackup) => {
    to.set(b.id, mine.id);
    if (mine.id !== b.id) idFix.set(b.id, mine.id);
    const copy = localCopy(mine, b);
    if (useBackup) put(fix(copy));
    else if (copy.mergedIds.length !== mine.mergedIds.length) put({ ...mine, mergedIds: copy.mergedIds });
  };
  for (const x of plan.conflict) linked(x, x.pick === 'theirs');
  for (const x of plan.deletedHere) if (revive) linked(x, true);
  for (const x of plan.dupe) {
    if (x.pick === 'skip') continue;
    if (x.pick === 'both') { put(fix(x.b)); to.set(x.b.id, x.b.id); continue; }
    put(mergeTitles(x.mine, fix(x.b))); to.set(x.b.id, x.mine.id); idFix.set(x.b.id, x.mine.id);
  }
  if (idFix.size) for (const o of ops) if (o.s === 'titles') o.v = { ...o.v, related: [...new Set(o.v.related.map(r => idFix.get(r) || r))].filter(r => r !== o.v.id) };
  for (const n of d.notes.values()) {
    const tid = to.get(n.titleId) || (S.titles.has(n.titleId) && !S.titles.get(n.titleId).deleted ? n.titleId : null); if (!tid) continue;
    const m = S.notes.get(n.id), v = { ...n, titleId: tid };
    if (!m) { ops.push({ s: 'notes', v }); continue; }
    if (m.deleted) { if (revive && !n.deleted) ops.push({ s: 'notes', v }); continue; }
    if (n.deleted || m.body === n.body) continue;
    /* Two versions of one note: the newer stays in place, the other is kept beside it. */
    const [win, lose] = n.updatedAt > m.updatedAt ? [v, m] : [m, v], cid = 'v' + hash(lose.id + lose.body).toString(16);
    ops.push({ s: 'notes', v: win }); if (!S.notes.has(cid)) ops.push({ s: 'notes', v: { ...lose, id: cid } });
  }
  for (const e of d.events.values()) {
    const tid = to.get(e.titleId) || (S.titles.has(e.titleId) ? e.titleId : null); if (!tid) continue;
    const m = S.events.get(e.id); if (!m || (e.void && !m.void)) ops.push({ s: 'events', v: { ...e, titleId: tid } });
  }
  const p = meta('profile'), prof = { name: p.name || d.meta.profile.name, avatar: p.avatar || d.meta.profile.avatar }; if (prof.avatar) artNeeded.add(prof.avatar);
  for (const a of d.art.values()) if (artNeeded.has(a.id)) ops.push({ s: 'art', v: a, soft: true });
  const ach = { ...meta('ach') }; for (const k in d.meta.ach) ach[k] = Math.min(ach[k] || Infinity, d.meta.ach[k]);
  ops.push(setMeta('collections', colls), setMeta('profile', prof), setMeta('ach', ach), setMeta('seen', { ...meta('seen'), starter: true }));
  return ops;
}
function replaceOps(d) {
  const ops = ['titles', 'notes', 'events', 'art', ].map(s => ({ s, clear: true }));
  for (const s of ['titles', 'notes', 'events', 'art']) for (const v of d[s].values()) ops.push({ s, v });
  for (const k in d.meta) ops.push(setMeta(k, d.meta[k])); return ops;
}
/* Takes a full snapshot first, so an import can always be reversed. */
async function runImport(ops) {
  if (Store.mode === 'ok') { const snap = await buildBackup(); try { await Store.write([{ s: 'meta', v: { k: 'snapshot', at: Date.now(), json: JSON.stringify(snap) } }]); } catch { return { error: 'There is not enough room to keep a safety copy, so nothing was imported. Export a backup and free some space, then try again.' }; } }
  if (Store.mode === 'failing') return { error: 'Saving is failing right now, so nothing was imported. Your library is unchanged.' };
  if (Store.mode === 'ok') {
    /* Write first, then show it: a refused import leaves both disk and screen untouched. */
    try { await Store.queue; await Store.write(ops.map(({ soft, ...o }) => o)); } catch (e) { return { error: 'The device refused the import, so nothing was changed. ' + (e && e.message || '') }; }
    lsSet('akasha.count', '1'); await loadAll(); lsSet('akasha.count', String(live().length)); if (chan) chan.postMessage('changed');
  } else applyOps(ops);
  render(); return { ok: true };
}
async function undoImport() {
  const s = await Store.get('meta', 'snapshot'); if (!s) return toast('There is no safety copy to go back to.');
  const p = parseBackup(s.json); if (!p.ok) return toast('The safety copy could not be read. Nothing was changed.');
  const r = await runImport(replaceOps(p.data)); toast(r.error || 'Your library is back to how it was before the import.');
}
