import { Navigate, Outlet, useSearchParams } from 'react-router';
import PageLoader from '../components/ui/PageLoader.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { safeRedirect } from '../services/authValidation.js';

/**
 * Login and sign-up are for guests. A signed-in user (also right after a successful
 * login) is sent to ?redirect — only same-site paths are accepted — or to the dashboard.
 */
export default function GuestOnlyRoute() {
  const { status } = useAuth();
  const [searchParams] = useSearchParams();

  if (status === 'loading') return <PageLoader label="Проверяем вход…" />;
  if (status === 'authenticated') return <Navigate to={safeRedirect(searchParams.get('redirect'))} replace />;

  return <Outlet />;
}
