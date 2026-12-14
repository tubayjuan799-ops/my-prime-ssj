/* MY PRIME SSJ · Service Worker: permite usar la app sin conexión una vez instalada.
   Solo se activa cuando la página se sirve por http(s) (no al abrir el archivo directamente). */
const CACHE = "prime-ssj-v6.0.0";
const ASSETS = [
  "./", "./index.html", "./css/style.css", "./manifest.webmanifest", "./assets/icon.svg", "./assets/icon-192.png", "./assets/icon-512.png",
  "./js/core/utils.js", "./js/core/store.js", "./js/core/ui.js", "./js/core/charts.js", "./js/core/domain.js", "./js/core/game.js", "./js/core/timer.js",
  "./js/modules/dashboard.js", "./js/modules/training.js", "./js/modules/routines.js", "./js/modules/progress.js", "./js/modules/nutrition.js",
  "./js/modules/recovery.js", "./js/modules/achievements.js", "./js/modules/profile.js", "./js/modules/settings.js", "./js/app.js"
];
self.addEventListener("install", (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting())); });
self.addEventListener("activate", (e) => { e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
// Red primero (para recibir actualizaciones), caché como respaldo sin conexión.
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  e.respondWith(fetch(e.request).then((res) => {
    if (res.ok && new URL(e.request.url).origin === location.origin) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); }
    return res;
  }).catch(() => caches.match(e.request).then((r) => r || caches.match("./index.html"))));
});
