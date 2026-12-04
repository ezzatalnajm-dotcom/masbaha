// مسبحة: عمل بلا إنترنت + إشعارات فورية من الخلفية
const V = 'ms-v2';
const ROOT = self.registration.scope;
self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll([ROOT, 'manifest.json', 'icon-192.png', 'icon-512.png'].map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || r.headers.has('range')) return;
  const u = new URL(r.url);
  if (r.mode === 'navigate') {
    const net = fetch(r).then(res => { if (res.ok) { const c = res.clone(); caches.open(V).then(x => x.put(ROOT, c)); } return res; });
    const slow = new Promise(ok => setTimeout(() => caches.match(ROOT).then(m => m && ok(m)), 4000));
    e.respondWith(Promise.race([net, slow]).catch(() => caches.match(ROOT)));
    return;
  }
  if (u.origin === self.location.origin) {
    e.respondWith(caches.open(V).then(c => c.match(r).then(m => {
      const f = fetch(r).then(res => { if (res.ok) c.put(r, res.clone()); return res; }).catch(() => m || Response.error());
      return m || f;
    })));
    return;
  }
  if (/(^|\.)fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) {
    e.respondWith(caches.open(V).then(c => c.match(r).then(m => m || fetch(r).then(res => { c.put(r, res.clone()); return res; }))));
  }
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    for (const c of list) { if ('focus' in c) return c.focus(); }
    return clients.openWindow(ROOT);
  }));
});
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data.json(); } catch (x) {}
  e.waitUntil((async () => {
    const wins = await clients.matchAll({ type: 'window', includeUncontrolled: true });
    if (wins.some(c => c.visibilityState === 'visible')) return;
    const tag = d.tag || 'ms-push';
    const ex = await self.registration.getNotifications({ tag });
    if (ex.some(n => Date.now() - n.timestamp < 180000)) return;
    await self.registration.showNotification(d.title || 'مسبحة', {
      body: d.body || '', icon: 'icon-192.png', badge: 'icon-192.png',
      tag, renotify: true, silent: false, vibrate: [200, 100, 200], lang: 'ar', dir: 'rtl',
      data: { url: ROOT }
    });
  })());
});
