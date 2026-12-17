/*
 * Retires the service worker of the old address. Phones that had the app there still run its worker,
 * which would go on opening the old app from its cache whenever the connection is slow. This one
 * replaces it, drops that cache and removes itself. Saves are in localStorage, which it cannot touch.
 */
self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) => Promise.all(names.filter((name) => name.startsWith('blueberry-daily-')).map((name) => caches.delete(name))))
      // Claiming makes an app that is open reload, which lands it on the page that sends it on.
      .then(() => self.clients.claim())
      .then(() => self.registration.unregister()),
  );
});
