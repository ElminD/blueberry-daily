/*
 * Blueberry Daily service worker. The build (vite.config.ts) fills in the two placeholders below
 * and writes this file to dist/sw.js. Why it works the way it does:
 *
 * - Precache the whole app shell on install, so the app opens with no signal after one visit.
 *   The list is generated at build time because the built file names are hashed.
 * - Pages (navigations) go network first with a short timeout, then fall back to the cached
 *   shell. An online launch therefore always gets the newest index.html, and with it the newest
 *   Levels, which ship inside the JavaScript. Offline or on a bad connection she still gets in.
 * - Everything else (hashed JS/CSS/fonts, icons) is cache first: those files never change under
 *   the same name, and it makes launches instant.
 * - skipWaiting and clients.claim make a new worker take over right away, so a new build does not
 *   wait for every tab to close (a home-screen app is rarely closed). The page then reloads once,
 *   but never mid-Level (see src/pwa/register.ts).
 * - Each build has its own cache name, and activate deletes every older one, so storage does not
 *   grow and old files cannot mix with new ones.
 * - The worker never touches localStorage (workers cannot anyway), so progress is never lost.
 */

const PRECACHE_URLS = __PRECACHE_URLS__;
const CACHE_PREFIX = 'blueberry-daily-';
const CACHE_NAME = CACHE_PREFIX + __CACHE_VERSION__;
const NAVIGATION_TIMEOUT_MS = 4000;
// The folder the worker is served from: "/" at a domain root, "/blueberry-daily/" on GitHub Pages.
const BASE_PATH = new URL('./', self.location).pathname;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      // "reload" skips the browser HTTP cache so the precache holds what the server has now.
      .then((cache) => cache.addAll(PRECACHE_URLS.map((url) => new Request(url, { cache: 'reload' }))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) =>
        Promise.all(names.filter((name) => name.startsWith(CACHE_PREFIX) && name !== CACHE_NAME).map((name) => caches.delete(name))),
      )
      .then(() => self.clients.claim()),
  );
});

function networkFirstWithTimeout(request) {
  return new Promise((resolve) => {
    let settled = false;
    const fallback = () => caches.match(BASE_PATH, { cacheName: CACHE_NAME });
    const settle = (response) => {
      if (settled || !response) return false;
      settled = true;
      resolve(response);
      return true;
    };
    const timer = setTimeout(() => {
      fallback().then(settle);
    }, NAVIGATION_TIMEOUT_MS);
    fetch(request)
      .then((response) => {
        clearTimeout(timer);
        settle(response);
      })
      .catch(() => {
        clearTimeout(timer);
        fallback().then((cached) => {
          if (!settle(cached)) resolve(Response.error());
        });
      });
  });
}

function cacheFirst(request) {
  return caches.match(request, { cacheName: CACHE_NAME }).then(
    (cached) =>
      cached ||
      fetch(request).then((response) => {
        if (response.ok && new URL(request.url).pathname.startsWith(BASE_PATH + 'assets/')) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
        }
        return response;
      }),
  );
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  // Accounts and leaderboards always come from the server, never from the cache.
  if (url.pathname.startsWith('/api/')) return;
  event.respondWith(request.mode === 'navigate' ? networkFirstWithTimeout(request) : cacheFirst(request));
});
