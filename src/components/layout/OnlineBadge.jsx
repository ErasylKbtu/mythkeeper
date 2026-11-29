import { useOnlineStatus } from '../../hooks/useOnlineStatus.js';

export default function OnlineBadge() {
  const { isOnline, justReconnected } = useOnlineStatus();

  if (isOnline && !justReconnected) return null;

  return (
    <span
      className={`pill ${isOnline ? 'pill-success' : 'pill-danger'}`}
      role="status"
      aria-live="polite"
    >
      {isOnline ? 'Снова онлайн' : 'Офлайн'}
    </span>
  );
}
