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
