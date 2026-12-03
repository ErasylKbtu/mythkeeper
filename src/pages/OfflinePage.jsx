import { useCallback } from 'react';
import { Link } from 'react-router';
import { LABELS } from '../../shared/creatureSchema.js';
import { useFetch } from '../hooks/useFetch.js';
import { useOnlineStatus } from '../hooks/useOnlineStatus.js';
import { getCreaturesAvailableOffline } from '../services/offlineCache.js';
import { getOfflineBestiaryInfo } from '../services/offlineBestiary.js';

const dateFormat = new Intl.DateTimeFormat('ru', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });

/**
 * Dedicated offline page. Shown at /offline and in place of any page whose data
 * could not be loaded because there is no connection (then `onRetry` is passed).
 * Tells what still works: the saved copy of the whole bestiary, or — before it is
 * downloaded — the creature pages the Service Worker has cached.
 */
export default function OfflinePage({ onRetry }) {
  const { isOnline } = useOnlineStatus();
  const fetchSaved = useCallback(async () => ({
    bestiary: await getOfflineBestiaryInfo(),
    pages: await getCreaturesAvailableOffline(),
  }), []);
  const { data: saved } = useFetch(fetchSaved);

  return (
    <div className="container narrow offline-page">
      <title>Нет подключения — MythKeeper</title>
      <p className="big-code" aria-hidden="true">⌁</p>
      <h1>{isOnline ? 'Сервер не отвечает' : 'Нет подключения'}</h1>
      <p>
        {isOnline
          ? 'Не удалось связаться с сервером. Попробуйте ещё раз через минуту.'
          : 'Эта страница ещё не сохранена для офлайн-режима. Когда интернет вернётся, она загрузится сама.'}
      </p>
      <div className="hero-actions offline-actions">
        {onRetry && <button type="button" className="btn btn-primary" onClick={onRetry}>Попробовать снова</button>}
        <Link to="/" className="btn btn-ghost">На главную</Link>
      </div>

      <section className="card offline-saved" aria-labelledby="saved-title">
        <h2 id="saved-title">Доступно без интернета</h2>
        {saved?.bestiary ? (
          <p>
            <Link to="/creatures">Весь бестиарий — {saved.bestiary.count} существ</Link>
            <span className="muted"> · сохранён {dateFormat.format(saved.bestiary.savedAt)}. Поиск и фильтры работают.</span>
          </p>
        ) : saved?.pages?.length > 0 ? (
          <ul>
            {saved.pages.map((creature) => (
              <li key={creature.id}>
                <Link to={`/creatures/${creature.id}`}>{creature.name}</Link>
                <span className="muted"> · {LABELS.mythology[creature.mythology]}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted">
            Пока ничего. Бестиарий сохраняется в браузер автоматически при первом заходе на сайт с интернетом.
          </p>
        )}
        <p className="muted">Главная, «О проекте», избранное и ваш заповедник тоже работают офлайн.</p>
      </section>
    </div>
  );
}
