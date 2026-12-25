/* ---------- Start ---------- */
const booted = (async () => {
  await Store.init();
  if (Store.mode === 'ok') { try { await loadAll(); } catch (e) { Store.mode = 'memory'; Store.reason = 'Your saved library could not be read. ' + e.message; Store.db = null; } }
  route = parseRoute(); addEventListener('hashchange', onRoute); render(); document.body.classList.add('ready');
  if (live().length) lsSet('akasha.count', String(live().length));
  afterActivity(null); setTimeout(() => { navBack = false; });
  addEventListener('beforeunload', e => { if ((Store.mode === 'memory' && live().length && Store.unsaved) || Store.pending.length) { e.preventDefault(); e.returnValue = ''; } });
  if (!isPortable() && 'serviceWorker' in navigator && location.protocol.startsWith('http')) {
    try {
      const reg = await navigator.serviceWorker.register('./sw.js'); let reloading = false;
      const offer = w => toast('A new version of AKASHA is ready.', [{ label: 'Reload', run: async () => { await Store.queue; reloading = true; w.postMessage('activate'); } }], 20000);
      if (reg.waiting && navigator.serviceWorker.controller) offer(reg.waiting);
      reg.addEventListener('updatefound', () => { const w = reg.installing; if (w) w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) offer(w); }); });
      navigator.serviceWorker.addEventListener('controllerchange', () => { if (reloading) location.reload(); });
    } catch {}
  }
})();
