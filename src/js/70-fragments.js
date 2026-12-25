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
