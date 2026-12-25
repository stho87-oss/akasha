/* ---------- Achievements ----------
   [id, name, description, target, value(ctx)]. All are lifetime counts. None ask for streaks, late nights or speed. */
const achCtx = () => derived('achCtx', () => { const all = live(), notes = [...S.notes.values()].filter(n => !n.deleted), L = ledger(), seen = meta('seen'); return { L, all, notes, seen, chapters: L.units.chapter, eps: L.units.episode, hours: L.units.time / 3600, vols: L.units.volume + L.units.book, fin: new Set(L.finishes.map(f => f.id)).size, days: [...L.days.values()].filter(d => d.titles.size).length, kind: k => notes.filter(n => n.type === k).length }; });
const ACHIEVEMENTS = [
  ['first-awakening', 'First Awakening', 'Log your first chapter, episode or minute.', 1, c => c.L.live],
  ['beyond-gate', 'Beyond the Gate', 'Bring your first title into the archive.', 1, c => c.all.length],
  ['one-more', 'One More Chapter', 'Log 10 chapters.', 10, c => c.chapters],
  ['hundred-doors', 'Hundred Doors', 'Log 100 chapters.', 100, c => c.chapters],
  ['thousand-chapters', 'Thousand Chapters', 'Log 1,000 chapters.', 1000, c => c.chapters],
  ['ink-without-shore', 'Ink Without Shore', 'Log 5,000 chapters, however long it takes.', 5000, c => c.chapters],
  ['opening-credits', 'Opening Credits', 'Log 12 episodes.', 12, c => c.eps],
  ['season-of-stars', 'Season of Stars', 'Log 100 episodes.', 100, c => c.eps],
  ['voices-in-the-dark', 'Voices in the Dark', 'Log 10 hours of audiobooks.', 10, c => c.hours],
  ['the-long-listen', 'The Long Listen', 'Log 100 hours of audiobooks.', 100, c => c.hours],
  ['weight-of-paper', 'Weight of Paper', 'Log 25 volumes or books.', 25, c => c.vols],
  ['last-page', 'The Last Page', 'Finish a story you were logging.', 1, c => c.fin],
  ['completionist', 'The Completionist', 'Finish 10 stories.', 10, c => c.fin],
  ['fifty-endings', 'Fifty Endings', 'Finish 50 stories.', 50, c => c.fin],
  ['archive-keeper', 'Archive Keeper', 'Hold 25 titles in your archive.', 25, c => c.all.length],
  ['endless-library', 'The Endless Library', 'Hold 100 titles in your archive.', 100, c => c.all.length],
  ['world-walker', 'World Walker', 'Log progress in 5 genres.', 5, c => c.L.genres.size],
  ['atlas-of-everything', 'Atlas of Everything', 'Log progress in 12 genres.', 12, c => c.L.genres.size],
  ['shapeshifter', 'Shapeshifter', 'Log progress in 4 different media.', 4, c => c.L.media.size],
  ['dimensional-traveller', 'Dimensional Traveller', 'Have progress in two linked adaptations of one story.', 1, c => c.all.filter(t => has(t.progress[t.track]) && t.related.some(r => { const x = S.titles.get(r); return x && !x.deleted && has(x.progress[x.track]); })).length],
  ['resurrection', 'Resurrection', 'Bring a story back from the Graveyard.', 1, c => c.L.resurrections],
  ['laid-to-rest', 'Laid to Rest', 'Drop a story and write down why.', 1, c => c.all.filter(t => t.status === 'dropped' && t.drop.reasons.length).length],
  ['forgotten-worlds', 'Keeper of Forgotten Worlds', 'Continue a story after 60 days away.', 1, c => c.L.returns],
  ['second-journey', 'Second Journey', 'Start a story over from the beginning.', 1, c => c.L.rereads],
  ['fragment-bearer', 'Fragment Bearer', 'Write your first Memory Fragment.', 1, c => c.notes.length],
  ['memory-palace', 'Memory Palace', 'Write 50 Memory Fragments.', 50, c => c.notes.length],
  ['threadreader', 'Threadreader', 'Write 5 predictions or theories.', 5, c => c.kind('predict') + c.kind('theory')],
  ['riddle-unbound', 'Riddle Unbound', 'Mark a mystery, question or theory as answered.', 1, c => c.notes.filter(n => n.resolved).length],
  ['portrait-hall', 'Portrait Hall', 'Give 10 titles their own cover.', 10, c => c.all.filter(t => t.artId).length],
  ['measured-judgement', 'Measured Judgement', 'Rate 20 titles.', 20, c => c.all.filter(t => has(t.rating)).length],
  ['five-treasures', 'Five Treasures', 'Mark 5 favourites.', 5, c => c.all.filter(t => t.fav).length],
  ['patient-eye', 'Patient Eye', 'Be caught up on 5 ongoing series.', 5, c => c.all.filter(t => t.status === 'caughtup').length],
  ['promise-kept', 'A Promise Kept', 'Begin 10 titles from your Backlog.', 10, c => c.L.begun],
  ['word-of-mouth', 'Word of Mouth', 'Begin a title someone recommended to you.', 1, c => c.all.filter(t => t.backlog.by && t.status !== 'planned').length],
  ['trust-the-oracle', 'Trust the Oracle', 'Follow one of the Oracle’s picks.', 1, c => c.seen.oracle || 0],
  ['safe-passage', 'Safe Passage', 'Copy a Spoiler Shield card.', 1, c => c.seen.shield || 0],
  ['twice-sealed', 'Twice Sealed', 'Export a backup of your archive.', 1, () => meta('backup').at ? 1 : 0],
  ['thirty-lanterns', 'Thirty Lanterns', 'Log something on 30 different days. They need not be in a row.', 30, c => c.days],
  ['s-class', 'S-Class Awakening', 'Reach S rank.', 34, c => levelOf(c.L.xp).level],
  ['transcendent-reader', 'Transcendent Reader', 'Reach Transcendent rank.', 100, c => levelOf(c.L.xp).level],
].map(([id, name, desc, need, val]) => ({ id, name, desc, need, val }));
const medal = (a, on) => html`<div class="medal ${on ? 'on' : ''}">${raw(`<svg viewBox="-50 -50 100 100" aria-hidden="true"><polygon class="pl" points="${poly(8, 48, Math.PI / 8)}"/><g transform="scale(.8)">${sigil('badge ' + a.id, 3 + hash(a.id) % 7)}</g></svg>`)}<b>${a.name}</b></div>`;
VIEWS.honours = {
  title: () => 'Achievements',
  view() {
    const c = achCtx(), got = meta('ach'), l = [...ACHIEVEMENTS].sort((a, b) => !!got[b.id] - !!got[a.id]);
    return html`<header class="top"><button type="button" class="icb" data-act="back" aria-label="Back">${icon('back')}</button><h1>Achievements</h1></header><p class="sub">${Object.keys(got).filter(k => l.some(a => a.id === k)).length} of ${l.length} earned.</p><ul class="honours">${l.map(a => { const v = Math.min(a.need, a.val(c)), on = !!got[a.id]; return html`<li class="${on ? 'on' : ''}">${medal(a, on)}<div><b>${a.name}</b><p>${a.desc}</p><small>${on ? 'Earned ' + fmtDate(got[a.id]) : a.need > 1 ? `${fmtNum(Math.floor(v * 10) / 10)} of ${fmtNum(a.need)}` : 'Not yet'}</small></div></li>`; })}</ul>`;
  },
};
/* Runs after every change. An undo takes back only what the undone step had unlocked. */
let unlocking = Promise.resolve();
activityHooks.push((ev, undone) => {
  const got = { ...meta('ach') }, c = achCtx(), fresh = []; let changed = false;
  for (const a of ACHIEVEMENTS) { const met = a.val(c) >= a.need; if (met && !got[a.id]) { got[a.id] = Date.now(); fresh.push(a); changed = true; } else if (undone && !met && got[a.id] >= ev.at) { delete got[a.id]; changed = true; } }
  if (!changed) return;
  commit([setMeta('ach', got)], { quiet: true }); if (route.name === 'hunter' || route.name === 'honours') render();
  if (fresh.length > 3) unlocking = unlocking.then(() => showUnlock(fresh[0], `${fresh.length} achievements unlocked`)); else fresh.forEach(a => { unlocking = unlocking.then(() => showUnlock(a)); });
});
function showUnlock(a, title) {
  return new Promise(done => { const el = $('#unlock'); el.innerHTML = html`${medal(a, true)}<div><small>${title ? 'Your archive has a history' : 'Achievement unlocked'}</small><b>${title || a.name}</b><p>${title ? 'See them in your Hunter Profile.' : a.desc}</p></div>`.s;
    try { if (el.hidePopover) { try { el.hidePopover(); } catch {} el.showPopover(); } } catch {} el.classList.add('on'); const end = () => { clearTimeout(t); el.classList.remove('on'); try { el.hidePopover && el.hidePopover(); } catch {} setTimeout(done, 150); }, t = setTimeout(end, 2800); });
}
const bump = k => { const s = meta('seen'); commit([setMeta('seen', { ...s, [k]: (s[k] || 0) + 1 })], { quiet: true }); afterActivity(null); };
