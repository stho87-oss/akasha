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
  if (done) { toast('Card copied. Paste it at the start of your chat.'); bump('shield'); } else { const r = document.createRange(); r.selectNodeContents($('#shp')); const s = getSelection(); s.removeAllRanges(); s.addRange(r); toast('This browser blocked copying. The card is selected, so copy it by hand.'); } };
