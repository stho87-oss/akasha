/* ---------- Settings, backup and import screens ---------- */
const settingsParts = [];
const isPortable = () => document.documentElement.dataset.build === 'portable';
const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
VIEWS.settings = {
  title: () => 'Settings',
  view() {
    const s = meta('settings'), b = meta('backup'), del = [...S.titles.values()].filter(t => t.deleted && !t.purged).sort((a, c) => c.deletedAt - a.deletedAt);
    const health = Store.mode !== 'ok' ? ['bad', 'Not saving', Store.reason] : Store.proven ? ['good', 'Saving works', 'Data written in an earlier session was found when AKASHA opened.'] : ['mid', 'Saving, not yet proven', 'This is the first session here. Close AKASHA fully and open it again. This line will confirm whether your data survived.'];
    return html`<header class="top"><h1>Settings</h1></header>
    <section class="panel"><h2 class="hd">Backup</h2><p>${b.at ? `Last backup ${ago(b.at)}, ${plural(b.changes, 'change')} since.` : 'You have not made a backup yet.'} Your library exists only on this device until you do.</p><div class="btns"><button type="button" class="btn pri" data-act="export">Export a backup</button><button type="button" class="btn" data-act="importPick">Import a backup</button></div><p class="sub">Import an AKASHA .json or Tachimanga .tmb file. AKASHA exports include artwork. It is also how you move between devices, or between the installed app and the portable copy.</p>${Store.db ? html`<button type="button" class="lnk" data-act="undoImport">Go back to before the last import</button>` : ''}</section>
    <section><h2 class="hd">Storage</h2><p class="health ${health[0]}"><b>${health[1]}</b> ${health[2]}</p><p class="sub">${Store.persisted ? 'The browser has agreed not to clear this data on its own.' : Store.persisted === false ? 'The browser has not promised to keep this data if the device runs low on space. Installing the app and using it often helps.' : 'This browser does not say whether it protects saved data.'} ${Store.mode === 'ok' && !Store.persisted ? html`<button type="button" class="lnk" data-act="persist">Ask it to</button>` : ''}</p><p class="sub" data-hydrate="usage"></p>${isPortable() ? html`<p class="health mid"><b>Portable copy</b> This file keeps its own library, separate from the installed app, and phones may clear it. Use the installed app every day.</p>` : standalone() ? '' : html`<p class="sub">You are using AKASHA in a browser tab. Install it from the browser's share or menu button so it has its own icon.</p>`}</section>
    ${settingsParts.map(f => f(s))}
    <section><h2 class="hd">Starter library</h2><button type="button" class="btn" data-act="starter">Review the starter titles</button></section>
    ${meta('collections').length ? html`<section><h2 class="hd">Collections</h2><ul class="plain">${meta('collections').map(c => html`<li>${c.name}<span>${live().filter(t => t.collections.includes(c.id)).length}</span><button type="button" class="lnk" data-act="collName" data-v="${c.id}">Rename</button><button type="button" class="lnk" data-act="collDel" data-v="${c.id}">Remove</button></li>`)}</ul></section>` : ''}
    ${del.length ? html`<section><h2 class="hd">Recently deleted</h2><ul class="plain">${del.slice(0, 50).map(t => html`<li>${t.title}<span>${MEDIA[t.medium].label}</span><button type="button" class="lnk" data-act="restore" data-id="${t.id}">Restore</button></li>`)}</ul><button type="button" class="btn danger" data-act="purge">Erase these for good</button></section>` : ''}
    <section><h2 class="hd">About</h2><p class="sub">AKASHA ${APP_VERSION}. No account, no tracking, no network needed. Fonts: Marcellus and Albert Sans, used under the SIL Open Font License.</p></section>`;
  },
};
settingsParts.push(() => html`<section><h2 class="hd">Your name</h2><form data-form="name" class="inline"><input class="inp" name="name" value="${meta('profile').name}" maxlength="60" placeholder="Hunter name" aria-label="Hunter name"><button class="btn">Save name</button></form></section>`);
FORM.name = (f, d) => { commit([setMeta('profile', { ...meta('profile'), name: d.get('name').trim() })]); toast('Name saved'); };
settingsParts.push(s => html`<section><h2 class="hd">Motion</h2><div class="chips">${[['auto', 'Follow my device'], ['on', 'Full motion'], ['off', 'Reduced']].map(([k, l]) => html`<button type="button" class="chip b" data-act="motion" data-v="${k}" aria-pressed="${s.motion === k}">${l}</button>`)}</div></section>`);
ACT.motion = b => commit([setMeta('settings', { ...meta('settings'), motion: b.dataset.v })]);
HYDRATE.usage = async e => { try { const q = await navigator.storage.estimate(); if (q.usage) e.textContent = `Using about ${(q.usage / 1048576).toFixed(1)} MB on this device.`; } catch {} };
ACT.persist = async () => { await Store.askPersist(); toast(Store.persisted ? 'The browser agreed to keep your data.' : 'The browser did not agree. Keep regular backups.'); render(); };
ACT.collDel = b => { const c = meta('collections').find(x => x.id === b.dataset.v); ask(`Remove ${c.name}?`, 'The titles inside stay in your archive.', 'Remove', () => commit([setMeta('collections', meta('collections').filter(x => x !== c)), ...live().filter(t => t.collections.includes(c.id)).map(t => ({ s: 'titles', v: { ...clone(t), collections: t.collections.filter(x => x !== c.id), updatedAt: Date.now() } }))]), true); };
ACT.collName = b => { const c = meta('collections').find(x => x.id === b.dataset.v); sheet('Rename collection', html`<form data-form="collName" data-id="${c.id}"><label>Name<input class="inp" name="name" value="${c.name}" required></label><div class="end"><button class="btn pri">Save name</button></div></form>`, { cls: 'small' }); };
FORM.collName = (f, d) => { const n = d.get('name').trim(); if (!n) return; closeSheet(); commit([setMeta('collections', meta('collections').map(c => c.id === f.dataset.id ? { ...c, name: n } : c))]); };
ACT.purge = () => { const ids = [...S.titles.values()].filter(t => t.deleted && !t.purged).map(t => t.id); ask(`Erase ${plural(ids.length, 'title')} for good?`, 'Their notes and artwork go too. This cannot be undone.', 'Erase', () => { purgeTitles(ids); toast('Erased'); }, true); };
ACT.undoImport = () => ask('Go back to before the last import?', 'Your current library is kept as the new safety copy, so you can switch back.', 'Go back', undoImport);
ACT.export = async () => {
  let f; try { f = await backupFile(); } catch (e) { return fail(e); }
  if (!canShareFile()) return exportBackup(false, f).catch(fail);
  const d = sheet('Export a backup', html`<p class="sub">${plural(f.b.counts.titles, 'title')}, ${(f.file.size / 1048576).toFixed(1)} MB.</p><div class="opts"><button type="button" data-x="1"><b>Share or save</b><small>Opens your phone's share menu. Choose Save to Files, or send it to another device.</small></button><button type="button" data-x="0"><b>Download the file</b><small>Goes to your browser's downloads.</small></button></div>`);
  $$('[data-x]', d).forEach(b => b.onclick = () => { closeSheet(); exportBackup(b.dataset.x === '1', f).catch(fail); });
};
const fail = e => toast('The backup could not be made. ' + (e && e.message || ''));

/* ---- import ---- */
let imp = null;
ACT.importPick = () => { const i = $('#file'); i.value = ''; i.click(); };
CHANGE.importFile = async i => { const f = i.files[0]; if (!f) return; if (/\.tmb$/i.test(f.name)) return importTMB(f); let text; try { text = await f.text(); } catch { return toast('That file could not be opened.'); } showImport(text, f.name); };
function showImport(text, name) {
  const r = parseBackup(text); if (r.error) return void sheet('This backup cannot be used', html`<p>${r.error}</p><p class="sub">Your library has not been touched.</p>`, { cls: 'small', foot: html`<button type="button" class="btn" data-act="close">Close</button>` });
  imp = { ...r, plan: planImport(r.data) }; const p = imp.plan, empty = !live().length;
  const side = t => html`${progressText(t.medium, t.progress)}, ${statusLabel(t.status, t.medium).toLowerCase()}, edited ${fmtDate(t.updatedAt)}`;
  const n = [...r.data.titles.values()].filter(t => !t.deleted).length;
  sheet('Import a backup', html`<form data-form="import"><p>${name ? html`<b>${name}</b>. ` : ''}${plural(n, 'title')}, ${plural([...r.data.notes.values()].filter(x => !x.deleted).length, 'note')} and ${plural(r.data.art.size, 'image')}${r.info.exportedAt ? ', exported ' + fmtDate(r.info.exportedAt) : ''}.</p>${r.warnings.map(w => html`<p class="health mid">${w}</p>`)}
    ${empty ? html`<p>Your archive here is empty, so everything will be restored.</p>` : html`<ul class="plain sum"><li>New titles<span>${p.fresh.length}</span></li><li>Already identical<span>${p.same.filter(x => !x.stub).length}</span></li><li>Different on each side<span>${p.conflict.length}</span></li><li>Possible duplicates<span>${p.dupe.length}</span></li><li>New notes<span>${p.notesNew}</span></li><li>New history entries<span>${p.eventsNew}</span></li></ul>
    ${p.conflict.length ? html`<h3>Different on each side</h3><p class="sub">The more recently edited version is preselected. Notes and history from both are kept either way.</p>${p.conflict.length > 3 ? html`<div class="btns"><button type="button" class="btn" data-act="impAll" data-v="mine">Keep all mine</button><button type="button" class="btn" data-act="impAll" data-v="theirs">Use all from backup</button></div>` : ''}${p.conflict.map((c, i) => html`<div class="opts tight"><h4>${c.b.title}</h4><label><input type="radio" name="c${i}" value="mine" ${c.pick === 'mine' ? raw('checked') : ''}><span><b>Keep mine</b><small>${side(c.mine)}</small></span></label><label><input type="radio" name="c${i}" value="theirs" ${c.pick === 'theirs' ? raw('checked') : ''}><span><b>Use the backup</b><small>${side(c.b)}</small></span></label></div>`)}` : ''}
    ${p.dupe.length ? html`<h3>Possible duplicates</h3><p class="sub">Same name and medium, added separately. Merging fills blanks, joins notes and history, and keeps the further progress. If both have a cover, yours stays.</p>${p.dupe.map((c, i) => html`<div class="opts tight"><h4>${c.b.title}</h4>${[['merge', 'Merge into mine', html`Mine: ${side(c.mine)}. Backup: ${side(c.b)}`], ['both', 'Keep both', ''], ['skip', 'Leave out the backup copy', '']].map(([v, l, h]) => html`<label><input type="radio" name="d${i}" value="${v}" ${v === 'merge' ? raw('checked') : ''}><span><b>${l}</b>${h ? html`<small>${h}</small>` : ''}</span></label>`)}</div>`)}` : ''}
    ${p.deletedHere.length ? html`<label class="chk"><input type="checkbox" name="revive"> Bring back ${plural(p.deletedHere.length, 'title')} I deleted here (${p.deletedHere.slice(0, 3).map(x => x.b.title).join(', ')}${p.deletedHere.length > 3 ? ' and more' : ''})</label>` : ''}`}
    <p class="sub">${Store.mode === 'ok' ? 'A safety copy of your current library is made first. You can go back to it from Settings.' : 'Saving is off, so this import lasts only until you close the page.'}</p>
    <div class="end">${empty ? '' : html`<button type="button" class="btn danger" data-act="impReplace">Replace everything</button>`}<button class="btn pri">${empty ? 'Restore library' : 'Merge into my library'}</button></div></form>`);
}
ACT.impAll = b => $$(`input[value="${b.dataset.v}"]`, b.closest('form')).forEach(i => { if (i.name[0] === 'c') i.checked = true; });
ACT.impReplace = () => ask('Replace everything here?', `Your ${plural(live().length, 'title')} will be swapped for the backup's. A safety copy is kept.`, 'Replace', () => { closeSheet(); doImport(replaceOps(imp.data)); }, true);
FORM.import = (f, d) => {
  const p = imp.plan; if (!live().length && !p.deletedHere.length) { closeSheet(); return doImport(live().length || S.titles.size ? importOps(imp.data, p, { revive: true }) : replaceOps(imp.data)); }
  if (!live().length) { closeSheet(); return doImport(importOps(imp.data, p, { revive: true })); }
  p.conflict.forEach((c, i) => { c.pick = d.get('c' + i); }); p.dupe.forEach((c, i) => { c.pick = d.get('d' + i); });
  closeSheet(); doImport(importOps(imp.data, p, { revive: !!d.get('revive') }));
};
async function doImport(ops) { const n = live().length, r = await runImport(ops); imp = null; if (r.error) return void sheet('Nothing was imported', html`<p>${r.error}</p>`, { cls: 'small' }); afterActivity(null); toast(`Import finished. You have ${plural(live().length, 'title')}${n ? `, and had ${n} before` : ''}.`, [Store.db && { label: 'Go back', run: undoImport }], 9000); }
