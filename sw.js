// Runs in the background on the iPhone.
// 1. Keeps a copy of this page, so it also opens when the iPhone has no internet (on the Huawei's hotspot without data, say).
// 2. iOS 18.4 and newer show our notifications by themselves; for older versions, this does it.
const COPY = 'simbiote-5';
const FILES = ['./', 'index.html', 'old.woff2', 'host.woff2', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png'];

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(COPY).then((c) => c.addAll(FILES)));
});
self.addEventListener('activate', (e) => e.waitUntil(
  caches.keys().then((all) => Promise.all(all.filter((k) => k !== COPY).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
));

// The newest version if it arrives within 3 seconds, otherwise the copy.
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const saved = await caches.match(e.request, { ignoreSearch: true });
    const fresh = fetch(e.request).then(async (r) => { if (r.ok) (await caches.open(COPY)).put(e.request, r.clone()); return r; });
    if (!saved) return fresh;
    fresh.catch(() => {});
    return Promise.race([fresh.catch(() => saved), new Promise((done) => setTimeout(() => done(saved), 3000))]);
  })());
});

self.addEventListener('push', (e) => {
  let n = { title: 'Simbiote', body: 'Something arrived on your Android phone.', navigate: './' };
  try { n = e.data.json().notification; } catch (err) { /* keep the general text: iOS insists that we show something */ }
  e.waitUntil(self.registration.showNotification(n.title, { body: n.body, silent: n.silent, data: n.navigate }));
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(self.clients.openWindow(e.notification.data || './'));
});
