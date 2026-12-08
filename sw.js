/* SHAHIN Store — service worker (إشعارات الطلبات + تحديث تلقائي) */
const SW_VERSION = 'shahin-v4-2026-12-08';
const HTML_CACHE = 'shahin-html-' + SW_VERSION;

self.addEventListener('install', () => { self.skipWaiting(); });

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.map((k) => (k === HTML_CACHE ? null : caches.delete(k))));
    await self.clients.claim();
  })());
});

self.addEventListener('message', (e) => {
  if (e.data === 'SKIP_WAITING') self.skipWaiting();
  if (e.data === 'VERSION') { try { e.source.postMessage({ version: SW_VERSION }); } catch (err) {} }
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.mode !== 'navigate') return;
  e.respondWith((async () => {
    try {
      const fresh = await fetch(req, { cache: 'no-store' });
      try { const c = await caches.open(HTML_CACHE); c.put(req, fresh.clone()); } catch (err) {}
      return fresh;
    } catch (err) {
      const cached = await caches.match(req);
      if (cached) return cached;
      throw err;
    }
  })());
});

self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (err) { d = { body: e.data ? e.data.text() : '' }; }
  const title = d.title || 'طلب جديد في SHAHIN Store';
  const body = d.body || 'في طلب جديد مستني — افتح البرنامج.';
  const url = d.url || './';
  e.waitUntil(self.registration.showNotification(title, {
    body, icon: './icon.svg', badge: './icon.svg', dir: 'rtl', lang: 'ar',
    tag: d.tag || 'shahin-order', renotify: true, data: { url },
  }));
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || './';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((cs) => {
    for (const c of cs) {
      if ('focus' in c) { c.focus(); if ('navigate' in c) c.navigate(url); return undefined; }
    }
    return self.clients.openWindow(url);
  }));
});
