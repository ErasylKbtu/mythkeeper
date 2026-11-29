import { Suspense } from 'react';
import { NavLink, Outlet } from 'react-router';
import PageLoader from '../components/ui/PageLoader.jsx';

const LINKS = [
  { to: '/dashboard', label: 'Дашборд' },
  { to: '/enclosures', label: 'Вольеры' },
  { to: '/profile', label: 'Профиль' },
];

export default function SanctuaryLayout() {
  return (
    <div className="container sanctuary-layout">
      <div className="sanctuary-bar">
        <nav className="subnav" aria-label="Заповедник">
          {LINKS.map((link) => (
            <NavLink key={link.to} to={link.to} className="subnav-link">
              {link.label}
            </NavLink>
          ))}
        </nav>
        {/* Stage 4: real budget and day from the sanctuary state. */}
        <div className="sanctuary-stats" aria-label="Состояние заповедника">
          <span className="pill">День —</span>
          <span className="pill pill-gold">Монеты —</span>
        </div>
      </div>
      <Suspense fallback={<PageLoader />}>
        <Outlet />
      </Suspense>
    </div>
  );
}
