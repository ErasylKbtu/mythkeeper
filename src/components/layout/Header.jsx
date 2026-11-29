import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router';
import OnlineBadge from './OnlineBadge.jsx';
import { useAuth } from '../../hooks/useAuth.js';
import { useFavorites } from '../../hooks/useFavorites.js';
import { useInstallPrompt } from '../../hooks/useInstallPrompt.js';

const PUBLIC_LINKS = [
  { to: '/creatures', label: 'Бестиарий' },
  { to: '/about', label: 'О проекте' },
];

const SANCTUARY_LINKS = [
  { to: '/dashboard', label: 'Дашборд' },
  { to: '/enclosures', label: 'Вольеры' },
];

export default function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = () => setMenuOpen(false);
  const { canInstall, install } = useInstallPrompt();
  const { user, isAuthenticated, isLoading, signOut, pending } = useAuth();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    closeMenu();
    try {
      await signOut();
      navigate('/');
    } catch {
      // The error is kept in the auth state; nothing else to do here.
    }
  };

  const { count: favoritesCount } = useFavorites();
  const favoritesLink = { to: '/favorites', label: favoritesCount > 0 ? `Избранное (${favoritesCount})` : 'Избранное' };
  const links = isAuthenticated
    ? [...PUBLIC_LINKS, favoritesLink, ...SANCTUARY_LINKS]
    : [...PUBLIC_LINKS, favoritesLink];

  return (
    <header className="header">
      <div className="container header-inner">
        <Link to="/" className="logo" onClick={closeMenu}>
          <img src="/favicon.svg" alt="" width="32" height="32" />
          <span>MythKeeper</span>
        </Link>

        <button
          type="button"
          className="menu-toggle"
          aria-expanded={menuOpen}
          aria-controls="main-nav"
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? 'Закрыть' : 'Меню'}
        </button>

        <nav id="main-nav" className={`nav ${menuOpen ? 'nav-open' : ''}`} aria-label="Основная навигация">
          {links.map((link) => (
            <NavLink key={link.to} to={link.to} className="nav-link" onClick={closeMenu}>
              {link.label}
            </NavLink>
          ))}
          <div className="nav-actions">
            <OnlineBadge />
            {canInstall && (
              <button type="button" className="btn btn-ghost" onClick={install}>Установить</button>
            )}
            {isAuthenticated && (
              <>
                <NavLink to="/profile" className="user-chip" onClick={closeMenu} title={user.email}>
                  <span className="user-avatar" aria-hidden="true">{(user.displayName || user.email).charAt(0).toUpperCase()}</span>
                  <span className="user-name">{user.displayName || user.email}</span>
                </NavLink>
                <button type="button" className="btn btn-ghost" onClick={handleSignOut} disabled={pending}>
                  Выйти
                </button>
              </>
            )}
            {!isAuthenticated && !isLoading && (
              <>
                <Link to="/login" className="btn btn-ghost" onClick={closeMenu}>Войти</Link>
                <Link to="/signup" className="btn btn-primary" onClick={closeMenu}>Регистрация</Link>
              </>
            )}
          </div>
        </nav>
      </div>
    </header>
  );
}
