import { Outlet } from 'react-router';

/**
 * Guards the sanctuary pages.
 * Stage 3 (Firebase Auth): show a loader while auth is resolving and redirect
 * guests to /login?redirect=<current path>. Until then every page is reachable.
 */
export default function ProtectedRoute() {
  return <Outlet />;
}
