import { useState } from 'react';
import { Link, NavLink } from 'react-router';
import OnlineBadge from './OnlineBadge.jsx';

const PUBLIC_LINKS = [
  { to: '/creatures', label: 'Каталог' },
  { to: '/about', label: 'О проекте' },
];

const SANCTUARY_LINKS = [
  { to: '/dashboard', label: 'Дашборд' },
  { to: '/enclosures', label: 'Вольеры' },
  { to: '/profile', label: 'Профиль' },
];

export default function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = () => setMenuOpen(false);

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
          {[...PUBLIC_LINKS, ...SANCTUARY_LINKS].map((link) => (
            <NavLink key={link.to} to={link.to} className="nav-link" onClick={closeMenu}>
              {link.label}
            </NavLink>
          ))}
          <div className="nav-actions">
            <OnlineBadge />
            {/* Stage 3: show the user name and a logout button when signed in. */}
            <Link to="/login" className="btn btn-ghost" onClick={closeMenu}>Войти</Link>
            <Link to="/signup" className="btn btn-primary" onClick={closeMenu}>Регистрация</Link>
          </div>
        </nav>
      </div>
    </header>
  );
}
