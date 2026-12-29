// Garde l'interface disponible sans réseau. Les fonds de carte ne sont pas mis en cache.
const CACHE = 'alpes-topo-v87';
const SHELL = ['./', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'grande-casse.webp', 'firebase.js', 'confidentialite.html', 'mentions.html', 'red-hat-text.woff2', 'red-hat-display.woff2'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('alpes-topo-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  // Réseau d'abord. S'il échoue, ou ne répond pas en 3 s (fréquent en montagne), la copie gardée s'ouvre ; la réponse tardive la met à jour
  const copie = () => caches.match(e.request, { ignoreSearch: true });
  const reseau = fetch(e.request.url, { cache: 'no-cache' }).then(r => {
    if (r.ok) { const c = r.clone(); e.waitUntil(caches.open(CACHE).then(k => k.put(e.request, c))); }
    return r;
  });
  const lent = new Promise(ok => setTimeout(() => copie().then(r => r && ok(r)), 3000));
  e.waitUntil(reseau.catch(() => {}));
  e.respondWith(Promise.race([reseau, lent]).catch(() => copie().then(r => r || Response.error())));
});
// Une sortie proposée ou annulée dans un groupe, page fermée comprise (notifications/Code.js)
self.addEventListener('push', e => {
  let d = {}; try { d = e.data.json().data || {}; } catch { /* message illisible : on prévient quand même */ }
  e.waitUntil(self.registration.showNotification(d.t || 'GROSSECARTE', { body: d.c || 'Du nouveau dans un de tes groupes.', icon: 'icon-192.png', lang: 'fr', tag: d.s || 'groupe', renotify: true, data: { g: d.g, s: d.s } }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close(); const { g, s } = e.notification.data || {}, ou = /^\w+$/.test(g) && /^\w+$/.test(s) ? `#sortie=${g}/${s}` : '';
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then(async L => {
    const c = L.find(x => x.visibilityState === 'visible') || L[0];
    if (!c) return self.clients.openWindow('./' + ou);
    if (ou) c.postMessage({ aller: ou }); return c.focus();
  }));
});
