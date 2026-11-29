import { useEffect, useState } from 'react';

const RECONNECTED_MESSAGE_MS = 3000;

/**
 * Tracks the browser connection.
 * `justReconnected` stays true for a few seconds after the connection comes back,
 * so the UI can show a short "back online" message.
 */
export function useOnlineStatus() {
  const [isOnline, setIsOnline] = useState(() => navigator.onLine);
  const [justReconnected, setJustReconnected] = useState(false);

  useEffect(() => {
    let timerId;

    const handleOnline = () => {
      setIsOnline(true);
      setJustReconnected(true);
      clearTimeout(timerId);
      timerId = setTimeout(() => setJustReconnected(false), RECONNECTED_MESSAGE_MS);
    };
    const handleOffline = () => {
      clearTimeout(timerId);
      setIsOnline(false);
      setJustReconnected(false);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      clearTimeout(timerId);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return { isOnline, justReconnected };
}
