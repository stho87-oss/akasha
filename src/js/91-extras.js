/* ---------- Extra 1: Where you left off ----------
   After two weeks away, a title opens with your own notes about it. Nothing is generated and nothing past your position is shown. */
const AWAY_DAYS = 14;
titleParts.recap.push(t => {
  if (!['active', 'hold', 'caughtup', 'reread'].includes(t.status) || !boundaryTrack(t)) return '';
  const last = eventsOf(t.id).slice(-1)[0]; if (!last || Date.now() - last.at < AWAY_DAYS * DAY) return '';
  const notes = notesOf(t.id).filter(n => noteState(t, n, boundaryTrack(t), t.progress) === 'safe'), pick = (k, n) => notes.filter(x => k.includes(x.type) && !x.resolved).slice(0, n), ev = pick(['event'], 1)[0], cast = pick(['cast', 'power'], 3), open = pick(['mystery', 'ask', 'predict'], 3);
  return html`<section class="back"><h2 class="hd">Where you left off</h2><p>You stopped at ${progressText(t.medium, t.progress).toLowerCase()}, ${ago(last.at)}.</p>${ev ? html`<blockquote>${ev.body}</blockquote>` : ''}${cast.length ? html`<h3>Worth remembering</h3><ul>${cast.map(n => html`<li>${n.body}</li>`)}</ul>` : ''}${open.length ? html`<h3>Still open</h3><ul>${open.map(n => html`<li>${n.body}</li>`)}</ul>` : ''}${notes.length ? '' : html`<p class="sub">You left no fragments for this one. A line about what happened last would help next time.</p>`}</section>`;
});

/* ---------- Extra 2: Rank ascension ----------
   Plays once when live progress carries you into a new rank. Imports, edits and undo never trigger it. */
activityHooks.push((ev, undone) => {
  const r = rankNow(), seen = meta('seen'), was = Math.max(0, RANKS.findIndex(x => x[0] === seen.rank)); if (r.ri === was) return;
  commit([setMeta('seen', { ...seen, rank: r.rank })], { quiet: true }); if (r.ri > was && ev && !undone && ev.mode === 'live') ascend(was, r);
});
function ascend(was, r) {
  const d = document.createElement('dialog'); d.className = 'ascend'; d.setAttribute('aria-label', `You have reached ${r.rank} rank`);
  d.innerHTML = html`<div class="asc">${raw(`<svg class="rays" viewBox="-100 -100 200 200" aria-hidden="true">${Array.from({ length: 5 }, (_, i) => `<polygon points="${poly(3 + i, 58 + i * 8, i * .3)}" style="--i:${i}"/>`).join('')}</svg>`)}${crest(was, 'old')}${crest(r.ri, 'new')}<h2>${r.rank} rank</h2><p>Level ${r.level}. ${r.next ? `The next gate opens at level ${r.next[1]}.` : 'There is no gate beyond this one.'}</p><button type="button" class="btn pri big" autofocus>Continue</button></div>`.s;
  document.body.append(d); d.addEventListener('close', () => d.remove()); $('button', d).onclick = () => d.close(); setTimeout(() => { if (!topSheet()) d.showModal(); else d.remove(); }, 350);
}
