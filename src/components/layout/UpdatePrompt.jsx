import { useRegisterSW } from 'virtual:pwa-register/react';

const UPDATE_CHECK_INTERVAL_MS = 60 * 60 * 1000;

/**
 * Registers the Service Worker and shows two messages:
 *  - «Готово к работе офлайн» after the first install, when the app shell is cached;
 *  - «Доступна новая версия» after a deploy. Pressing «Обновить» activates the new
 *    Service Worker, which deletes the old precache (cache invalidation) and reloads the page.
 */
export default function UpdatePrompt() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    offlineReady: [offlineReady, setOfflineReady],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, registration) {
      // Look for a new deploy every hour while the app stays open.
      if (registration) setInterval(() => registration.update(), UPDATE_CHECK_INTERVAL_MS);
    },
  });

  if (!needRefresh && !offlineReady) return null;

  const close = () => {
    setNeedRefresh(false);
    setOfflineReady(false);
  };

  return (
    <div className="toast" role="status" aria-live="polite">
      <p>{needRefresh ? 'Доступна новая версия MythKeeper.' : 'Готово к работе офлайн.'}</p>
      <div className="toast-actions">
        {needRefresh && (
          <button type="button" className="btn btn-primary" onClick={() => updateServiceWorker(true)}>
            Обновить
          </button>
        )}
        <button type="button" className="btn btn-ghost" onClick={close}>
          {needRefresh ? 'Позже' : 'Понятно'}
        </button>
      </div>
    </div>
  );
}
