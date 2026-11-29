import { Link } from 'react-router';
import FavoritesList from '../components/favorites/FavoritesList.jsx';
import { useFavorites } from '../hooks/useFavorites.js';

/** Favorites for everyone: guests keep them in the browser, signed-in users in their account. */
export default function FavoritesPage() {
  const { isGuest, count } = useFavorites();

  return (
    <div className="container narrow">
      <title>Избранное — MythKeeper</title>
      <h1>Избранное{count > 0 && ` (${count})`}</h1>
      {isGuest && (
        <p className="form-info">
          Избранное сохранено только в этом браузере.{' '}
          <Link to="/signup?redirect=%2Ffavorites">Создайте заповедник</Link> или{' '}
          <Link to="/login?redirect=%2Ffavorites">войдите</Link> — список перенесётся в аккаунт
          и будет доступен на любом устройстве.
        </p>
      )}
      <FavoritesList />
    </div>
  );
}
