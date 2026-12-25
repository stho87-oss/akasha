'use strict';
(() => {
const APP_VERSION = '0.2.0';

/* ==== 00-util.js ==== */
/* ---------- Utilities: safe HTML, ids, dates, small helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
class Raw { constructor(s) { this.s = s; } toString() { return this.s; } }
const raw = s => new Raw(String(s));
const esc = v => String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const out = v => v == null || v === false || v === true ? '' : v instanceof Raw ? v.s : Array.isArray(v) ? v.map(out).join('') : esc(v);
/* html`...` escapes every interpolated value unless it is itself html`...` or raw(). Always use it. */
const html = (st, ...v) => new Raw(st.reduce((a, s, i) => a + s + (i < v.length ? (typeof v[i] === 'boolean' && s.endsWith('="') ? String(v[i]) : out(v[i])) : ''), ''));
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join(''));
const clone = o => o === undefined ? undefined : JSON.parse(JSON.stringify(o));
const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
const p2 = n => String(n).padStart(2, '0');
const dayOf = ts => { const d = new Date(ts); return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`; };
const today = () => dayOf(Date.now());
const DAY = 864e5;
const fmtDate = v => { if (!v) return ''; const d = typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v) ? new Date(v + 'T12:00') : new Date(v); return isNaN(d) ? '' : d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }); };
const ago = ts => { const d = Math.round((new Date(today() + 'T12:00') - new Date(dayOf(ts) + 'T12:00')) / DAY); return d <= 0 ? 'today' : d === 1 ? 'yesterday' : d < 14 ? `${d} days ago` : d < 60 ? `${Math.round(d / 7)} weeks ago` : d < 730 ? `${Math.round(d / 30.4)} months ago` : `${Math.round(d / 365)} years ago`; };
const plural = (n, w, ws) => `${fmtNum(n)} ${n === 1 ? w : ws || w + 's'}`;
const fmtNum = n => Number(n).toLocaleString(undefined, { maximumFractionDigits: 2 });
const norm = s => String(s || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
/* Seconds <-> "h:mm:ss". "1:30" is read as hours:minutes because audiobooks are long. */
const fmtTime = s => { if (s == null) return ''; s = Math.round(s); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return `${h}:${p2(m)}:${p2(x)}`; };
const sayTime = s => { s = Math.round(s); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return [h ? h + 'h' : '', m ? m + 'm' : '', x ? x + 's' : ''].filter(Boolean).join(' ') || '0m'; };
const parseTime = v => { v = String(v || '').trim(); if (!v) return null; let m; if (/^\d+(:\d{1,2}){1,2}$/.test(v)) { const p = v.split(':').map(Number); return p[0] * 3600 + p[1] * 60 + (p[2] || 0); } if ((m = v.match(/^(?:(\d+(?:\.\d+)?)\s*h)?\s*(?:(\d+)\s*m)?\s*(?:(\d+)\s*s)?$/i)) && (m[1] || m[2] || m[3])) return Math.round((+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + (+m[3] || 0)); return NaN; };
const safeUrl = u => { try { const x = new URL(u); return /^https?:$/.test(x.protocol) ? x.href : ''; } catch { return ''; } };
const list = s => [...new Set(String(s || '').split(',').map(x => x.trim()).filter(Boolean))];
const lsGet = k => { try { return localStorage.getItem(k); } catch { return null; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, v); return true; } catch { return false; } };

/* ==== 10-schema.js ==== */
/* ---------- Domain schema: media, units, statuses, validation ---------- */
/* fields: progress fields shown for the medium. tracks: which can be the one-tap unit.
   scope(track): the field the unit restarts inside (episodes restart each season). */
const MEDIA = {
  anime:      { label: 'Anime', many: 'Anime', verb: 'Watching', again: 'Rewatching', fields: ['season', 'episode'], tracks: ['episode'], scope: { episode: 'season' }, creator: 'Studio or creator', sides: 3 },
  manga:      { label: 'Manga', many: 'Manga', verb: 'Reading', again: 'Rereading', fields: ['chapter', 'volume'], tracks: ['chapter', 'volume'], scope: {}, creator: 'Author or artist', sides: 4 },
  manhwa:     { label: 'Manhwa', many: 'Manhwa', verb: 'Reading', again: 'Rereading', fields: ['chapter', 'volume'], tracks: ['chapter', 'volume'], scope: {}, creator: 'Author or artist', sides: 5 },
  manhua:     { label: 'Manhua', many: 'Manhua', verb: 'Reading', again: 'Rereading', fields: ['chapter', 'volume'], tracks: ['chapter', 'volume'], scope: {}, creator: 'Author or artist', sides: 6 },
  webnovel:   { label: 'Web novel', many: 'Web novels', verb: 'Reading', again: 'Rereading', fields: ['chapter', 'volume', 'percent'], tracks: ['chapter', 'volume', 'percent'], scope: {}, creator: 'Author', sides: 7 },
  lightnovel: { label: 'Light novel', many: 'Light novels', verb: 'Reading', again: 'Rereading', fields: ['volume', 'chapter', 'percent'], tracks: ['volume', 'chapter', 'percent'], scope: { chapter: 'volume', percent: 'volume' }, creator: 'Author', sides: 8 },
  book:       { label: 'Book', many: 'Books', verb: 'Reading', again: 'Rereading', fields: ['book', 'chapter', 'percent'], tracks: ['chapter', 'percent', 'book'], scope: { chapter: 'book', percent: 'book' }, creator: 'Author', sides: 9 },
  audiobook:  { label: 'Audiobook', many: 'Audiobooks', verb: 'Listening', again: 'Relistening', fields: ['book', 'time', 'chapter', 'percent'], tracks: ['time', 'chapter', 'percent', 'book'], scope: { time: 'book', chapter: 'book', percent: 'book' }, creator: 'Author or narrator', sides: 12 },
};
/* xp per unit; mins = default minutes per unit; step = one-tap advance */
const FIELDS = {
  season:  { label: 'Season', int: true },
  episode: { label: 'Episode', step: 1, xp: 10, mins: 24 },
  volume:  { label: 'Volume', step: 1, xp: 20, mins: 60 },
  chapter: { label: 'Chapter', step: 1, xp: 4, mins: 12 },
  book:    { label: 'Book', step: 1, xp: 100, mins: 480, int: true },
  time:    { label: 'Timestamp', step: 900, xp: 0.3 / 60, mins: 1 / 60 },
  percent: { label: 'Percent', step: 5, xp: 1.2, mins: 5 },
};
const COMIC = ['manga', 'manhwa', 'manhua'];
const unitXp = (medium, f) => f === 'chapter' && COMIC.includes(medium) ? 3 : FIELDS[f].xp;
const unitMins = t => t.unitMinutes || (t.track === 'chapter' && COMIC.includes(t.medium) ? 5 : FIELDS[t.track].mins);
const STATUS = {
  active:    { label: 'In progress' },
  caughtup:  { label: 'Caught Up', hint: 'You have everything released so far, and the series is still going.' },
  completed: { label: 'Completed', hint: 'The work is finished and so are you.' },
  hold:      { label: 'On Hold' },
  dropped:   { label: 'Dropped' },
  planned:   { label: 'Plan to Start' },
  reread:    { label: 'Rereading or Rewatching' },
};
const statusLabel = (s, m) => s === 'active' ? MEDIA[m].verb : s === 'reread' ? MEDIA[m].again : STATUS[s].label;
const PUB = { unknown: 'Not sure', ongoing: 'Still releasing', finished: 'Finished' };
const GENRES = ['Action', 'Adventure', 'Comedy', 'Drama', 'Fantasy', 'Historical', 'Horror', 'Isekai', 'LitRPG', 'Martial Arts', 'Mystery', 'Progression', 'Psychological', 'Romance', 'Sci-Fi', 'Slice of Life', 'Supernatural', 'Thriller', 'Tragedy', 'War'];
const TRAITS = ['Overpowered lead', 'Underdog', 'Clever', 'Political intrigue', 'Heartbreaking', 'Funny', 'Deep world', 'Comfort'];
const DROP_REASONS = ['Poor pacing', 'Repetitive plot', 'Weak protagonist', 'Excessive filler', 'Declining quality', 'Lost interest', 'Translation quality', 'Other'];
const FRAG = {
  event:   { label: 'What happened last', short: 'Happened' },
  cast:    { label: 'Character to remember', short: 'Character' },
  power:   { label: 'Ability or relationship', short: 'Ability' },
  mystery: { label: 'Unresolved mystery', short: 'Mystery' },
  predict: { label: 'Prediction', short: 'Prediction' },
  moment:  { label: 'Favourite moment', short: 'Moment' },
  ask:     { label: 'Question', short: 'Question' },
  theory:  { label: 'Personal theory', short: 'Theory' },
};
const scopeField = (medium, track) => MEDIA[medium].scope[track] || null;

/* ---- progress maths ---- */
const has = v => v !== null && v !== undefined;
const fmtField = (f, v) => f === 'time' ? sayTime(v) : f === 'percent' ? fmtNum(v) + '%' : `${FIELDS[f].label.toLowerCase()} ${fmtNum(v)}`;
function progressText(medium, p, none = 'Progress not recorded') {
  const parts = ['season', 'book', 'volume', 'chapter', 'episode', 'time', 'percent'].filter(f => MEDIA[medium].fields.includes(f) && has(p[f])).map(f => fmtField(f, p[f]));
  if (!parts.length) return none;
  const s = parts.join(', '); return s[0].toUpperCase() + s.slice(1);
}
function percentOf(t) {
  if (t.status === 'completed') return 100;
  const v = t.progress[t.track], tot = t.totals[t.track];
  if (t.track !== 'percent' && has(v) && tot) return clamp(v / tot * 100, 0, 100);
  return has(t.progress.percent) ? t.progress.percent : null;
}
/* Compares two positions on one unit. Returns -1, 0, 1, or null when they cannot be compared. */
function comparePos(medium, track, a, b) {
  const sf = scopeField(medium, track);
  if (sf && (has(a[sf]) || has(b[sf]))) {
    if (!has(a[sf]) || !has(b[sf])) return null;
    if (a[sf] !== b[sf]) return Math.sign(a[sf] - b[sf]);
  }
  if (!has(a[track]) || !has(b[track])) return null;
  return Math.sign(a[track] - b[track]);
}
function nextStep(t) {
  const f = t.track, v = t.progress[f]; if (!has(v)) return null;
  const st = FIELDS[f].step; let to = f === 'chapter' || f === 'episode' || f === 'volume' ? Math.floor(v) + 1 : v + st;
  if (f === 'percent') to = Math.min(100, to);
  if (f === 'time' && t.totals.time) to = Math.min(t.totals.time, to);
  return to;
}
const stepLabel = t => t.track === 'time' ? '+15m' : t.track === 'percent' ? '+5%' : '+1';
const atEnd = t => { const v = t.progress[t.track], tot = t.track === 'percent' ? 100 : t.totals[t.track]; return has(v) && !!tot && v >= tot; };

/* ---- validation: every record read from a backup goes through these ---- */
const str = (v, max = 500) => typeof v === 'string' ? v.slice(0, max) : typeof v === 'number' ? String(v) : '';
const numOr = (v, d = null, lo = 0, hi = 1e7) => typeof v === 'number' && isFinite(v) && v >= lo && v <= hi ? v : d;
const dateOr = v => typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v) && !isNaN(new Date(v + 'T12:00')) ? v : null;
const strs = (v, n = 60) => Array.isArray(v) ? [...new Set(v.map(x => str(x, 200).trim()).filter(Boolean))].slice(0, n) : [];
const oneOf = (v, o, d) => typeof v === 'string' && Object.prototype.hasOwnProperty.call(o, v) ? v : d;
const cleanProg = p => { const r = {}; p = p && typeof p === 'object' ? p : {}; for (const f in FIELDS) r[f] = numOr(p[f], null, 0, f === 'percent' ? 100 : 1e7); return r; };
const MAX_TS = 4102444800000; const tsOr = (v, d) => numOr(v, d, 0, MAX_TS);
function cleanTitle(o) {
  if (!o || typeof o !== 'object' || !str(o.id, 100) || !str(o.title).trim()) return null;
  const medium = oneOf(o.medium, MEDIA, null); if (!medium) return null;
  const now = Date.now(), b = o.backlog || {}, d = o.drop || {};
  const t = {
    id: str(o.id, 100), title: str(o.title).trim(), alt: strs(o.alt), creator: str(o.creator), medium,
    genres: strs(o.genres), tags: strs(o.tags), universe: str(o.universe, 200), artId: str(o.artId, 100) || null,
    track: MEDIA[medium].tracks.includes(o.track) ? o.track : MEDIA[medium].tracks[0],
    progress: cleanProg(o.progress), totals: cleanProg(o.totals), status: oneOf(o.status, STATUS, 'planned'), pub: oneOf(o.pub, PUB, 'unknown'),
    rating: numOr(o.rating, null, 0, 10), fav: o.fav === true,
    dateAdded: tsOr(o.dateAdded, now), dateStarted: dateOr(o.dateStarted), dateCompleted: dateOr(o.dateCompleted),
    lastAccessed: tsOr(o.lastAccessed, 0), updatedAt: tsOr(o.updatedAt, now),
    platform: str(o.platform, 200), link: safeUrl(str(o.link, 2000)), notes: str(o.notes, 50000),
    related: strs(o.related, 200), collections: strs(o.collections, 200), unitMinutes: numOr(o.unitMinutes, null, 0.01, 10000),
    backlog: { priority: oneOf(b.priority, { high: 1, normal: 1, low: 1 }, 'normal'), order: numOr(b.order, 0, -1e9, 1e14), reason: str(b.reason, 2000), by: str(b.by, 200), commitment: str(b.commitment, 200) },
    drop: { reasons: strs(d.reasons).filter(x => DROP_REASONS.includes(x)), note: str(d.note, 5000), at: dateOr(d.at) },
    run: numOr(o.run, 1, 1, 1000), runs: Array.isArray(o.runs) ? o.runs.slice(0, 200).map(r => ({ run: numOr(r && r.run, 1), progress: cleanProg(r && r.progress), completed: dateOr(r && r.completed) })) : [],
    xpKey: str(o.xpKey, 600) || norm(o.title) + '|' + medium, mergedIds: strs(o.mergedIds, 200), resurrected: numOr(o.resurrected, 0),
  };
  if (o.deleted === true) { t.deleted = true; t.deletedAt = tsOr(o.deletedAt, now); if (o.purged === true) t.purged = true; }
  return t;
}
function cleanNote(o) {
  if (!o || typeof o !== 'object' || !str(o.id, 100) || !str(o.titleId, 100) || !str(o.body, 50000).trim()) return null;
  const n = { id: str(o.id, 100), titleId: str(o.titleId, 100), type: oneOf(o.type, FRAG, 'event'), body: str(o.body, 50000), progress: cleanProg(o.progress), at: tsOr(o.at, Date.now()), updatedAt: tsOr(o.updatedAt, Date.now()), run: numOr(o.run, 1), resolved: o.resolved === true };
  if (o.deleted === true) n.deleted = true;
  return n;
}
const cleanSide = s => s && typeof s === 'object' ? { progress: cleanProg(s.progress), status: oneOf(s.status, STATUS, 'planned'), run: numOr(s.run, 1), dateStarted: dateOr(s.dateStarted), dateCompleted: dateOr(s.dateCompleted), total: numOr(s.total, null) } : null;
function cleanEvent(o) {
  if (!o || typeof o !== 'object' || !str(o.id, 100) || !str(o.titleId, 100) || !oneOf(o.medium, MEDIA, null) || !oneOf(o.track, FIELDS, null)) return null;
  const at = numOr(o.at, null, 0, MAX_TS), after = cleanSide(o.after); if (at === null || !after) return null;
  return { id: str(o.id, 100), titleId: str(o.titleId, 100), at, day: dateOr(o.day) || dayOf(at), mode: o.mode === 'live' ? 'live' : 'record', kind: oneOf(o.kind, { add: 1, change: 1 }, 'change'), medium: o.medium, track: o.track, before: cleanSide(o.before), after, void: o.void === true, updatedAt: tsOr(o.updatedAt, at) };
}
function cleanArt(o) {
  if (!o || typeof o !== 'object' || !str(o.id, 100) || typeof o.data !== 'string' || o.data.length > 8e6 || !/^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(o.data)) return null;
  return { id: str(o.id, 100), data: o.data, updatedAt: tsOr(o.updatedAt, Date.now()) };
}
function newTitle(o) {
  return cleanTitle({ id: uid(), dateAdded: Date.now(), updatedAt: Date.now(), lastAccessed: 0, backlog: { order: Date.now() }, ...o });
}

/* ==== 20-store.js ==== */
/* ---------- Storage: IndexedDB with verification, retry and an honest fallback ---------- */
const DB_NAME = 'akasha', DB_VER = 1, STORES = ['titles', 'notes', 'events', 'art', 'meta'];
const Store = {
  db: null,
  /* ok: saving works. memory: nothing is being saved. failing: a write failed, changes are queued. */
  mode: 'ok', reason: '', proven: false, lost: false, persisted: null, pending: [], queue: Promise.resolve(),
  open() {
    return new Promise((res, rej) => {
      if (!window.indexedDB) return rej(new Error('This browser offers no IndexedDB storage here.'));
      let r; try { r = indexedDB.open(DB_NAME, DB_VER); } catch (e) { return rej(e); }
      const to = setTimeout(() => rej(new Error('Storage did not respond.')), 8000);
      r.onupgradeneeded = () => { for (const s of STORES) if (!r.result.objectStoreNames.contains(s)) r.result.createObjectStore(s, { keyPath: s === 'meta' ? 'k' : 'id' }); };
      r.onblocked = () => {};
      r.onerror = () => { clearTimeout(to); rej(r.error || new Error('Storage could not be opened.')); };
      r.onsuccess = () => { clearTimeout(to); const db = r.result; db.onversionchange = () => db.close(); db.onclose = () => { this.db = null; }; res(db); };
    });
  },
  all(s) { return new Promise((res, rej) => { const q = this.db.transaction(s).objectStore(s).getAll(); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); }); },
  get(s, k) { return new Promise((res, rej) => { if (!this.db) return res(undefined); const q = this.db.transaction(s).objectStore(s).get(k); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); }); },
  /* ops: [{ s: store, v: record } | { s, del: key } | { s, clear: true }]; all or nothing */
  write(ops) {
    return new Promise((res, rej) => {
      if (!this.db) return rej(new Error('Storage is closed.'));
      const tx = this.db.transaction([...new Set(ops.map(o => o.s))], 'readwrite');
      tx.oncomplete = () => res(); tx.onabort = tx.onerror = () => rej(tx.error || new Error('Write was refused.'));
      try { for (const o of ops) { const st = tx.objectStore(o.s); o.clear ? st.clear() : 'del' in o ? st.delete(o.del) : st.put(o.v); } }
      catch (e) { try { tx.abort(); } catch {} rej(e); }
    });
  },
  async init() {
    const expected = +(lsGet('akasha.count') || 0);
    try {
      this.db = await this.open();
      const boot = await this.get('meta', 'boot');
      this.proven = !!boot;                       // written by an earlier session and still here
      this.lost = !boot && expected > 0;          // we once had titles, storage is now empty
      const token = uid();
      await this.write([{ s: 'meta', v: { k: 'boot', first: boot ? boot.first : Date.now(), token } }]);
      const back = await this.get('meta', 'boot');
      if (!back || back.token !== token) throw new Error('Saved data did not read back correctly.');
    } catch (e) { this.mode = 'memory'; this.reason = e && e.message || 'Storage is unavailable.'; this.db = null; this.lost = expected > 0; }
    try { this.persisted = navigator.storage && navigator.storage.persisted ? await navigator.storage.persisted() : null; } catch {}
  },
  async askPersist() { try { if (this.mode !== 'memory' && !this.persisted && navigator.storage && navigator.storage.persist) this.persisted = await navigator.storage.persist(); } catch {} },
  /* Queue a write. Changes always reach the screen; if saving fails the banner says so and they are retried. */
  save(ops) {
    if (this.mode === 'memory') { this.unsaved = (this.unsaved || 0) + 1; return Promise.resolve(false); }
    const run = async () => {
      const batch = [...this.pending, ...ops];
      try {
        if (!this.db) this.db = await this.open();
        await this.write(batch); this.pending = [];
        if (this.mode === 'failing') { this.mode = 'ok'; this.reason = ''; Store.onmode(); }
        return true;
      } catch (e) {
        this.pending = batch; this.mode = 'failing';
        this.reason = e && e.name === 'QuotaExceededError' ? 'This device is out of storage space for the app.' : e && e.message || 'A save failed.';
        Store.onmode(); return false;
      }
    };
    return this.queue = this.queue.then(run, run);
  },
  onmode() {},
};

/* ---------- In-memory state, mirrored to storage by commit() ---------- */
const S = { titles: new Map(), notes: new Map(), events: new Map(), art: new Map(), meta: {} };
const META_DEFAULTS = {
  profile: { name: '', avatar: null }, settings: { theme: 'midnight', motion: 'auto', view: 'grid', sort: 'touched', dailyCap: true },
  collections: [], ach: {}, backup: { at: 0, changes: 0 }, seen: { starter: false, rank: 'E' },
};
const meta = k => S.meta[k] || (S.meta[k] = clone(META_DEFAULTS[k]) ?? {});
const chan = 'BroadcastChannel' in window ? new BroadcastChannel('akasha') : null;
let stamp = 0; const caches = {};
/* Derived values are recomputed only after a commit. */
const derived = (k, fn) => { const c = caches[k]; if (c && c.s === stamp) return c.v; const v = fn(); caches[k] = { s: stamp, v }; return v; };

function applyOps(ops) {
  for (const o of ops) {
    if (o.s === 'meta') { if (o.clear) S.meta = {}; else if ('del' in o) delete S.meta[o.del]; else S.meta[o.v.k] = o.v.v; continue; }
    const m = S[o.s]; o.clear ? m.clear() : 'del' in o ? m.delete(o.del) : m.set(o.v.id, o.v);
  }
  stamp++;
}
async function commit(ops, { quiet } = {}) {
  const user = ops.some(o => o.s !== 'meta');
  if (user) { const b = meta('backup'); ops = [...ops, { s: 'meta', v: { k: 'backup', v: { ...b, changes: (b.changes || 0) + 1 } } }]; }
  applyOps(ops);
  if (!quiet) render();
  const ok = await Store.save(ops);
  if (ok) { lsSet('akasha.count', String(live().length)); if (chan) chan.postMessage('changed'); }
  return ok;
}
const setMeta = (k, v) => ({ s: 'meta', v: { k, v } });
const live = () => derived('live', () => [...S.titles.values()].filter(t => !t.deleted));
const notesOf = id => [...S.notes.values()].filter(n => n.titleId === id && !n.deleted).sort((a, b) => b.at - a.at);
const eventsBy = () => derived('evBy', () => { const m = new Map(); for (const e of [...S.events.values()].sort((a, b) => a.at - b.at)) { if (e.void) continue; m.has(e.titleId) ? m.get(e.titleId).push(e) : m.set(e.titleId, [e]); } return m; });
const eventsOf = id => eventsBy().get(id) || [];
async function loadAll() {
  const [t, n, e, m] = await Promise.all(['titles', 'notes', 'events', 'meta'].map(s => Store.all(s)));
  S.titles = new Map(t.map(x => [x.id, x])); S.notes = new Map(n.map(x => [x.id, x])); S.events = new Map(e.map(x => [x.id, x]));
  S.meta = {}; for (const x of m) if (x.k !== 'boot' && x.k !== 'snapshot') S.meta[x.k] = x.v;
  S.art.clear(); stamp++;
}
async function getArt(id) {
  if (S.art.has(id)) return S.art.get(id).data;
  try { const a = await Store.get('art', id); if (a) { if (S.art.size > 400 && Store.mode === 'ok') S.art.delete(S.art.keys().next().value); S.art.set(id, a); return a.data; } } catch {}
  return null;
}
if (chan) chan.onmessage = async () => { if (Store.mode === 'ok') { await Store.queue; await loadAll(); render(); } };

/* ==== 30-ops.js ==== */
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

/* ==== 40-backup.js ==== */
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
async function exportBackup(share) {
  const b = await buildBackup(), name = `akasha-backup-${today()}-${p2(new Date().getHours())}${p2(new Date().getMinutes())}.json`;
  const file = new File([JSON.stringify(b)], name, { type: 'application/json' });
  if (share) { try { await navigator.share({ files: [file], title: 'AKASHA backup' }); } catch (e) { if (e.name === 'AbortError') return toast('Backup cancelled. Nothing was saved.'); return exportBackup(false); } }
  else { const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }
  commit([setMeta('backup', { at: Date.now(), changes: 0 })]);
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
/* Works out what an import would do, title by title. */
function planImport(d) {
  const plan = { fresh: [], same: [], conflict: [], dupe: [], deletedHere: [], notesNew: 0, eventsNew: 0 };
  const merged = new Map(); for (const t of S.titles.values()) for (const m of t.mergedIds) merged.set(m, t.id);
  for (const b of d.titles.values()) {
    const mineId = S.titles.has(b.id) ? b.id : merged.get(b.id), mine = S.titles.get(mineId);
    if (b.deleted) { if (!mine) plan.same.push({ b, stub: true }); continue; }
    if (mine && mine.deleted) { plan.deletedHere.push({ b, mine }); continue; }
    if (mine && mineId !== b.id) { plan.same.push({ b, mine, into: mineId }); continue; }
    if (mine) { sameTitle(mine, b) ? plan.same.push({ b, mine }) : plan.conflict.push({ b, mine, pick: b.updatedAt > mine.updatedAt ? 'theirs' : 'mine' }); continue; }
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
  t.mergedIds = [...new Set([...t.mergedIds, b.id, ...b.mergedIds])]; t.updatedAt = Date.now(); return t;
}
function importOps(d, plan, { revive = false } = {}) {
  const ops = [], to = new Map(), artNeeded = new Set(), idFix = new Map();
  const put = t => { ops.push({ s: 'titles', v: t }); if (t.artId) artNeeded.add(t.artId); };
  const collMap = new Map(), mine = meta('collections'), colls = [...mine];
  for (const c of d.meta.collections) { const hit = colls.find(x => x.id === c.id || norm(x.name) === norm(c.name)); if (hit) collMap.set(c.id, hit.id); else { colls.push(c); collMap.set(c.id, c.id); } }
  const fix = t => ({ ...t, collections: [...new Set(t.collections.map(c => collMap.get(c)).filter(Boolean))] });
  for (const x of plan.fresh) { put(fix(x.b)); to.set(x.b.id, x.b.id); }
  for (const x of plan.same) { if (x.stub) ops.push({ s: 'titles', v: x.b }); to.set(x.b.id, x.into || x.b.id); if (x.into) idFix.set(x.b.id, x.into); if (x.mine && x.mine.artId) artNeeded.add(x.mine.artId); }
  for (const x of plan.conflict) { to.set(x.b.id, x.b.id); if (x.pick === 'theirs') put(fix(x.b)); }
  for (const x of plan.deletedHere) if (revive) { put(fix(x.b)); to.set(x.b.id, x.b.id); }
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

/* ==== 50-ui.js ==== */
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
let toastTimer;
function toast(msg, actions = [], ms = 6000) {
  const host = $('#toast'); actions = actions.filter(Boolean).slice(0, 2);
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

/* ==== 60-gate.js ==== */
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
    <section class="hero"><a class="altar" href="#/title/${hero.id}">${ring(hero)}${cover(hero, 'l')}</a>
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

/* ==== 61-archive.js ==== */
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

/* ==== 62-title.js ==== */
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
    <div class="meta"><button type="button" class="stat ${t.status}" data-act="status" data-id="${id}"><small>Status</small><b>${statusLabel(t.status, t.medium)}</b></button><button type="button" class="stat" data-act="rate" data-id="${id}"><small>Rating</small><b>${has(t.rating) ? fmtNum(t.rating) + ' / 10' : 'Not rated'}</b></button>${titleParts.actions.map(f => f(t))}</div>
    ${titleParts.recap.map(f => f(t))}${titleParts.main.map(f => f(t))}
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
function openDrop(id) { const t = S.titles.get(id); sheet(`Drop ${t.title}`, html`<form data-form="drop" data-id="${id}"><p class="sub">Your progress and notes stay with it. You can bring it back whenever you like.</p><h3>What went wrong?</h3>${chips('reasons', DROP_REASONS.map(r => [r, r]), t.drop.reasons)}<label>Anything else worth remembering<textarea name="note" rows="3">${t.drop.note}</textarea></label><div class="end"><button class="btn pri">Drop it</button></div></form>`); }
FORM.drop = (f, d) => { closeSheet(); setStatus(f.dataset.id, 'dropped', t => { t.drop = { reasons: d.getAll('reasons'), note: d.get('note').trim(), at: today() }; }); };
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

/* ==== 63-settings.js ==== */
/* ---------- Settings, backup and import screens ---------- */
const settingsParts = [];
const isPortable = () => document.documentElement.dataset.build === 'portable';
const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
VIEWS.settings = {
  title: () => 'Settings',
  view() {
    const s = meta('settings'), b = meta('backup'), del = [...S.titles.values()].filter(t => t.deleted && !t.purged).sort((a, c) => c.deletedAt - a.deletedAt);
    const health = Store.mode !== 'ok' ? ['bad', 'Not saving', Store.reason] : Store.proven ? ['good', 'Saving works', 'Data written in an earlier session was found when AKASHA opened.'] : ['mid', 'Saving, not yet proven', 'This is the first session here. Close AKASHA fully and open it again. This line will confirm whether your data survived.'];
    return html`<header class="top"><h1>Settings</h1></header>
    <section class="panel"><h2 class="hd">Backup</h2><p>${b.at ? `Last backup ${ago(b.at)}, ${plural(b.changes, 'change')} since.` : 'You have not made a backup yet.'} Your library exists only on this device until you do.</p><div class="btns"><button type="button" class="btn pri" data-act="export">Export a backup</button><button type="button" class="btn" data-act="importPick">Import a backup</button></div><p class="sub">One file holds everything, artwork included. It is also how you move between devices, or between the installed app and the portable copy.</p>${Store.db ? html`<button type="button" class="lnk" data-act="undoImport">Go back to before the last import</button>` : ''}</section>
    <section><h2 class="hd">Storage</h2><p class="health ${health[0]}"><b>${health[1]}</b> ${health[2]}</p><p class="sub">${Store.persisted ? 'The browser has agreed not to clear this data on its own.' : Store.persisted === false ? 'The browser has not promised to keep this data if the device runs low on space. Installing the app and using it often helps.' : 'This browser does not say whether it protects saved data.'} ${Store.mode === 'ok' && !Store.persisted ? html`<button type="button" class="lnk" data-act="persist">Ask it to</button>` : ''}</p><p class="sub" data-hydrate="usage"></p>${isPortable() ? html`<p class="health mid"><b>Portable copy</b> This file keeps its own library, separate from the installed app, and phones may clear it. Use the installed app every day.</p>` : standalone() ? '' : html`<p class="sub">You are using AKASHA in a browser tab. Install it from the browser's share or menu button so it has its own icon.</p>`}</section>
    ${settingsParts.map(f => f(s))}
    <section><h2 class="hd">Starter library</h2><button type="button" class="btn" data-act="starter">Review the starter titles</button></section>
    ${meta('collections').length ? html`<section><h2 class="hd">Collections</h2><ul class="plain">${meta('collections').map(c => html`<li>${c.name}<span>${live().filter(t => t.collections.includes(c.id)).length}</span><button type="button" class="lnk" data-act="collName" data-v="${c.id}">Rename</button><button type="button" class="lnk" data-act="collDel" data-v="${c.id}">Remove</button></li>`)}</ul></section>` : ''}
    ${del.length ? html`<section><h2 class="hd">Recently deleted</h2><ul class="plain">${del.slice(0, 50).map(t => html`<li>${t.title}<span>${MEDIA[t.medium].label}</span><button type="button" class="lnk" data-act="restore" data-id="${t.id}">Restore</button></li>`)}</ul><button type="button" class="btn danger" data-act="purge">Erase these for good</button></section>` : ''}
    <section><h2 class="hd">About</h2><p class="sub">AKASHA ${APP_VERSION}. No account, no tracking, no network needed. Fonts: Marcellus and Albert Sans, used under the SIL Open Font License.</p></section>`;
  },
};
settingsParts.push(() => html`<section><h2 class="hd">Your name</h2><form data-form="name" class="inline"><input class="inp" name="name" value="${meta('profile').name}" maxlength="60" placeholder="Hunter name" aria-label="Hunter name"><button class="btn">Save name</button></form></section>`);
FORM.name = (f, d) => { commit([setMeta('profile', { ...meta('profile'), name: d.get('name').trim() })]); toast('Name saved'); };
settingsParts.push(s => html`<section><h2 class="hd">Motion</h2><div class="chips">${[['auto', 'Follow my device'], ['on', 'Full motion'], ['off', 'Reduced']].map(([k, l]) => html`<button type="button" class="chip b" data-act="motion" data-v="${k}" aria-pressed="${s.motion === k}">${l}</button>`)}</div></section>`);
ACT.motion = b => commit([setMeta('settings', { ...meta('settings'), motion: b.dataset.v })]);
HYDRATE.usage = async e => { try { const q = await navigator.storage.estimate(); if (q.usage) e.textContent = `Using about ${(q.usage / 1048576).toFixed(1)} MB on this device.`; } catch {} };
ACT.persist = async () => { await Store.askPersist(); toast(Store.persisted ? 'The browser agreed to keep your data.' : 'The browser did not agree. Keep regular backups.'); render(); };
ACT.collDel = b => { const c = meta('collections').find(x => x.id === b.dataset.v); ask(`Remove ${c.name}?`, 'The titles inside stay in your archive.', 'Remove', () => commit([setMeta('collections', meta('collections').filter(x => x !== c)), ...live().filter(t => t.collections.includes(c.id)).map(t => ({ s: 'titles', v: { ...clone(t), collections: t.collections.filter(x => x !== c.id), updatedAt: Date.now() } }))]), true); };
ACT.collName = b => { const c = meta('collections').find(x => x.id === b.dataset.v); sheet('Rename collection', html`<form data-form="collName" data-id="${c.id}"><label>Name<input class="inp" name="name" value="${c.name}" required></label><div class="end"><button class="btn pri">Save name</button></div></form>`, { cls: 'small' }); };
FORM.collName = (f, d) => { const n = d.get('name').trim(); if (!n) return; closeSheet(); commit([setMeta('collections', meta('collections').map(c => c.id === f.dataset.id ? { ...c, name: n } : c))]); };
ACT.purge = () => { const ids = [...S.titles.values()].filter(t => t.deleted && !t.purged).map(t => t.id); ask(`Erase ${plural(ids.length, 'title')} for good?`, 'Their notes and artwork go too. This cannot be undone.', 'Erase', () => { purgeTitles(ids); toast('Erased'); }, true); };
ACT.undoImport = () => ask('Go back to before the last import?', 'Your current library is kept as the new safety copy, so you can switch back.', 'Go back', undoImport);
ACT.export = () => { if (canShareFile()) { const d = sheet('Export a backup', html`<div class="opts"><button type="button" data-x="1"><b>Share or save</b><small>Opens your phone's share menu. Choose Save to Files, or send it to another device.</small></button><button type="button" data-x="0"><b>Download the file</b><small>Goes to your browser's downloads.</small></button></div>`); $$('[data-x]', d).forEach(b => b.onclick = () => { closeSheet(); exportBackup(b.dataset.x === '1').catch(fail); }); } else exportBackup(false).catch(fail); };
const fail = e => toast('The backup could not be made. ' + (e && e.message || ''));

/* ---- import ---- */
let imp = null;
ACT.importPick = () => { const i = $('#file'); i.value = ''; i.click(); };
CHANGE.importFile = async i => { const f = i.files[0]; if (!f) return; let text; try { text = await f.text(); } catch { return toast('That file could not be opened.'); } showImport(text, f.name); };
function showImport(text, name) {
  const r = parseBackup(text); if (r.error) return void sheet('This backup cannot be used', html`<p>${r.error}</p><p class="sub">Your library has not been touched.</p>`, { cls: 'small', foot: html`<button type="button" class="btn" data-act="close">Close</button>` });
  imp = { ...r, plan: planImport(r.data) }; const p = imp.plan, empty = !live().length;
  const side = t => html`${progressText(t.medium, t.progress)}, ${statusLabel(t.status, t.medium).toLowerCase()}, edited ${fmtDate(t.updatedAt)}`;
  const n = [...r.data.titles.values()].filter(t => !t.deleted).length;
  sheet('Import a backup', html`<form data-form="import"><p>${name ? html`<b>${name}</b>. ` : ''}${plural(n, 'title')}, ${plural([...r.data.notes.values()].filter(x => !x.deleted).length, 'note')} and ${plural(r.data.art.size, 'image')}${r.info.exportedAt ? ', exported ' + fmtDate(r.info.exportedAt) : ''}.</p>${r.warnings.map(w => html`<p class="health mid">${w}</p>`)}
    ${empty ? html`<p>Your archive here is empty, so everything will be restored.</p>` : html`<ul class="plain sum"><li>New titles<span>${p.fresh.length}</span></li><li>Already identical<span>${p.same.filter(x => !x.stub).length}</span></li><li>Different on each side<span>${p.conflict.length}</span></li><li>Possible duplicates<span>${p.dupe.length}</span></li><li>New notes<span>${p.notesNew}</span></li><li>New history entries<span>${p.eventsNew}</span></li></ul>
    ${p.conflict.length ? html`<h3>Different on each side</h3><p class="sub">The more recently edited version is preselected. Notes and history from both are kept either way.</p>${p.conflict.length > 3 ? html`<div class="btns"><button type="button" class="btn" data-act="impAll" data-v="mine">Keep all mine</button><button type="button" class="btn" data-act="impAll" data-v="theirs">Use all from backup</button></div>` : ''}${p.conflict.map((c, i) => html`<div class="opts tight"><h4>${c.b.title}</h4><label><input type="radio" name="c${i}" value="mine" ${c.pick === 'mine' ? raw('checked') : ''}><span><b>Keep mine</b><small>${side(c.mine)}</small></span></label><label><input type="radio" name="c${i}" value="theirs" ${c.pick === 'theirs' ? raw('checked') : ''}><span><b>Use the backup</b><small>${side(c.b)}</small></span></label></div>`)}` : ''}
    ${p.dupe.length ? html`<h3>Possible duplicates</h3><p class="sub">Same name and medium, added separately. Merging fills blanks, joins notes and history, and keeps the further progress. If both have a cover, yours stays.</p>${p.dupe.map((c, i) => html`<div class="opts tight"><h4>${c.b.title}</h4>${[['merge', 'Merge into mine', html`Mine: ${side(c.mine)}. Backup: ${side(c.b)}`], ['both', 'Keep both', ''], ['skip', 'Leave out the backup copy', '']].map(([v, l, h]) => html`<label><input type="radio" name="d${i}" value="${v}" ${v === 'merge' ? raw('checked') : ''}><span><b>${l}</b>${h ? html`<small>${h}</small>` : ''}</span></label>`)}</div>`)}` : ''}
    ${p.deletedHere.length ? html`<label class="chk"><input type="checkbox" name="revive"> Bring back ${plural(p.deletedHere.length, 'title')} I deleted here (${p.deletedHere.slice(0, 3).map(x => x.b.title).join(', ')}${p.deletedHere.length > 3 ? ' and more' : ''})</label>` : ''}`}
    <p class="sub">${Store.mode === 'ok' ? 'A safety copy of your current library is made first. You can go back to it from Settings.' : 'Saving is off, so this import lasts only until you close the page.'}</p>
    <div class="end">${empty ? '' : html`<button type="button" class="btn danger" data-act="impReplace">Replace everything</button>`}<button class="btn pri">${empty ? 'Restore library' : 'Merge into my library'}</button></div></form>`);
}
ACT.impAll = b => $$(`input[value="${b.dataset.v}"]`, b.closest('form')).forEach(i => { if (i.name[0] === 'c') i.checked = true; });
ACT.impReplace = () => ask('Replace everything here?', `Your ${plural(live().length, 'title')} will be swapped for the backup's. A safety copy is kept.`, 'Replace', () => { closeSheet(); doImport(replaceOps(imp.data)); }, true);
FORM.import = (f, d) => {
  const p = imp.plan; if (!live().length && !p.deletedHere.length) { closeSheet(); return doImport(live().length || S.titles.size ? importOps(imp.data, p, { revive: true }) : replaceOps(imp.data)); }
  if (!live().length) { closeSheet(); return doImport(importOps(imp.data, p, { revive: true })); }
  p.conflict.forEach((c, i) => { c.pick = d.get('c' + i); }); p.dupe.forEach((c, i) => { c.pick = d.get('d' + i); });
  closeSheet(); doImport(importOps(imp.data, p, { revive: !!d.get('revive') }));
};
async function doImport(ops) { const n = live().length, r = await runImport(ops); imp = null; if (r.error) return void sheet('Nothing was imported', html`<p>${r.error}</p>`, { cls: 'small' }); afterActivity(null); toast(`Import finished. You have ${plural(live().length, 'title')}${n ? `, and had ${n} before` : ''}.`, [Store.db && { label: 'Go back', run: undoImport }], 9000); }

/* ==== 70-fragments.js ==== */
/* ---------- Memory Fragments: notes pinned to where you were when you wrote them ---------- */
const boundaryTrack = t => has(t.progress[t.track]) ? t.track : MEDIA[t.medium].tracks.find(k => has(t.progress[k])) || null;
/* A fragment from further on than you are now (after a reread or a correction) stays veiled until you ask. */
const isAhead = (t, n) => { const k = boundaryTrack(t); return !!k && comparePos(t.medium, k, n.progress, t.progress) === 1; };
const revealed = new Set();
const fragItem = (t, n) => { const veil = isAhead(t, n) && !revealed.has(n.id); return html`<li class="frag ${n.type} ${veil ? 'veil' : ''}"><div class="fh"><b>${FRAG[n.type].label}</b><small>${progressText(t.medium, n.progress, 'No position')}, ${fmtDate(n.at)}</small></div>
  ${veil ? html`<button type="button" class="lnk" data-act="reveal" data-id="${n.id}">This was written further on than you are now. Show it</button>` : html`<p class="note">${n.body}</p><div class="fa">${['mystery', 'predict', 'ask', 'theory'].includes(n.type) ? html`<button type="button" class="lnk" data-act="resolve" data-id="${n.id}">${n.resolved ? 'Answered. Reopen' : 'Mark answered'}</button>` : ''}<button type="button" class="lnk" data-act="editFrag" data-id="${n.id}">Edit</button><button type="button" class="lnk" data-act="delFrag" data-id="${n.id}">Delete</button></div>`}</li>`; };
titleParts.main.push(t => { const l = notesOf(t.id); return html`<section><div class="hrow"><h2 class="hd">Memory Fragments</h2><button type="button" class="btn" data-act="addFrag" data-id="${t.id}">${icon('fragment')}Write one</button></div>${l.length ? html`<ul class="frags">${l.slice(0, 3).map(n => fragItem(t, n))}</ul>${l.length > 3 ? html`<a class="lnk" href="#/fragments/${t.id}">Open the notebook (${l.length})</a>` : l.length ? html`<a class="lnk" href="#/fragments/${t.id}">Open the notebook</a>` : ''}` : html`<p class="none">What happened last? Who was that? Leave yourself a line and it will be stamped with where you are now.</p>`}</section>`; });
ACT.reveal = b => { revealed.add(b.dataset.id); render(); };
const patchNote = (id, p) => commit([{ s: 'notes', v: { ...S.notes.get(id), ...p, updatedAt: Date.now() } }]);
ACT.resolve = b => patchNote(b.dataset.id, { resolved: !S.notes.get(b.dataset.id).resolved });
ACT.delFrag = b => { const id = b.dataset.id; patchNote(id, { deleted: true }); toast('Fragment deleted', [{ label: 'Undo', run: () => patchNote(id, { deleted: false }) }]); };
ACT.addFrag = b => fragSheet(S.titles.get(b.dataset.id), null);
ACT.editFrag = b => { const n = S.notes.get(b.dataset.id); fragSheet(S.titles.get(n.titleId), n); };
function fragSheet(t, n) {
  const d = sheet(n ? 'Edit fragment' : 'New fragment', html`<form data-form="frag" data-id="${t.id}" data-note="${n ? n.id : ''}">${chips('type', Object.entries(FRAG).map(([k, f]) => [k, f.label]), [n ? n.type : 'event'], 'radio')}<label>Your note<textarea name="body" rows="6" required maxlength="50000">${n ? n.body : ''}</textarea></label>
    <h3>Written at</h3><p class="sub">Spoiler Shield uses this to decide what is safe to share.</p><div class="pf one">${MEDIA[t.medium].fields.map(f => html`<fieldset><legend>${FIELDS[f].label}</legend>${numIn('p_' + f, (n || t).progress[f], f, FIELDS[f].label)}</fieldset>`)}</div><div class="end"><button class="btn pri">Save fragment</button></div></form>`);
  $('textarea', d).focus();
}
FORM.frag = (f, d) => {
  const t = S.titles.get(f.dataset.id), old = S.notes.get(f.dataset.note), r = readProg(t.medium, d); if (typeof r === 'string') return formErr(f, r); if (!d.get('body').trim()) return formErr(f, 'Write something first.');
  const now = Date.now(); closeSheet(); commit([{ s: 'notes', v: { id: uid(), titleId: t.id, at: now, run: t.run, resolved: false, ...old, type: d.get('type'), body: d.get('body').trim(), progress: r.p, updatedAt: now } }]); afterActivity(null); toast('Fragment saved');
};
const NF = { id: null, type: '', field: '', from: '', to: '', d1: '', d2: '' };
VIEWS.fragments = {
  title: id => 'Fragments of ' + ((S.titles.get(id) || {}).title || ''),
  view(id) {
    const t = S.titles.get(id); if (!t || t.deleted) return VIEWS.title.view(id);
    if (NF.id !== id) Object.assign(NF, { id, type: '', field: t.track, from: '', to: '', d1: '', d2: '' });
    const all = notesOf(id), kinds = Object.keys(FRAG).filter(k => all.some(n => n.type === k));
    return html`<header class="top"><button type="button" class="icb" data-act="back" aria-label="Back">${icon('back')}</button><h1>${t.title}</h1><button type="button" class="icb" data-act="addFrag" data-id="${id}" aria-label="Write a fragment">${icon('plus')}</button></header><p class="sub">You are at ${progressText(t.medium, t.progress, 'an unrecorded position').toLowerCase()}.</p>
    <div class="chips scroll">${kinds.map(k => html`<button type="button" class="chip b" data-act="nfType" data-v="${k}" aria-pressed="${NF.type === k}">${FRAG[k].short}</button>`)}</div>
    <form class="nf"><label>From<input class="inp" data-input="nf" name="from" inputmode="decimal" value="${NF.from}" placeholder="Any"></label><label>To<input class="inp" data-input="nf" name="to" inputmode="decimal" value="${NF.to}" placeholder="Any"></label><label>By<select data-change="nf" name="field">${MEDIA[t.medium].fields.map(f => opt(f, FIELDS[f].label, NF.field))}</select></label><label>Since<input class="inp" type="date" data-change="nf" name="d1" value="${NF.d1}"></label><label>Until<input class="inp" type="date" data-change="nf" name="d2" value="${NF.d2}"></label></form><div id="nfr"></div>`;
  },
  after(el, id) { drawFrags(id); },
};
function drawFrags(id) {
  const t = S.titles.get(id), num = v => NF.field === 'time' ? parseTime(v) : v === '' ? null : +String(v).replace(',', '.'), a = num(NF.from), b = num(NF.to), pos = has(a) && !isNaN(a) || has(b) && !isNaN(b);
  const l = notesOf(id).filter(n => (!NF.type || n.type === NF.type) && (!pos || (has(n.progress[NF.field]) && !(n.progress[NF.field] < a) && !(has(b) && n.progress[NF.field] > b))) && (!NF.d1 || dayOf(n.at) >= NF.d1) && (!NF.d2 || dayOf(n.at) <= NF.d2));
  $('#nfr').innerHTML = html`<p class="count" aria-live="polite">${plural(l.length, 'fragment')}</p><ul class="frags">${l.map(n => fragItem(t, n))}</ul>${l.length ? '' : html`<p class="none">No fragments here match.</p>`}`.s;
}
ACT.nfType = b => { NF.type = NF.type === b.dataset.v ? '' : b.dataset.v; render(); };
CHANGE.nf = i => { NF[i.name] = i.value; drawFrags(route.arg); };
FORM.nf = () => {};

/* ==== 71-shield.js ==== */
/* ---------- Spoiler Shield: a card that tells an AI exactly where to stop ---------- */
const SH = {};
titleParts.actions.push(t => html`<button type="button" class="stat" data-act="shield" data-id="${t.id}">${icon('shield')}<small>Talk about it safely</small><b>Spoiler Shield</b></button>`);
ACT.shield = b => openShield(b.dataset.id);
const cap = s => s[0].toUpperCase() + s.slice(1);
function posLine(medium, track, p) {
  const sf = scopeField(medium, track), pre = sf && has(p[sf]) ? `${FIELDS[sf].label} ${fmtNum(p[sf])}, ` : '';
  return pre + (track === 'time' ? `timestamp ${fmtTime(p.time)}` : track === 'percent' ? `${fmtNum(p.percent)}%` : `${FIELDS[track].label} ${fmtNum(p[track])}`);
}
/* What may be shared at a boundary: safe, beyond (locked out), or unsure (needs your eyes). */
function noteState(t, n, track, bound) {
  if (!track) return 'beyond';
  const c = comparePos(t.medium, track, n.progress, bound); if (c === 1) return 'beyond';
  return c === null || n.run < t.run ? 'unsure' : 'safe';
}
function shieldCard(t, { track, bound, strict, notes, question }) {
  const M = MEDIA[t.medium], known = !!track, L = ['AKASHA | DISCUSSION CONTEXT', `Title: ${t.title}`, `Medium: ${M.label}`];
  if (t.creator) L.push(`${M.creator}: ${t.creator}`);
  if (known) {
    const pos = cap(posLine(t.medium, track, bound));
    L.push(`${strict ? 'Treat my progress as' : 'Confirmed progress'}: ${pos}`, `Spoiler boundary: End of ${pos}`, '', 'Do not reveal, imply, hint at or foreshadow anything beyond this boundary.', 'Do not introduce future characters, abilities, relationships, deaths, transformations or plot developments.');
  } else L.push('Confirmed progress: Unknown', 'Spoiler boundary: Spoiler-free discussion only', '', 'I have not recorded how far I am. Treat every plot event as a spoiler.', 'Keep to premise, themes, tone and craft. Do not reveal, imply, hint at or foreshadow any plot event, character fate, ability or relationship.');
  L.push(`Use only the ${M.label.toLowerCase()} version. Do not use knowledge from another adaptation to reveal events I have not encountered.`, 'Do not guess my progress from how much has been published.', 'If you are not sure whether something falls past the boundary, say so and leave it out.');
  if (notes.length) L.push('', 'Personal context:', ...notes.map(n => `- [${progressText(t.medium, n.progress, 'position unknown')}] ${FRAG[n.type].label}: ${n.body.replace(/\s*\n\s*/g, ' ')}`));
  if (question) L.push('', 'Discussion request:', question);
  return L.join('\n');
}
function openShield(id) {
  const t = S.titles.get(id), track = boundaryTrack(t);
  Object.assign(SH, { id, track, strict: false, bound: clone(t.progress), picked: null, question: '', err: '' });
  const sf = track && scopeField(t.medium, track), prior = track && t.runs.map(r => r.progress).filter(p => comparePos(t.medium, track, p, t.progress) === 1).sort((a, b) => comparePos(t.medium, track, b, a))[0]; SH.prior = prior;
  sheet('Spoiler Shield', html`<form data-form="shield">${track ? html`<div class="opts tight"><label><input type="radio" name="b" value="now" data-change="shB" checked><span><b>${cap(posLine(t.medium, track, t.progress))}</b><small>Where you are now</small></span></label>${prior ? html`<label><input type="radio" name="b" value="prior" data-change="shB"><span><b>${cap(posLine(t.medium, track, prior))}</b><small>As far as you got the first time</small></span></label>` : ''}<label><input type="radio" name="b" value="strict" data-change="shB"><span><b>Stop earlier</b><small>For example, to talk about one arc</small></span></label></div>
    <div id="shs" class="pf one" hidden>${[sf, track].filter(Boolean).map(f => html`<fieldset><legend>${FIELDS[f].label}</legend><input class="inp" data-input="shS" name="p_${f}" aria-label="Boundary ${FIELDS[f].label}" value="${f === 'time' ? fmtTime(t.progress.time) : t.progress[f] ?? ''}" inputmode="${f === 'time' ? 'text' : 'decimal'}"></fieldset>`)}</div><p class="err" id="she" role="alert"></p>` : html`<p class="health mid"><b>Your progress is not recorded</b> The card asks for a spoiler-free discussion. <button type="button" class="lnk" data-act="shSet" data-id="${id}">Set progress</button></p>`}
    <div id="shn"></div><label>What do you want to talk about? (optional)<textarea name="q" rows="2" data-input="shQ"></textarea></label><h3>Card</h3><pre class="card" id="shp" tabindex="0"></pre></form>`, { cls: 'shieldsheet', foot: html`<button type="button" class="btn pri big" data-act="shCopy">${icon('copy')}Copy card</button>` });
  topSheet().dataset.sure = '1'; drawShield(true);
}
function drawShield(notesToo) {
  const t = S.titles.get(SH.id), all = notesOf(t.id).map(n => ({ n, st: noteState(t, n, SH.track, SH.bound) })).sort((a, b) => b.n.at - a.n.at);
  if (!SH.picked) SH.picked = new Set(all.filter(x => x.st === 'safe').slice(0, 3).map(x => x.n.id));
  for (const x of all) if (x.st === 'beyond') SH.picked.delete(x.n.id);
  if (notesToo) $('#shn').innerHTML = all.length ? html`<h3>Notes to include</h3><ul class="shnotes">${all.map(({ n, st }) => html`<li><label class="chk"><input type="checkbox" data-change="shN" value="${n.id}" ${SH.picked.has(n.id) ? raw('checked') : ''} ${st === 'beyond' ? raw('disabled') : ''}><span>${st === 'beyond' ? html`<i>Left out. ${SH.track ? 'Written past this boundary.' : 'Your progress is unknown.'}</i>` : n.body.length > 90 ? n.body.slice(0, 90) + '…' : n.body}<small>${progressText(t.medium, n.progress, 'No position')}${st === 'unsure' ? (n.run < t.run ? '. From an earlier run, so read it before sharing' : '. AKASHA cannot tell if this is past the boundary, so read it before sharing') : ''}</small></span></label></li>`)}</ul>`.s : '';
  const notes = all.filter(x => SH.picked.has(x.n.id) && x.st !== 'beyond').map(x => x.n).reverse();
  SH.text = shieldCard(t, { ...SH, notes }); $('#shp').textContent = SH.text; if ($('#she')) $('#she').textContent = SH.err; $('[data-act=shCopy]').disabled = !!SH.err;
}
CHANGE.shB = i => { const t = S.titles.get(SH.id); SH.strict = i.value === 'strict'; SH.err = ''; $('#shs').hidden = !SH.strict; SH.bound = clone(i.value === 'prior' ? SH.prior : t.progress); if (SH.strict) CHANGE.shS(); drawShield(true); };
CHANGE.shS = () => {
  const t = S.titles.get(SH.id), sf = scopeField(t.medium, SH.track), b = cleanProg({}); SH.err = '';
  for (const f of [sf, SH.track].filter(Boolean)) { const s = $(`#shs [name=p_${f}]`).value.trim().replace(',', '.'), v = !s ? null : f === 'time' ? parseTime(s) : +s; if (v !== null && (!isFinite(v) || v < 0)) SH.err = 'Use a number for the boundary.'; b[f] = v !== null && isFinite(v) ? v : null; }
  const c = comparePos(t.medium, SH.track, b, t.progress); if (!SH.err && c === null) SH.err = 'Fill in the boundary first.'; if (c === 1) SH.err = 'That is past where you are now. The boundary can only be earlier.';
  SH.bound = SH.err ? clone(t.progress) : b; drawShield(true);
};
CHANGE.shN = i => { i.checked ? SH.picked.add(i.value) : SH.picked.delete(i.value); drawShield(); };
CHANGE.shQ = i => { SH.question = i.value.trim(); drawShield(); };
ACT.shSet = b => { closeSheet(); openProgress(b.dataset.id); };
FORM.shield = () => {};
ACT.shCopy = async () => { let done = false; try { await navigator.clipboard.writeText(SH.text); done = true; } catch { const a = document.createElement('textarea'); a.value = SH.text; topSheet().append(a); a.select(); try { done = document.execCommand('copy'); } catch {} a.remove(); }
  if (done) toast('Card copied. Paste it at the start of your chat.'); else { const r = document.createRange(); r.selectNodeContents($('#shp')); const s = getSelection(); s.removeAllRanges(); s.addRange(r); toast('This browser blocked copying. The card is selected, so copy it by hand.'); } };

/* ==== 72-themes.js ==== */
/* ---------- Themes and atmosphere ---------- */
const THEMES = [['midnight', 'Midnight Ascension', '#05070f', '#4a82ff'], ['umbral', 'Umbral Sovereign', '#08050e', '#a06bff'], ['solaris', 'Solaris', '#100e0a', '#d9a441'], ['crimson', 'Crimson Abyss', '#0d0506', '#f0475a'], ['celestial', 'Celestial', '#eaf0f7', '#2a6fae'], ['jade', 'Jade Dynasty', '#040d0a', '#2fbf8a']];
settingsParts.unshift(s => html`<section><h2 class="hd">Theme</h2><div class="themes">${THEMES.map(([k, l, a, b]) => html`<button type="button" data-act="theme" data-v="${k}" aria-pressed="${s.theme === k}"><i style="--a:${a};--b:${b}"></i><span>${l}</span></button>`)}</div></section>`);
ACT.theme = b => commit([setMeta('settings', { ...meta('settings'), theme: b.dataset.v })]);
/* Motes: a few drifting points moved by the compositor only, so they cost almost nothing. */
(() => { const r = rng(7); $('#sky').innerHTML = html`${sigilSvg('Akashic Record', 12, 'far')}${Array.from({ length: 16 }, () => raw(`<i style="left:${(r() * 100).toFixed(1)}%;top:${(20 + r() * 80).toFixed(1)}%;--s:${(1 + r() * 2).toFixed(1)}px;--d:${(16 + r() * 20).toFixed(0)}s;--w:-${(r() * 30).toFixed(0)}s;--x:${(r() * 60 - 30).toFixed(0)}px"></i>`))}`.s; })();

/* ==== 99-main.js ==== */
/* ---------- Start ---------- */
const booted = (async () => {
  await Store.init();
  if (Store.mode === 'ok') { try { await loadAll(); } catch (e) { Store.mode = 'memory'; Store.reason = 'Your saved library could not be read. ' + e.message; Store.db = null; } }
  route = parseRoute(); addEventListener('hashchange', onRoute); render(); document.body.classList.add('ready');
  if (live().length) lsSet('akasha.count', String(live().length));
  afterActivity(null); setTimeout(() => { navBack = false; });
  addEventListener('beforeunload', e => { if ((Store.mode === 'memory' && live().length && Store.unsaved) || Store.pending.length) { e.preventDefault(); e.returnValue = ''; } });
  if (!isPortable() && 'serviceWorker' in navigator && location.protocol.startsWith('http')) {
    try {
      const reg = await navigator.serviceWorker.register('./sw.js'); let reloading = false;
      const offer = w => toast('A new version of AKASHA is ready.', [{ label: 'Reload', run: async () => { await Store.queue; reloading = true; w.postMessage('activate'); } }], 20000);
      if (reg.waiting && navigator.serviceWorker.controller) offer(reg.waiting);
      reg.addEventListener('updatefound', () => { const w = reg.installing; if (w) w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) offer(w); }); });
      navigator.serviceWorker.addEventListener('controllerchange', () => { if (reloading) location.reload(); });
    } catch {}
  }
})();

window.__t = { S, Store, live, eventsOf, notesOf, buildBackup, parseBackup, loadAll, commit, newTitle, changeTitle, makeEvent, MEDIA, meta, render, go, get route() { return route; }, booted, setMeta, ...(typeof TEST_EXPORTS === "undefined" ? {} : TEST_EXPORTS) };
})();
