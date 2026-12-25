/* ---------- The Backlog ---------- */
const PRI = [['high', 'High'], ['normal', 'Normal'], ['low', 'Low']];
const planned = p => live().filter(t => t.status === 'planned' && t.backlog.priority === p).sort((a, b) => a.backlog.order - b.backlog.order || a.dateAdded - b.dateAdded);
VIEWS.backlog = {
  title: () => 'The Backlog',
  view() {
    const any = live().some(t => t.status === 'planned');
    return html`<header class="top"><h1>The Backlog</h1></header>${hallTabs()}${any ? html`<p class="sub">Drag the handle, or use the arrows, to put things in the order you want them.</p>${PRI.map(([k, l]) => { const ts = planned(k); return html`<section class="pri"><h2 class="hd">${l} priority</h2><ul class="blist" data-p="${k}" data-hydrate="drag">${ts.map((t, i) => html`<li class="bk" data-id="${t.id}"><span class="grip" title="Drag to reorder">${icon('drag')}</span><a href="#/title/${t.id}">${cover(t, 's')}<span class="rt"><b>${t.title}</b><small>${MEDIA[t.medium].label}${t.backlog.commitment ? ', ' + t.backlog.commitment : ''}</small>${t.backlog.reason ? html`<span class="bwhy">${t.backlog.reason}</span>` : ''}${t.backlog.by ? html`<small>From ${t.backlog.by}</small>` : ''}</span></a><div class="bb"><button type="button" class="btn" data-act="begin" data-id="${t.id}" aria-label="Begin ${t.title}">Begin</button><span><button type="button" class="icb" data-act="move" data-id="${t.id}" data-v="-1" aria-label="Move ${t.title} up" ${k === 'high' && !i ? raw('disabled') : ''}>${icon('up')}</button><button type="button" class="icb" data-act="move" data-id="${t.id}" data-v="1" aria-label="Move ${t.title} down" ${k === 'low' && i === ts.length - 1 ? raw('disabled') : ''}>${icon('down')}</button><button type="button" class="icb" data-act="blEdit" data-id="${t.id}" aria-label="Backlog details for ${t.title}">${icon('edit')}</button></span></div></li>`)}<li class="none empty">Nothing here. Drag a title in.</li></ul></section>`; })}` : html`<section class="welcome"><p>Nothing is waiting. Add a title with the status Plan to Start and it appears here.</p><button type="button" class="btn pri" data-act="planAdd">Add something for later</button></section>`}`;
  },
};
ACT.planAdd = () => { ACT.quickAdd(); topSheet().querySelector('[name=status]').value = 'planned'; };
const saveOrder = groups => { const ops = []; for (const [p, ids] of groups) ids.forEach((id, i) => { const t = S.titles.get(id); if (t && (t.backlog.priority !== p || t.backlog.order !== i)) ops.push({ s: 'titles', v: { ...clone(t), backlog: { ...t.backlog, priority: p, order: i }, updatedAt: Date.now() } }); }); if (ops.length) commit(ops); else render(); };
ACT.move = b => { const g = PRI.map(([k]) => [k, planned(k).map(t => t.id)]), gi = g.findIndex(x => x[1].includes(b.dataset.id)), l = g[gi][1], i = l.indexOf(b.dataset.id), v = +b.dataset.v, j = i + v; l.splice(i, 1); if (j < 0) g[gi - 1][1].push(b.dataset.id); else if (j > l.length) g[gi + 1][1].unshift(b.dataset.id); else l.splice(j, 0, b.dataset.id); saveOrder(g); };
/* The dragged row stays in the document and only slides visually, because moving it would end the touch.
   A marker shows where it will land; the order is read from the marker on release. */
