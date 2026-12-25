/* Talreich: Bilder, Schrift und Skripte bleiben auf dem Gerät. Ihre Adressen tragen einen Prüfwert (tools/build.js): gleiche Adresse,
   gleicher Inhalt. Darum kann nie etwas Altes hängen bleiben. Die Startseite kommt sofort vom Gerät und wird dabei im Hintergrund
   erneuert. Meldet der Server eine neue Fassung, lädt net.js mit ?u= am Speicher vorbei neu. Der Server läuft immer über das Netz. */
const C = 'talreich-1', fest = u => u.origin === location.origin && u.search.length > 5 && /\.(webp|png|woff2?|js|css)$/.test(u.pathname);
const START = new URL('./', location).href;
async function seite(e, u) {
  const neu = fetch(e.request, { cache: 'no-cache' }).then(async r => { if (r.ok && !r.redirected) { const k = r.clone(); await caches.open(C).then(c => c.put(START, k)).catch(() => { }); } return r; });
  e.waitUntil(neu.catch(() => { })); if (u.searchParams.has('u')) return neu;
  let r; try { r = await (await caches.open(C)).match(START); } catch { } return r || neu;
}
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method === 'GET' && e.request.mode === 'navigate' && u.href.split(/[?#]/)[0] === START) return e.respondWith(seite(e, u));
  if (e.request.method !== 'GET' || !fest(u)) return;
  e.respondWith((async () => {
    let c, r; try { c = await caches.open(C); r = await c.match(u.href); } catch { } if (r) return r;
    r = await fetch(e.request); if (r.ok && r.type === 'basic' && c) { const k = r.clone(); e.waitUntil(c.put(u.href, k).catch(() => { })); } return r;
  })());
});
// Nach dem Start: Benutztes behalten, das noch fehlt, und Dateien alter Versionen wegräumen
self.addEventListener('message', e => e.waitUntil((async () => {
  const { da, gilt } = e.data, c = await caches.open(C), G = new Set(gilt), H = new Set((await c.keys()).map(r => r.url));
  for (const u of H) if (u !== START && !G.has(u)) await c.delete(u);
  if (!H.has(START)) await c.add(new Request(START, { cache: 'no-cache' })).catch(() => { });
  for (const u of da) if (G.has(u) && !H.has(u)) await c.add(u).catch(() => { });
})().catch(() => { })));
