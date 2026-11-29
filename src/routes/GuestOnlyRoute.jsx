import { Outlet } from 'react-router';

/**
 * Login and signup are for guests only.
 * Stage 3 (Firebase Auth): redirect signed-in users to /dashboard.
 */
export default function GuestOnlyRoute() {
  return <Outlet />;
}
