import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { dismiss, selectNotifications } from '../../features/notifications/notificationsSlice.js';

const AUTO_HIDE_MS = 4500;

function Toast({ notification }) {
  const dispatch = useDispatch();

  useEffect(() => {
    const timerId = setTimeout(() => dispatch(dismiss(notification.id)), AUTO_HIDE_MS);
    return () => clearTimeout(timerId);
  }, [dispatch, notification.id]);

  return (
    <li className={`notice notice-${notification.type}`}>
      <span>{notification.message}</span>
      <button type="button" aria-label="Закрыть уведомление" onClick={() => dispatch(dismiss(notification.id))}>×</button>
    </li>
  );
}

/** Success and error messages from anywhere in the app (notificationsSlice). */
export default function Toaster() {
  const notifications = useSelector(selectNotifications);
  return (
    <ul className="notices" aria-live="polite">
      {notifications.map((notification) => <Toast key={notification.id} notification={notification} />)}
    </ul>
  );
}
