import { Navigate, Outlet, useLocation } from 'react-router';
import PageLoader from '../components/ui/PageLoader.jsx';
import { useAuth } from '../hooks/useAuth.js';

/**
 * Sanctuary pages are for signed-in users only.
 * While Firebase is still restoring the session we wait instead of redirecting,
 * otherwise a reload would briefly send a signed-in user to the login page.
 *
 * This only protects the UI. The data itself is protected by Firestore security
 * rules (firestore.rules): one user can never read another user's documents.
 */
export default function ProtectedRoute() {
  const { status } = useAuth();
  const location = useLocation();

  if (status === 'loading') return <PageLoader label="Проверяем вход…" />;

  if (status === 'guest') {
    const redirect = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/login?redirect=${redirect}`} replace />;
  }

  return <Outlet />;
}
