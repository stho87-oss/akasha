/* ---------- The Oracle: plain scoring rules over your own library. No AI, no network. ---------- */
const WISHES = {
  world: { label: 'Disappear into another world', strong: ['Deep world'], weak: ['Isekai', 'Fantasy', 'Adventure', 'Sci-Fi'], why: 'a world to get lost in' },
  power: { label: 'An overpowered protagonist', strong: ['Overpowered lead'], weak: ['Progression', 'LitRPG'], why: 'an overpowered lead' },
  smart: { label: 'Something intelligent', strong: ['Clever'], weak: ['Mystery', 'Psychological', 'Thriller'], why: 'something that makes you think' },
  court: { label: 'Political intrigue', strong: ['Political intrigue'], weak: ['Historical', 'War'], why: 'political intrigue' },
  hurt:  { label: 'Emotional damage', strong: ['Heartbreaking'], weak: ['Tragedy', 'Drama'], why: 'something that hurts' },
  funny: { label: 'Something funny', strong: ['Funny'], weak: ['Comedy'], why: 'a laugh' },
  under: { label: 'An underdog', strong: ['Underdog'], weak: ['Progression', 'Martial Arts'], why: 'an underdog' },
};
const OR = { time: '', wish: new Set(), seen: new Set(), pick: null, why: [], msg: '' };
function oracleScore(t) {
  const why = [], mins = unitMins(t), left = t.totals[t.track] && has(t.progress[t.track]) ? t.totals[t.track] - t.progress[t.track] : null; let s = 1;
  if (OR.time) {
    const lim = +OR.time;
    if (t.track === 'time') { why.push(`You can stop an audiobook after ${lim === 15 ? '15 minutes' : 'an hour'}`); s += .3; }
    else if (t.track === 'percent' || t.track === 'book') { if (lim < 30) s *= .5; why.push('You can read a stretch and stop anywhere'); }
    else { if (mins > lim * 1.1) return null; const n = Math.max(1, Math.floor(lim / mins)), k = left > 0 ? Math.min(n, left) : n; why.push(`About ${plural(k, FIELDS[t.track].label.toLowerCase())} fit${k === 1 ? 's' : ''} in ${lim === 15 ? '15 minutes' : 'an hour'}`); s += .5; }
  }
  if (OR.wish.size) {
    let hit = 0; const tags = [...t.tags, ...t.genres].map(norm), fits = [];
    for (const w of OR.wish) { const W = WISHES[w], st = W.strong.some(x => tags.includes(norm(x))), wk = W.weak.filter(x => tags.includes(norm(x))); if (st) { hit += 3; fits.push(W.why); } else if (wk.length) { hit += 1 + .4 * (wk.length - 1); fits.push(`${wk[0]}, which leans towards ${W.why}`); } }
    if (!hit) return null; s += hit * 1.4; why.push('Tagged for ' + fits.join(' and '));
  }
  if (has(t.rating)) { s += (t.rating - 5) / 2.5; if (t.rating >= 8) why.push(`You rated it ${fmtNum(t.rating)}`); } if (t.fav) { s += 1; why.push('It is one of your favourites'); }
  const last = Math.max(t.lastAccessed, t.dateAdded), days = (Date.now() - last) / DAY; s += Math.min(days / 30, 3) * .5; if (days > 14) why.push(`${t.lastAccessed ? 'You last opened it' : 'You added it'} ${ago(last)}`);
  if (t.status === 'active' || t.status === 'reread') { s += .8; why.push('You are already in the middle of it'); } if (t.status === 'planned' && t.backlog.priority === 'high') { s += 1; why.push('It is high on your backlog'); } if (t.status === 'planned' && t.backlog.by) why.push(`${t.backlog.by} recommended it`);
  if (left > 0 && left <= 10 && !['time', 'percent'].includes(t.track)) why.push(`Only ${plural(left, FIELDS[t.track].label.toLowerCase())} left`);
  return { t, s: Math.max(.2, s), why };
}
const oraclePool = () => live().filter(t => ['active', 'planned', 'hold', 'reread'].includes(t.status)).map(oracleScore).filter(Boolean).sort((a, b) => b.s - a.s);
VIEWS.oracle = {
  title: () => 'The Oracle',
  view() {
    const n = live().filter(t => ['active', 'planned', 'hold', 'reread'].includes(t.status)).length, t = OR.pick && S.titles.get(OR.pick);
    return html`<header class="top"><h1>The Oracle</h1></header><p class="sub">Picks from your own archive using simple rules on this device. No AI is involved.</p>
    ${!n ? html`<section class="welcome"><p>The Oracle needs titles you are reading, watching or planning to start.</p><button type="button" class="btn pri" data-act="quickAdd">Add a title</button></section>` : html`<div id="reel" class="reel ${t ? 'has' : ''}" aria-live="polite">${t && !t.deleted ? pickView(t) : html`<div class="altar"><svg class="orb" viewBox="-50 -50 100 100" aria-hidden="true">${raw(sigil('The Oracle', 9))}</svg></div>`}</div>${OR.msg ? html`<p class="health mid">${OR.msg}</p>` : ''}
    <div class="ha">${t ? html`<button type="button" class="btn pri" data-act="follow" data-id="${t.id}">${t.status === 'planned' ? 'Begin' : 'Open'}</button><button type="button" class="btn" data-act="consult" data-v="again">${icon('dice')}Another</button>` : html`<button type="button" class="btn pri big" data-act="consult">Consult the Oracle</button>`}</div>
    <h2 class="hd oh">How long do you have?</h2><div class="chips">${[['15', '15 minutes'], ['60', 'An hour'], ['', 'As long as I like']].map(([v, l]) => html`<button type="button" class="chip b" data-act="oTime" data-v="${v}" aria-pressed="${OR.time === v}">${l}</button>`)}</div>
    <h2 class="hd oh">What do you want?</h2><div class="chips">${Object.entries(WISHES).map(([k, w]) => html`<button type="button" class="chip b" data-act="oWish" data-v="${k}" aria-pressed="${OR.wish.has(k)}">${w.label}</button>`)}<button type="button" class="chip b" data-act="oAny" data-v="any" aria-pressed="${!OR.wish.size}">Surprise me</button></div>`}`;
  },
};
const pickView = t => html`<div class="altar">${ring(t)}${cover(t, 'l')}</div><h2>${t.title}</h2><p>${MEDIA[t.medium].label}, ${progressText(t.medium, t.progress, t.status === 'planned' ? 'not started' : 'progress not recorded').toLowerCase()}</p><ul class="why">${OR.why.slice(0, 4).map(w => html`<li>${w}</li>`)}</ul>`;
const oReset = () => { OR.seen.clear(); OR.pick = null; OR.msg = ''; render(); };
ACT.oTime = b => { OR.time = b.dataset.v; oReset(); }; ACT.oAny = () => { OR.wish.clear(); oReset(); };
ACT.oWish = b => { const v = b.dataset.v; OR.wish.has(v) ? OR.wish.delete(v) : OR.wish.add(v); oReset(); };
ACT.consult = async b => {
  let pool = oraclePool(); OR.msg = '';
  if (!pool.length) { OR.pick = null; OR.msg = OR.wish.size ? 'Nothing in your archive is tagged for that yet. Open a title, choose Edit, and mark what it is like. Or pick Surprise me.' : 'Nothing you have fits in that time. Try a longer stretch.'; return render(); }
  let left = pool.filter(x => !OR.seen.has(x.t.id)); if (!left.length) { const last = OR.pick; OR.seen.clear(); left = pool.length > 1 ? pool.filter(x => x.t.id !== last) : pool; OR.msg = pool.length > 1 ? 'You have seen every match, so the Oracle is starting over.' : 'This is the only match.'; }
  const top = left.slice(0, 12), sum = top.reduce((a, x) => a + x.s * x.s, 0); let r = Math.random() * sum, hit = top[0]; for (const x of top) { r -= x.s * x.s; if (r <= 0) { hit = x; break; } }
  OR.seen.add(hit.t.id); OR.why = hit.why.length ? hit.why : ['Chance chose this one'];
  if (motionOn() && pool.length > 1 && $('#reel')) {
    const el = $('#reel'), names = [...pool].sort(() => Math.random() - .5).slice(0, 14); $$('.v-oracle .btn').forEach(x => { x.disabled = true; }); el.classList.add('spin'); el.setAttribute('aria-live', 'off');
    for (let i = 0; i < 13; i++) { const t = i === 12 ? hit.t : names[i % names.length].t; el.innerHTML = html`<div class="altar"><svg class="orb" viewBox="-50 -50 100 100">${raw(sigil('The Oracle', 9))}</svg>${cover(t, 'l')}</div>`.s; hydrate(el); await new Promise(r => setTimeout(r, 45 + i * i * 1.5)); if (!el.isConnected) break; }
  }
  OR.pick = hit.t.id; if (route.name === 'oracle') render();
};
ACT.follow = b => { const t = S.titles.get(b.dataset.id); bump('oracle'); OR.pick = null; OR.seen.clear(); go('title/' + t.id); if (t.status === 'planned') { setStatus(t.id, 'active'); if (!has(t.progress[t.track])) setTimeout(() => openProgress(t.id, true), 80); } };
