/* Service worker di Cosa si cena: tiene una copia dell'app sul dispositivo, così si apre anche senza rete.
   - File dell'app (pagina, stile, codice): risponde subito con la copia salvata e intanto scarica la versione nuova
     per la prossima apertura.
   - Librerie, icone e immagini (vendor/, icons/): non cambiano mai a parità di VERSION, quindi si leggono solo dalla copia
     (niente download ripetuti a ogni apertura, meno dati sul telefono).
   Quando cambi i file dell'app, aumenta VERSION: le copie vecchie vengono cancellate. */
var VERSION = "cosasicena-2026-12-21-didascalie-7";
var FILES = [
  "./", "index.html", "styles.css", "app.js", "sync.js", "config.js", "tema.js", "nativo.js", "vendor/supabase-2.120.0.js", "manifest.webmanifest",
  "icons/apple-touch-icon.png", "icons/icon-192.png", "icons/icon-512.png", "icons/logo.svg", "icons/favicon-32.png",
  "privacy.html", "presentazione.html"
];
self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) { return c.addAll(FILES) }).then(function () { return self.skipWaiting() }));
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== VERSION }).map(function (k) { return caches.delete(k) }));
  }).then(function () { return self.clients.claim() }));
});
function fixed(url) { var p = new URL(url).pathname; return /\/(vendor|icons)\//.test(p) }
self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(caches.open(VERSION).then(function (c) {
    var key = req.mode === "navigate" && !/\.html$/.test(new URL(req.url).pathname.replace(/\/index\.html$/, "")) ? "index.html" : req;
    return c.match(key, { ignoreSearch: true }).then(function (hit) {
      if (hit && fixed(req.url)) return hit;
      var net = fetch(req).then(function (res) {
        if (res && res.ok && res.type === "basic") c.put(key, res.clone());
        return res;
      }).catch(function () { return hit || (req.mode === "navigate" ? c.match("index.html") : undefined) });
      if (hit) { e.waitUntil(net); return hit }
      return net;
    });
  }));
});
