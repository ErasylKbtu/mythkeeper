import { syncOfflineBestiary } from '../services/offlineBestiary.js';

/**
 * Keeps the offline copy of the bestiary fresh: shortly after the app loads (when the
 * page is idle, so it never slows down the first screen) and whenever the connection returns.
 */
export function startOfflineBestiarySync() {
  const sync = () => {
    syncOfflineBestiary().catch((error) => console.warn('[offline bestiary] sync failed:', error));
  };

  const whenIdle = window.requestIdleCallback ?? ((callback) => setTimeout(callback, 2000));
  if (document.readyState === 'complete') whenIdle(sync);
  else window.addEventListener('load', () => whenIdle(sync), { once: true });

  window.addEventListener('online', sync);
}