HYDRATE.drag = ul => ul.addEventListener('pointerdown', e => {
  const g = e.target.closest('.grip'); if (!g || e.button > 0) return; e.preventDefault();
  const li = g.closest('li'), root = ul.closest('#view'), mark = document.createElement('li'), y0 = e.clientY + scrollY; mark.className = 'drop'; li.classList.add('dragging'); try { g.setPointerCapture(e.pointerId); } catch {}
  const mv = ev => {
    const y = ev.clientY; if (y < 90) scrollBy(0, -10); else if (y > innerHeight - 130) scrollBy(0, 10); li.style.transform = `translateY(${y + scrollY - y0}px)`;
    const lists = $$('.blist', root), into = lists.find(l => y <= l.closest('.pri').getBoundingClientRect().bottom + 15) || lists[lists.length - 1];
    into.insertBefore(mark, $$('li.bk:not(.dragging)', into).find(x => { const r = x.getBoundingClientRect(); return y < r.top + r.height / 2; }) || $('.empty', into));
  };
  const up = ev => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); if (ev.type !== 'pointerup' || !mark.parentElement) return render(); saveOrder($$('.blist', root).map(l => [l.dataset.p, $$('li.bk:not(.dragging),li.drop', l).map(x => x === mark ? li.dataset.id : x.dataset.id)])); };
  addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up);
});
ACT.blEdit = b => { const t = S.titles.get(b.dataset.id), k = t.backlog; sheet(t.title, html`<form data-form="bl" data-id="${t.id}"><h3>Priority</h3>${chips('priority', PRI, [k.priority], 'radio')}<label>Why did you add it?<textarea name="reason" rows="2">${k.reason}</textarea></label><label>Who recommended it?<input class="inp" name="by" value="${k.by}"></label><label>Estimated commitment<input class="inp" name="commitment" value="${k.commitment}" placeholder="For example, a weekend"></label><div class="end"><button class="btn pri">Save details</button></div></form>`); };
FORM.bl = (f, d) => { const t = S.titles.get(f.dataset.id); closeSheet(); const p = d.get('priority'); patchTitle(t.id, { backlog: { priority: p, order: p === t.backlog.priority ? t.backlog.order : planned(p).length, reason: d.get('reason').trim(), by: d.get('by').trim(), commitment: d.get('commitment').trim() } }); };
titleParts.recap.push(t => t.status !== 'planned' ? '' : html`<section><div class="hrow"><h2 class="hd">Why it is waiting</h2><button type="button" class="btn" data-act="blEdit" data-id="${t.id}">Edit</button></div>${t.backlog.reason ? html`<p class="note">${t.backlog.reason}</p>` : ''}<p class="sub">${[PRI.find(p => p[0] === t.backlog.priority)[1] + ' priority', t.backlog.by && 'recommended by ' + t.backlog.by, t.backlog.commitment].filter(Boolean).join(', ')}</p></section>`);

/* ---------- The Graveyard ---------- */
VIEWS.graveyard = {
  title: () => 'The Graveyard',
  view() {
    const l = live().filter(t => t.status === 'dropped').sort((a, b) => (b.drop.at || '').localeCompare(a.drop.at || '')), c = new Map(); for (const t of l) for (const r of t.drop.reasons) c.set(r, (c.get(r) || 0) + 1); const top = [...c].sort((a, b) => b[1] - a[1])[0];
    return html`<header class="top"><h1>The Graveyard</h1></header>${hallTabs()}${l.length ? html`<p class="sub">${plural(l.length, 'story', 'stories')} at rest.${top && top[1] > 1 ? ` What sends you away most often: ${top[0].toLowerCase()}.` : ''}</p><ul class="graves">${l.map(t => html`<li><a tabindex="-1" aria-hidden="true" href="#/title/${t.id}">${cover(t, "m")}</a><div><h2><a href="#/title/${t.id}">${t.title}</a></h2><small>${t.drop.at ? 'Dropped ' + fmtDate(t.drop.at) + (has(t.progress[t.track]) ? ' at ' : '') : has(t.progress[t.track]) ? 'Stopped at ' : ''}${has(t.progress[t.track]) ? progressText(t.medium, t.progress).toLowerCase() : ''}</small>${t.drop.reasons.length ? html`<p>${t.drop.reasons.join(', ')}</p>` : ''}${t.drop.note ? html`<p class="note">${t.drop.note}</p>` : ''}<div class="btns"><button type="button" class="btn" data-act="rise" data-id="${t.id}">Resurrect</button><button type="button" class="lnk" data-act="why" data-id="${t.id}">${t.drop.reasons.length ? 'Edit reason' : 'Add a reason'}</button></div></div></li>`)}</ul>` : html`<section class="welcome"><p>No abandoned stories. When you drop one, it rests here with its progress, its notes and your reason.</p></section>`}`;
  },
};
ACT.rise = b => { const t = S.titles.get(b.dataset.id); setStatus(t.id, 'active'); if (motionOn()) { const c = $('#view'); c.classList.add('risen'); setTimeout(() => c.classList.remove('risen'), 700); } };
ACT.why = b => openDrop(b.dataset.id);
FORM.drop = (f, d) => { const t = S.titles.get(f.dataset.id), drop = { reasons: d.getAll('reasons'), note: d.get('note').trim(), at: t.status === 'dropped' && t.drop.at || today() }; closeSheet(); if (t.status === 'dropped') { patchTitle(t.id, { drop }); return afterActivity(null); } setStatus(t.id, 'dropped', x => { x.drop = drop; }); };
