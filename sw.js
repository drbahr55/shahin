/* SHAHIN Store — service worker (إشعارات الطلبات) */
self.addEventListener('install', () => { self.skipWaiting(); });
self.addEventListener('activate', (e) => { e.waitUntil(self.clients.claim()); });

self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (err) { d = { body: e.data ? e.data.text() : '' }; }
  const title = d.title || 'طلب جديد في SHAHIN Store';
  const body = d.body || 'في طلب جديد مستني — افتح البرنامج.';
  const url = d.url || './';
  e.waitUntil(self.registration.showNotification(title, {
    body,
    icon: './icon-192.png',
    badge: './icon-192.png',
    dir: 'rtl',
    lang: 'ar',
    tag: d.tag || 'shahin-order',
    renotify: true,
    data: { url },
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
