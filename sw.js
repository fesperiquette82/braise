// Service worker : l'application fonctionne hors ligne ; les données Open Food Facts
// passent toujours par le réseau (avec le cache local de l'application).
const VERSION = "douce-assiette-v14";
const SHELL = [
  "./", "index.html", "styles.css", "manifest.webmanifest",
  "js/app.js", "js/scoring.js", "js/rules.js", "js/profiles.js", "js/recipes.js", "js/pick.js", "js/synergies.js", "js/chef.js", "js/pantry.js", "js/ai.js", "data/recipe-products.json", "js/off.js", "js/store.js", "js/reference.js",
  "icons/icon.svg", "icons/icon-192.png", "icons/icon-512.png", "vendor/zxing.min.js", "vendor/ia-routeur.mjs",
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  // Réseau d'abord, cache en secours : les mises à jour arrivent tout de suite.
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        const copy = res.clone();
        caches.open(VERSION).then((c) => c.put(e.request, copy));
        return res;
      })
      .catch(() => caches.match(e.request).then((r) => r || caches.match("index.html"))),
  );
});
