/* Service worker: app-shell cache (works offline) + instant update. Bump CACHE on each release. */
var CACHE = 'gf-v1.11.3';
var SHELL = ['./', './index.html', './k.html', './css/app.css', './js/config.js', './js/theme.js', './js/i18n.js', './js/ui.js', './js/api.js', './js/qr.js', './js/jsqr.js', './js/print.js', './js/screens1.js', './js/screens2.js', './js/screens3.js', './js/screens4.js', './js/screens5.js', './js/screens6.js', './js/extras.js', './js/app.js', './js/k.js', './manifest.json', './icons/product.png', './icons/product-maskable.png', './icons/icon-192.png', './icons/apple-touch-icon.png'];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(SHELL); })); });
self.addEventListener('activate', function (e) { e.waitUntil(caches.keys().then(function (keys) { return Promise.all(keys.filter(function (k) { return k !== CACHE && k !== 'gf-auth'; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); })); });
self.addEventListener('message', function (e) { if (e.data === 'SKIP_WAITING') self.skipWaiting(); });
self.addEventListener('fetch', function (e) {
  var url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return; // API calls always go to the network
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(function (hit) {
    var fetched = fetch(e.request).then(function (res) { if (res && res.ok) { var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(e.request, copy); }); } return res; }).catch(function () { return hit; });
    return hit || fetched;
  }));
});

/* ---- Phone notifications ----
   The push from the server is empty (a knock). We ask the server for the newest unread message and show that.
   api.js leaves a small note in the 'gf-auth' cache (API link, session token, shop, language) so we can ask. */
function gfNote() { return caches.open('gf-auth').then(function (c) { return c.match('/__gf_auth'); }).then(function (r) { return r ? r.json() : null; }).catch(function () { return null; }); }
self.addEventListener('push', function (e) {
  e.waitUntil(gfNote().then(function (n) {
    var fallback = { title: (n && n.name) || 'GarmentFlow', body: n && n.lang === 'en' ? 'New message — tap to open' : (n && n.lang === 'hi' ? 'नया संदेश — खोलने के लिए दबाएँ' : 'Naya sandesh — kholne ke liye dabayein'), link: n && n.karigar ? '#/k/inbox' : '#/inbox' };
    if (!n || !n.api || !n.token) return fallback;
    return fetch(n.api, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: 'inbox.list', token: n.token, shop: n.shop, lang: n.lang, data: { limit: 5 }, device: 'sw' }) })
      .then(function (r) { return r.json(); })
      .then(function (res) { var row = res && res.ok && res.data && (res.data.rows || []).filter(function (x) { return !x.read; })[0]; return row ? { title: row.title, body: row.body || (n.name || ''), link: row.link || fallback.link, more: res.data.unread } : fallback; })
      .catch(function () { return fallback; });
  }).then(function (m) {
    return self.registration.showNotification(m.title, { body: m.body + (m.more > 1 ? '  (+' + (m.more - 1) + ')' : ''), icon: 'icons/product.png', badge: 'icons/product.png', tag: 'gf-inbox', renotify: true, data: { link: m.link } });
  }));
});
self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  var link = (e.notification.data && e.notification.data.link) || '#/inbox';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (list) {
    for (var i = 0; i < list.length; i++) { if ('focus' in list[i]) { list[i].navigate(list[i].url.replace(/#.*$/, '') + link).catch(function () { }); return list[i].focus(); } }
    return self.clients.openWindow('./' + link);
  }));
});
