/* ---------- XP ledger ----------
   XP is never stored. It is recomputed from the event history, so nothing can drift or be farmed:
   - each title has a high-water mark per unit and scope; only progress beyond it earns XP;
   - undone events are void and count for nothing; imports merge by event id;
   - 'record' events (setup, corrections, bulk edits) raise the mark but earn nothing;
   - rereads count as activity and earn no XP; finishing pays once per title, and only if you logged part of it;
   - progress XP stops at DAILY_CAP a day, so there is no reason to binge for points. */
const DAILY_CAP = 400, FINISH_CAP = 150, GENRE_XP = 40;
const RANKS = [['E', 1], ['D', 5], ['C', 10], ['B', 16], ['A', 24], ['S', 34], ['SS', 46], ['SSS', 60], ['Mythic', 78], ['Transcendent', 100]];
const xpAt = l => 100 * (l - 1) + 6 * (l - 1) * (l - 2);   // total XP needed to reach level l
function levelOf(xp) { let l = 1; while (xpAt(l + 1) <= xp) l++; const a = xpAt(l), b = xpAt(l + 1), ri = RANKS.reduce((r, x, i) => l >= x[1] ? i : r, 0); return { level: l, into: xp - a, need: b - a, ri, rank: RANKS[ri][0], next: RANKS[ri + 1] }; }
const blankUnits = () => ({ chapter: 0, episode: 0, volume: 0, book: 0, time: 0, percent: 0 });
const ledger = () => derived('ledger', () => {
  const marks = new Map(), earned = new Map(), finished = new Set(), genres = new Set(), days = new Map();
  const L = { xp: 0, units: blankUnits(), before: blankUnits(), minutes: 0, live: 0, finishes: [], days, genreXp: 0, media: new Set(), genres, resurrections: 0, begun: 0, rereads: 0, returns: 0, lastLive: new Map() };
  const evs = [...S.events.values()].filter(e => !e.void).sort((a, b) => a.at - b.at || (a.id < b.id ? -1 : 1));
  for (const e of evs) {
    const t = S.titles.get(e.titleId), who = t ? t.xpKey : e.titleId, f = e.track, sf = scopeField(e.medium, f), sc = sf ? e.after.progress[sf] ?? 0 : 0, key = `${who}|${f}|${sc}`;
    const to = e.after.progress[f], b = e.before, sameScope = b && (!sf || (b.progress[sf] ?? 0) === sc), from = sameScope && has(b.progress[f]) ? b.progress[f] : 0, isLive = e.mode === 'live' && b;
    let gain = 0;
    if (has(to)) {
      if (e.after.run > 1) { if (isLive && b.run === e.after.run) gain = Math.max(0, to - from); }
      else { const m = marks.has(key) ? marks.get(key) : 0; gain = Math.max(0, to - Math.max(m, isLive ? from : 0)); marks.set(key, Math.max(m, to)); if (!isLive) { L.before[f] += gain; gain = 0; } }
    }
    if (!isLive) continue;
    /* Marking something Completed can jump to its last chapter. A big jump is history, not something read today. */
    if (gain && e.after.status === 'completed' && b.status !== 'completed' && gain * (FIELDS[f].mins) > 360) { L.before[f] += gain; gain = 0; }
    if (b.status === 'dropped' && e.after.status !== 'dropped') L.resurrections++;
    if (b.status === 'planned' && ['active', 'caughtup', 'completed'].includes(e.after.status)) L.begun++;
    if (e.after.run > b.run) L.rereads++;
    const prev = L.lastLive.get(e.titleId) || (t ? t.dateAdded : e.at); if (gain && e.at - prev > 60 * DAY) L.returns++;
    let d = days.get(e.day); if (!d) days.set(e.day, d = { xp: 0, prog: 0, units: blankUnits(), minutes: 0, titles: new Set(), done: [], events: 0 });
    d.events++; if (gain > 0) {
      L.live++; L.units[f] += gain; d.units[f] += gain; const mins = gain * (t && t.track === f && t.unitMinutes ? t.unitMinutes : f === 'chapter' && COMIC.includes(e.medium) ? 5 : FIELDS[f].mins); d.minutes += mins; L.minutes += mins; d.titles.add(e.titleId); L.lastLive.set(e.titleId, e.at); L.media.add(e.medium);
      if (e.after.run === 1) { const x = Math.min(gain * unitXp(e.medium, f), DAILY_CAP - d.prog); d.prog += x; d.xp += x; L.xp += x; earned.set(who, (earned.get(who) || 0) + x);
        if (t) for (const g of t.genres.filter(g => GENRES.includes(g)).slice(0, 5)) if (!genres.has(g)) { genres.add(g); L.xp += GENRE_XP; d.xp += GENRE_XP; L.genreXp += GENRE_XP; } }
    }
    if (e.after.status === 'completed' && b.status !== 'completed') { const key2 = who + (e.after.run > 1 ? '#' + e.after.run : ''); if (!finished.has(key2) && (e.after.run > 1 || earned.get(who))) { finished.add(key2); L.finishes.push({ id: e.titleId, day: e.day }); d.done.push(e.titleId); if (e.after.run === 1) { const x = Math.min(FINISH_CAP, earned.get(who) / 2); L.xp += x; d.xp += x; } } }
  }
  L.xp = Math.floor(L.xp + 1e-6); return L;
});
const rankNow = () => levelOf(ledger().xp);
const unitsText = u => [['chapter', 'chapter'], ['episode', 'episode'], ['volume', 'volume'], ['book', 'book']].filter(([k]) => u[k]).map(([k, w]) => plural(Math.round(u[k] * 10) / 10, w)).concat(u.time ? [sayTime(Math.round(u.time / 60) * 60) + ' listened'] : [], u.percent && !u.chapter ? [fmtNum(Math.round(u.percent)) + '% of books'] : []);
const crest = (ri, c = '') => raw(`<svg class="crest ${c}" viewBox="-50 -50 100 100" aria-hidden="true"><polygon points="${poly(6, 44)}"/>${ri > 1 ? `<polygon points="${poly(6, 44, Math.PI / 6)}" opacity=".5"/>` : ''}${ri > 3 ? `<polygon points="${poly(3, 40)}" opacity=".7"/>` : ''}${ri > 5 ? `<polygon points="${poly(3, 40, Math.PI)}" opacity=".7"/>` : ''}${ri > 7 ? `<polygon points="${poly(12, 47, 0, 5)}" opacity=".4"/>` : ''}<circle r="25"/><text y="${ri > 7 ? 4 : 8}" font-size="${ri > 7 ? 11 : ri > 5 ? 17 : 24}">${ri > 7 ? (ri === 8 ? 'Myth' : 'Trans') : RANKS[ri][0]}</text></svg>`);
const xpBar = r => html`<span class="xpb" role="img" aria-label="${fmtNum(r.into)} of ${fmtNum(r.need)} XP to the next level"><i style="width:${(r.into / r.need * 100).toFixed(1)}%"></i></span>`;
gateParts.badge = () => { const r = rankNow(); return html`<a class="rankline" href="#/hunter">${crest(r.ri)}<span><b>${r.rank} rank, level ${r.level}</b>${xpBar(r)}</span></a>`; };

