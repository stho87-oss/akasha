/* Native iOS Tachimanga: only open the database, never preferences or extensions. */
async function tmbScript(name, file) {
  if (window[name]) return window[name];
  await new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = './vendor/' + file; script.onload = resolve; script.onerror = reject;
    document.head.append(script);
  });
  return window[name];
}
function tmbPart(zip, bytes, name) {
  let size;
  const part = zip.unzipSync(bytes, { filter(f) {
    if (f.name !== name) return false;
    if (size !== undefined || !(f.originalSize > 0 && f.originalSize <= 96 * 1024 * 1024)) throw Error('Size');
    size = f.originalSize;
    return true;
  } })[name];
  if (!part || part.length !== size) throw Error('Missing data');
  return part;
}
const tmbKey = s => hash(s).toString(36) + '-' + hash([...s].reverse().join('')).toString(36);
function tmbRows(db) {
  db.run('PRAGMA trusted_schema=OFF; PRAGMA query_only=ON;');
  const rows = sql => db.exec(sql)[0]?.values || [];
  if (rows("SELECT name FROM sqlite_master WHERE type='table' AND name IN ('Manga','Chapter')").length !== 2) throw Error('Schema');
  const titles = new Map(), collections = new Map(), events = new Map();
  for (const [id, name, author, genre, url, added, created, updated, source, path] of rows(
    'SELECT id,title,author,genre,real_url,in_library_at,create_at,update_at,CAST(source AS TEXT),url FROM Manga WHERE in_library=1 ORDER BY title COLLATE NOCASE LIMIT 10001')) {
    const genres = String(genre || '').split(',').map(x => x.trim()).filter(Boolean);
    const medium = genres.includes('Korean') ? 'manhwa' : genres.includes('Chinese') ? 'manhua' : 'manga';
    const t = cleanTitle({ id: 'tm-' + tmbKey(source + ':' + (path || url || id)), title: name, medium,
      creator: author, genres, link: url, platform: 'Tachimanga', dateAdded: (added || created) * 1000, updatedAt: updated * 1000 });
    if (!t || titles.size >= 10000) throw Error('Title');
    titles.set(id, t);
  }
  if (!titles.size || new Set([...titles.values()].map(t => t.id)).size !== titles.size) throw Error('Empty or ambiguous library');
  if (rows("SELECT name FROM sqlite_master WHERE type='table' AND name IN ('Category','CategoryManga')").length === 2) {
    for (const [id, name] of rows('SELECT cm.manga,c.name FROM CategoryManga cm JOIN Category c ON cm.category=c.id WHERE c.is_delete=0')) {
      if (!titles.has(id) || !name) continue;
      const key = 'tmc-' + tmbKey(name);
      collections.set(key, { id: key, name: str(name, 100) });
      titles.get(id).collections.push(key);
    }
  }
  let scanned = 0;
  for (const [id, number, read, seconds, chapter] of rows(
    'SELECT c.manga,c.chapter_number,c.read,c.last_read_at,c.id FROM Chapter c JOIN Manga m ON c.manga=m.id WHERE m.in_library=1 AND (c.read=1 OR c.last_read_at>0) LIMIT 50001')) {
    if (++scanned > 50000) throw Error('Chapter limit');
    const t = titles.get(id), at = seconds * 1000;
    if (at > 0 && at < MAX_TS) t.lastAccessed = Math.max(t.lastAccessed, at);
    if (!read || !Number.isFinite(number) || number < 0) continue;
    t.status = 'active';
    t.progress.chapter = Math.max(t.progress.chapter ?? 0, number);
    if (!(at > 0 && at < MAX_TS)) continue;
    const event = cleanEvent({ id: t.id + '-' + chapter, titleId: t.id, at, mode: 'record',
      medium: t.medium, track: 'chapter', after: { status: 'active', progress: { chapter: number } } });
    events.set(event.id, event);
  }
  return { titles: [...titles.values()], events, collections: [...collections.values()] };
}
function tmbPreview({ titles, events, collections }) {
  const counts = new Map(), key = t => t.title.trim().toLowerCase();
  for (const t of titles) counts.set(key(t), (counts.get(key(t)) || 0) + 1);
  const local = live();
  const choices = titles.map(t => {
    const linked = S.titles.get(t.id) || local.find(m => m.mergedIds.includes(t.id));
    const hits = local.filter(m => m.medium === t.medium && key(m) === key(t));
    const mine = linked || (hits.length === 1 && counts.get(key(t)) === 1 ? hits[0] : null);
    return { t, mine, linked, repeated: counts.get(key(t)) > 1 };
  });
  const done = titles.filter(t => has(t.progress.chapter)).length;
  const dialog = sheet('Review Tachimanga', html`
    <p>${titles.length} saved entries · ${counts.size} distinct names · ${done} with read chapters.</p>
    <p class="sub">Only saved series. Highest chapter marked read sets progress. Dated reads earn no XP. Formats use genre hints and default to manga. You can edit them later.</p>
    <p class="sub">Same name from multiple sources? Each stays separate unless you untick it. Merging keeps your details and the higher progress. No covers or account settings are downloaded.</p>
    <label class="chk"><input type="checkbox" data-all checked> Select all</label>
    <ul class="start">${choices.map(({ t, mine, linked, repeated }, i) => html`<li>
      <label class="chk"><input type="checkbox" data-entry="${i}" ${mine?.deleted ? '' : raw('checked')}><span>${t.title}
      <small>${MEDIA[t.medium].label} · ${t.link ? new URL(t.link).hostname : 'Tachimanga'} · ${has(t.progress.chapter) ? 'Ch. ' + t.progress.chapter : 'No read mark'}${repeated ? ' · repeated name' : ''}</small></span></label>
      ${mine && !linked ? html`<select aria-label="Match for ${t.title}" data-match="${i}"><option value="merge">Merge with ${mine.title}</option><option value="both">Keep separate</option></select>` : mine ? html`<small>${mine.deleted ? 'Deleted here. Restore it first to update.' : 'Already linked · update only'}</small>` : ''}
    </li>`)}</ul>`, { foot: html`<button class="btn pri" data-apply>Import selected</button>` });
  const checks = $$('[data-entry]', dialog), all = $('[data-all]', dialog), apply = $('[data-apply]', dialog);
  checks.forEach((el,i) => { el.disabled = !!choices[i].mine?.deleted; });
  const refresh = () => {
    const n = checks.filter(el => el.checked).length;
    apply.disabled = !n; apply.textContent = 'Import selected (' + n + ')';
    all.checked = n === checks.filter(el => !el.disabled).length; all.indeterminate = !!n && !all.checked;
  };
  all.onchange = () => { for (const el of checks) if (!el.disabled) el.checked = all.checked; refresh(); };
  dialog.onchange = refresh; refresh();
  apply.onclick = () => {
    const plan = { fresh: [], same: [], conflict: [], deletedHere: [], dupe: [] }, selected = new Set(), categories = new Set();
    checks.forEach((el,i) => {
      if (!el.checked || el.disabled) return;
      const { t, mine } = choices[i];
      selected.add(t.id); t.collections.forEach(id => categories.add(id));
      if (!mine || dialog.querySelector('[data-match="' + i + '"]')?.value === 'both') plan.fresh.push({ b: t });
      else plan.dupe.push({ mine, b: t, pick: 'merge' });
    });
    const data = { notes: new Map(), art: new Map(), events: new Map([...events].filter(([,e]) => selected.has(e.titleId))),
      meta: { collections: collections.filter(c => categories.has(c.id)), profile: {}, ach: {} } };
    const ops = importOps(data, plan);
    dialog.close(); doImport(ops);
  };
}
async function importTMB(file) {
  const wait = sheet('Reading Tachimanga', html`<p>Opening your library on this device…</p>`);
  try {
    if (file.size > 96 * 1024 * 1024) throw Error('Size');
    const [zip, init] = await Promise.all([tmbScript('fflate','fflate.js'), tmbScript('initSqlJs','sql-asm.js')]);
    const sql = await init();
    const bytes = tmbPart(zip, tmbPart(zip, new Uint8Array(await file.arrayBuffer()), 'contents.zip'), 'tachimanga.db');
    const db = new sql.Database(bytes);
    let result;
    try { result = tmbRows(db); } finally { db.close(); }
    if (!wait.open) return;
    tmbPreview(result); wait.close();
  } catch (e) {
    if (!wait.open) return;
    wait.close(); sheet('Cannot read Tachimanga backup', html`<p>Use a fresh, unmodified .tmb with saved titles. Empty, damaged, oversized or unsupported backups cannot be imported. Your library is unchanged.</p>`);
  }
}
