import { Link } from 'react-router';
import FavoritesList from '../components/favorites/FavoritesList.jsx';
import ResidentHistory from '../components/residents/ResidentHistory.jsx';
import JournalList from '../components/sanctuary/JournalList.jsx';
import ErrorState from '../components/ui/ErrorState.jsx';
import PageLoader from '../components/ui/PageLoader.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { useFavorites } from '../hooks/useFavorites.js';
import { useSanctuary } from '../hooks/useSanctuary.js';

const dateFormat = new Intl.DateTimeFormat('ru', { day: 'numeric', month: 'long', year: 'numeric' });
const coinsFormat = new Intl.NumberFormat('ru');

export default function ProfilePage() {
  const { user } = useAuth();
  const { status, error, profile, enclosures, residents, activeResidents, journal } = useSanctuary();
  const { count: favoritesCount } = useFavorites();

  const stats = profile?.stats ?? {};
  const summary = [
    ['День', profile?.day ?? '—'],
    ['Монеты', profile ? coinsFormat.format(profile.coins) : '—'],
    ['Вольеры', enclosures.length],
    ['Живут сейчас', activeResidents.length],
    ['Заселено всего', stats.totalSettled ?? 0],
    ['Сбежало', stats.totalEscaped ?? 0],
    ['Выпущено', stats.totalReleased ?? 0],
    ['В избранном', favoritesCount],
  ];

  return (
    <>
      <title>Профиль — MythKeeper</title>
      <h1>Профиль</h1>

      <section className="card profile-card" aria-labelledby="account-title">
        <span className="user-avatar user-avatar-lg" aria-hidden="true">
          {(user.displayName || user.email).charAt(0).toUpperCase()}
        </span>
        <div>
          <h2 id="account-title">{user.displayName || 'Хранитель'}</h2>
          <dl className="facts facts-single">
            <div className="fact"><dt>Email</dt><dd>{user.email}</dd></div>
            {user.createdAt && (
              <div className="fact"><dt>Хранитель с</dt><dd>{dateFormat.format(user.createdAt)}</dd></div>
            )}
          </dl>
        </div>
      </section>

      {status === 'error' && <ErrorState title="Не удалось загрузить заповедник" message={error} />}
      {status !== 'ready' && status !== 'error' && <PageLoader label="Загружаем заповедник…" />}

      {status === 'ready' && (
        <>
          <section aria-labelledby="summary-title" className="profile-section">
            <h2 id="summary-title">Мой заповедник</h2>
            <dl className="stat-grid">
              {summary.map(([label, value]) => (
                <div key={label} className="stat-tile"><dt>{label}</dt><dd>{value}</dd></div>
              ))}
            </dl>
          </section>

          <div className="profile-columns">
            <section className="card" aria-labelledby="favorites-title">
              <div className="section-head">
                <h2 id="favorites-title">Избранное</h2>
                <Link to="/favorites">Все</Link>
              </div>
              <FavoritesList limit={5} />
            </section>

            <section className="card" aria-labelledby="journal-title">
              <h2 id="journal-title">Журнал дней</h2>
              <JournalList journal={journal} limit={10} />
            </section>
          </div>

          <section className="card profile-section" aria-labelledby="history-title">
            <h2 id="history-title">Жильцы: история</h2>
            <ResidentHistory residents={residents} enclosures={enclosures} />
          </section>
        </>
      )}
    </>
  );
}
