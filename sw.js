/* Talreich: Bilder, Schrift und Skripte bleiben auf dem Gerät. Ihre Adressen tragen einen Prüfwert (tools/build.js): gleiche Adresse,
   gleicher Inhalt. Darum kann nie etwas Altes hängen bleiben. Startseite und Server laufen immer über das Netz. */
const C = 'talreich-1', fest = u => u.origin === location.origin && u.search.length > 5 && /\.(webp|png|woff2?|js|css)$/.test(u.pathname);
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || !fest(u)) return;
  e.respondWith((async () => {
    let c, r; try { c = await caches.open(C); r = await c.match(u.href); } catch { } if (r) return r;
    r = await fetch(e.request); if (r.ok && r.type === 'basic' && c) { const k = r.clone(); e.waitUntil(c.put(u.href, k).catch(() => { })); } return r;
  })());
});
// Nach dem Start: Benutztes behalten, das noch fehlt, und Dateien alter Versionen wegräumen
self.addEventListener('message', e => e.waitUntil((async () => {
  const { da, gilt } = e.data, c = await caches.open(C), G = new Set(gilt), H = new Set((await c.keys()).map(r => r.url));
  for (const u of H) if (!G.has(u)) await c.delete(u);
  for (const u of da) if (G.has(u) && !H.has(u)) await c.add(u).catch(() => { });
})().catch(() => { })));
