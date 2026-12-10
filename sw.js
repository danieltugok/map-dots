/* Offline support. Network first, so a deploy shows up on the next visit (no stale CSS/JS);
   every page and file that loads is also saved, and used when the network is down.
   shortcut: only pages/regions visited online work offline; precache them if full offline play is wanted. */
const CACHE = 'map-dots';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  /* scores must be live, and other sites (the location lookup) are not ours to cache */
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname.includes('/api/')) return;
  e.respondWith(
    /* no-cache: always ask the server (a cheap 304), never trust a copy the browser saved before .htaccess existed */
    fetch(e.request, { cache: 'no-cache' }).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
      return res;
    }).catch(() => caches.match(e.request).then(r => r || Response.error()))
  );
});
