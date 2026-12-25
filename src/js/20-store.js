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