/* ---------- Hunter Profile ---------- */
const HP = { mode: 'month', y: new Date().getFullYear(), m: new Date().getMonth() };
VIEWS.hunter = {
  title: () => 'Hunter Profile',
  view() {
    const L = ledger(), r = rankNow(), p = meta('profile'), all = live(), done = all.filter(t => t.status === 'completed').length, started = all.filter(t => t.status !== 'planned').length, ach = meta('ach'), got = ACHIEVEMENTS.filter(a => ach[a.id]), gs = new Map();
    for (const t of all) if (t.status !== 'planned') for (const g of t.genres) gs.set(g, (gs.get(g) || 0) + 1 + (t.fav ? 1 : 0) + ((t.rating || 0) >= 8 ? 1 : 0));
    const top = [...gs].sort((a, b) => b[1] - a[1]).slice(0, 6), hist = unitsText(L.before);
    return html`<header class="top"><span class="sp"></span><button type="button" class="icb" data-act="hunterEdit" aria-label="Edit your profile">${icon('edit')}</button><a class="icb" href="#/settings" aria-label="Settings">${icon('gear')}</a></header>
    <section class="idcard"><button type="button" class="avatar" data-act="hunterEdit" aria-label="Change your name or picture">${sigilSvg(p.name || 'Hunter', 6)}${p.avatar ? html`<img data-art="${p.avatar}" alt="">` : ''}</button><div><h1>${p.name || 'Unnamed hunter'}</h1><p>${r.rank} rank, level ${r.level}</p></div>${crest(r.ri, 'big')}</section>
    ${xpBar(r)}<p class="sub xpn">${fmtNum(r.into)} of ${fmtNum(r.need)} XP to level ${r.level + 1}${r.next ? html`. ${r.next[0]} rank begins at level ${r.next[1]}` : ''}. <button type="button" class="lnk" data-act="xpHow">How XP works</button></p>
    <ol class="ladder" aria-label="Ranks">${RANKS.map(([n], i) => html`<li class="${i < r.ri ? 'past' : i === r.ri ? 'now' : ''}" ${i === r.ri ? raw('aria-current="step"') : ''}>${n}</li>`)}</ol>
    ${chronicle(L)}
    <section><h2 class="hd">Since you awakened</h2><dl class="facts">${[['Logged', unitsText(L.units).join(', ') || 'Nothing yet'], ['Time, roughly', L.minutes ? sayTime(Math.round(L.minutes) * 60) : ''], ['Finished', L.finishes.length ? plural(new Set(L.finishes.map(f => f.id)).size, 'story', 'stories') : ''], ['Completion rate', started ? `${Math.round(done / started * 100)}%, ${done} of ${started} started titles` : ''], ['In your archive', plural(all.length, 'title')]].filter(x => x[1]).map(([k, v]) => html`<div><dt>${k}</dt><dd>${v}</dd></div>`)}${hist.length ? html`<div><dt>Before AKASHA</dt><dd>${hist.join(', ')}<small> Recorded as history. It earns no XP.</small></dd></div>` : ''}</dl></section>
    <section><h2 class="hd">Favourite genres</h2>${top.length ? html`<ul class="gbars">${top.map(([g, n]) => html`<li><span>${g}</span><i style="--w:${(n / top[0][1] * 100).toFixed(0)}%"></i></li>`)}</ul>` : html`<p class="none">Add genres to titles you have started and they will rank themselves here.</p>`}</section>
    <section><div class="hrow"><h2 class="hd">Achievements</h2><a class="lnk" href="#/honours">See all ${ACHIEVEMENTS.length}</a></div>${got.length ? html`<div class="medals">${got.sort((a, b) => ach[b.id] - ach[a.id]).slice(0, 6).map(a => medal(a, true))}</div>` : html`<p class="none">Your first one comes with your first chapter or episode.</p>`}</section>`;
  },
};
ACT.xpHow = () => sheet('How XP works', html`<p>You earn XP when you log something new.</p><dl class="facts"><div><dt>Comic chapter</dt><dd>3</dd></div><div><dt>Novel chapter</dt><dd>4</dd></div><div><dt>Episode</dt><dd>10</dd></div><div><dt>Volume</dt><dd>20</dd></div><div><dt>Hour of audio</dt><dd>18</dd></div><div><dt>Book, or 100%</dt><dd>100 to 120</dd></div><div><dt>First story in a genre</dt><dd>${GENRE_XP}</dd></div><div><dt>Finishing</dt><dd>Half of what that title earned you, up to ${FINISH_CAP}</dd></div></dl><p class="note">Progress XP stops at ${DAILY_CAP} a day, so there is never a reason to rush. Everything you log is still recorded. Taking time away costs nothing. Going over the same chapters again earns nothing extra, and neither does progress from before you installed AKASHA.</p>`);
/* Month or year at a glance, with a calendar of active days. */
function chronicle(L) {
  const now = new Date(), y = HP.y, m = HP.m, yr = HP.mode === 'year', pre = yr ? `${y}-` : `${y}-${p2(m + 1)}-`, ds = [...L.days].filter(([k]) => k.startsWith(pre)), sum = { units: blankUnits(), min: 0, titles: new Map(), done: new Set() };
  for (const [, d] of ds) { for (const k in sum.units) sum.units[k] += d.units[k]; sum.min += d.minutes; for (const t of d.titles) sum.titles.set(t, (sum.titles.get(t) || 0) + 1); d.done.forEach(x => sum.done.add(x)); }
  const top = [...sum.titles].sort((a, b) => b[1] - a[1]).map(([id]) => S.titles.get(id)).find(t => t && !t.deleted), done = [...sum.done].map(i => S.titles.get(i)).filter(t => t && !t.deleted), lv = d => !d || !d.minutes ? (d && d.events ? 1 : 0) : d.minutes < 30 ? 1 : d.minutes < 90 ? 2 : 3;
  const label = yr ? String(y) : new Date(y, m, 1).toLocaleDateString(undefined, { month: 'long', year: 'numeric' }), last = yr ? y >= now.getFullYear() : y > now.getFullYear() || (y === now.getFullYear() && m >= now.getMonth());
  const cell = (k, n) => { const d = L.days.get(k); return html`<button type="button" class="d l${lv(d)} ${k === today() ? 'td' : ''}" ${d ? html`data-act="day" data-v="${k}"` : raw('disabled')} aria-label="${fmtDate(k)}${d ? ', ' + (unitsText(d.units).join(', ') || 'active') : ', nothing logged'}">${n}</button>`; };
  return html`<section><div class="hrow"><h2 class="hd">Chronicle</h2><div class="seg">${[['month', 'Month'], ['year', 'Year']].map(([k, l]) => html`<button type="button" data-act="hpMode" data-v="${k}" aria-pressed="${HP.mode === k}">${l}</button>`)}</div></div>
    <div class="calh"><button type="button" class="icb" data-act="hpMove" data-v="-1" aria-label="Earlier">${icon('back')}</button><b aria-live="polite">${label}</b><button type="button" class="icb" data-act="hpMove" data-v="1" aria-label="Later" ${last ? raw('disabled') : ''}>${icon('next')}</button></div>
    ${yr ? html`<div class="yr">${Array.from({ length: 12 }, (_, i) => { const n = [...L.days].filter(([k, d]) => k.startsWith(`${y}-${p2(i + 1)}-`) && d.titles.size).length; return html`<button type="button" data-act="hpMonth" data-v="${i}" aria-label="${new Date(y, i, 1).toLocaleDateString(undefined, { month: 'long' })}, ${plural(n, 'active day')}"><i style="height:${Math.max(2, n / 31 * 64).toFixed(0)}px"></i>${new Date(y, i, 1).toLocaleDateString(undefined, { month: 'narrow' })}</button>`; })}</div>` : html`<div class="cal">${Array.from({ length: 7 }, (_, i) => html`<small>${new Date(2024, 0, 7 + i).toLocaleDateString(undefined, { weekday: 'narrow' })}</small>`)}${Array.from({ length: new Date(y, m, 1).getDay() }, () => raw('<span></span>'))}${Array.from({ length: new Date(y, m + 1, 0).getDate() }, (_, i) => cell(`${y}-${p2(m + 1)}-${p2(i + 1)}`, i + 1))}</div>`}
    <p class="chsum">${sum.titles.size ? html`<b>${unitsText(sum.units).join(', ')}</b> across ${plural(sum.titles.size, 'title')}, roughly ${sayTime(Math.round(sum.min) * 60)}.${done.length ? ` You finished ${done.slice(0, 4).map(t => t.title).join(', ')}${done.length > 4 ? ` and ${done.length - 4} more` : ''}.` : ''}${top ? html` You came back most to <a class="lnk" href="#/title/${top.id}">${top.title}</a>.` : ''}` : `Nothing logged in ${label}.`}</p></section>`;
}
ACT.hpMode = b => { HP.mode = b.dataset.v; render(); };
ACT.hpMonth = b => { HP.mode = 'month'; HP.m = +b.dataset.v; render(); };
ACT.hpMove = b => { const v = +b.dataset.v; if (HP.mode === 'year') HP.y += v; else { const d = new Date(HP.y, HP.m + v, 1); HP.y = d.getFullYear(); HP.m = d.getMonth(); } render(); };
ACT.day = b => { const k = b.dataset.v, l = [...S.events.values()].filter(e => !e.void && e.day === k && e.mode === 'live').sort((a, c) => a.at - c.at); sheet(fmtDate(k), html`<ol class="hist">${l.map(e => html`<li><b>${(S.titles.get(e.titleId) || { title: 'Deleted title' }).title}</b><small>${progressText(e.medium, e.after.progress)}${e.before.status !== e.after.status ? ', ' + statusLabel(e.after.status, e.medium).toLowerCase() : ''}</small></li>`)}</ol>`); };
ACT.hunterEdit = () => { const p = meta('profile'); pendingArt = null; sheet('Your profile', html`<form data-form="hunter"><div class="covedit"><span class="avatar cover">${sigilSvg(p.name || 'Hunter', 6)}${p.avatar ? html`<img data-art="${p.avatar}" alt="">` : ''}</span><div><label class="btn">${icon('image')}Choose picture<input type="file" accept="image/*" data-change="coverPick" hidden></label><button type="button" class="lnk" data-act="coverClear">Use my sigil instead</button><input type="hidden" name="art" value="${p.avatar || ''}"></div></div><label>Hunter name<input class="inp" name="name" maxlength="60" value="${p.name}"></label><div class="end"><button class="btn pri">Save profile</button></div></form>`); };
FORM.hunter = (f, d) => { const p = meta('profile'), art = d.get('art') || null, ops = []; if (art !== p.avatar) { if (p.avatar) ops.push({ s: 'art', del: p.avatar }); if (art && pendingArt && pendingArt.id === art) ops.push({ s: 'art', v: pendingArt }); } pendingArt = null; closeSheet(); commit([...ops, setMeta('profile', { name: d.get('name').trim(), avatar: art })]); toast('Profile saved'); };
