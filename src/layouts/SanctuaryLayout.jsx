import { Suspense } from 'react';
import { NavLink, Outlet } from 'react-router';
import PageLoader from '../components/ui/PageLoader.jsx';
import LiveDayButton from '../components/sanctuary/LiveDayButton.jsx';
import { useSanctuary } from '../hooks/useSanctuary.js';

const LINKS = [
  { to: '/dashboard', label: 'Дашборд' },
  { to: '/enclosures', label: 'Вольеры' },
  { to: '/profile', label: 'Профиль' },
];

const coinsFormat = new Intl.NumberFormat('ru');

export default function SanctuaryLayout() {
  const { profile, costs } = useSanctuary();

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
        <div className="sanctuary-stats" aria-label="Состояние заповедника">
          <span className="pill">День {profile?.day ?? '—'}</span>
          <span className="pill pill-gold" title={`Расходы: ${costs.total} монет в день`}>
            {profile ? coinsFormat.format(profile.coins) : '—'} монет
          </span>
          <LiveDayButton className="btn btn-primary btn-small" />
        </div>
      </div>
      <Suspense fallback={<PageLoader />}>
        <Outlet />
      </Suspense>
    </div>
  );
}
