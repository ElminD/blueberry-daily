import { PLAYING_BODY_CLASS, shouldReloadNow } from './reload';

const isPlaying = () => document.body.classList.contains(PLAYING_BODY_CLASS);

/**
 * Registers the service worker (production builds only) and keeps the app fresh:
 * - checks for a new build whenever the app becomes visible again, since a home-screen app can
 *   stay in memory for days;
 * - reloads once when a new worker takes control, but waits until no Level is in progress.
 * Never touches localStorage.
 */
export function registerServiceWorker(): void {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;

  const hadController = navigator.serviceWorker.controller !== null;
  let reloaded = false;

  const reloadWhenIdle = () => {
    const state = () => ({ hadController, isPlaying: isPlaying(), alreadyReloaded: reloaded });
    if (shouldReloadNow(state())) {
      reloaded = true;
      window.location.reload();
      return;
    }
    if (!hadController || reloaded) return;
    // A Level is in progress: wait for the body class to go away, then reload.
    const observer = new MutationObserver(() => {
      if (shouldReloadNow(state())) {
        observer.disconnect();
        reloaded = true;
        window.location.reload();
      }
    });
    observer.observe(document.body, { attributes: true, attributeFilter: ['class'] });
  };

  navigator.serviceWorker.addEventListener('controllerchange', reloadWhenIdle);

  const start = () => {
    navigator.serviceWorker
      .register(`${import.meta.env.BASE_URL}sw.js`, { scope: import.meta.env.BASE_URL, updateViaCache: 'none' })
      .then((registration) => {
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible') void registration.update().catch(() => {});
        });
      })
      .catch(() => {
        // Offline support is a bonus; the app works without it.
      });
  };
  if (document.readyState === 'complete') start();
  else window.addEventListener('load', start, { once: true });
}
