/* Service worker di Cosa si cena: tiene una copia dell'app sul dispositivo, così si apre anche senza rete.
   Strategia: risponde subito con la copia salvata e intanto scarica la versione nuova per la prossima apertura.
   Quando cambi i file dell'app, aumenta VERSION: le copie vecchie vengono cancellate. */
var VERSION = "cosasicena-2026-12-13-1";
var FILES = [
  "./", "index.html", "styles.css", "fonts.css", "app.js", "manifest.webmanifest",
  "fonts/plex-mono-400.woff2", "fonts/plex-mono-500.woff2", "fonts/plex-mono-600.woff2", "fonts/plex-mono-700.woff2", "fonts/vt323.woff2",
  "icons/apple-touch-icon.png", "icons/icon-192.png", "icons/icon-512.png"
];
self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) { return c.addAll(FILES) }).then(function () { return self.skipWaiting() }));
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== VERSION }).map(function (k) { return caches.delete(k) }));
  }).then(function () { return self.clients.claim() }));
});
self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(caches.open(VERSION).then(function (c) {
    var key = req.mode === "navigate" ? "index.html" : req;
    return c.match(key, { ignoreSearch: true }).then(function (hit) {
      var net = fetch(req).then(function (res) {
        if (res && res.ok && res.type === "basic") c.put(key, res.clone());
        return res;
      }).catch(function () { return hit });
      if (hit) { e.waitUntil(net); return hit }
      return net;
    });
  }));
});
