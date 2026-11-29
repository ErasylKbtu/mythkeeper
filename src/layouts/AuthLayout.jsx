import { Link, Outlet } from 'react-router';

export default function AuthLayout() {
  return (
    <div className="auth-layout container">
      <div className="card auth-card">
        <Outlet />
      </div>
      <p className="muted auth-back">
        <Link to="/creatures">Сначала посмотреть каталог существ</Link>
      </p>
    </div>
  );
}
