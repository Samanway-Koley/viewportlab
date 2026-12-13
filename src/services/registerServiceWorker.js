/**
 * Registers the offline shell only in production builds. Vite's development
 * server stays service-worker-free so code edits are never masked by a cache.
 */
export function registerServiceWorker() {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
  if (!import.meta.env.PROD) return;

  const base = import.meta.env.BASE_URL || '/';
  window.addEventListener(
    'load',
    () => {
      navigator.serviceWorker
        .register(`${base}sw.js`, {
          scope: base,
          updateViaCache: 'none'
        })
        .catch(() => {
          /* Installability is progressive; the app still works without it. */
        });
    },
    { once: true }
  );
}
