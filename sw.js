/* AKASHA service worker. Serves the app from this device; never touches your library. */
const CACHE = 'akasha-222237930444', FILES = ["./","./app.js","./app.css","./manifest.webmanifest","./vendor/fflate.LICENSE.txt","./vendor/fflate.js","./vendor/sql-asm.js","./vendor/sql.js.LICENSE.txt","./fonts/marcellus.woff2","./fonts/albert-sans.woff2","./icons/apple-touch-icon.png","./icons/icon-192.png","./icons/icon-512.png","./icons/icon.svg","./icons/maskable-512.png"];
self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(CACHE);
  await Promise.all(FILES.map(async f => {
    let r = await fetch(f, { cache: 'reload' }); if (!r.ok) throw new Error(f + ' ' + r.status);
    if (r.redirected) r = new Response(await r.blob(), { headers: r.headers });   // some hosts redirect to clean URLs
    await c.put(f, r);
  }));
  if (!self.registration.active) await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith('akasha-') && k !== CACHE) await caches.delete(k); await self.clients.claim(); })()));
self.addEventListener('message', e => { if (e.data === 'activate') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    if (e.request.mode === 'navigate') return (await c.match('./')) || fetch(e.request);
    return (await c.match(e.request, { ignoreSearch: true })) || fetch(e.request);
  })());
});
