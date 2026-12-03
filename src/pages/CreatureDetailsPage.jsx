import { useEffect } from 'react';
import { Link, useLocation, useParams } from 'react-router';
import OfflineCopyNotice from '../components/creatures/OfflineCopyNotice.jsx';
import { useOnlineStatus } from '../hooks/useOnlineStatus.js';
import { LABELS } from '../../shared/creatureSchema.js';
import CreatureAvatar from '../components/creatures/CreatureAvatar.jsx';
import DangerMeter from '../components/creatures/DangerMeter.jsx';
import RarityBadge from '../components/creatures/RarityBadge.jsx';
import SettlePanel from '../components/sanctuary/SettlePanel.jsx';
import FavoriteButton from '../components/favorites/FavoriteButton.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import ErrorState from '../components/ui/ErrorState.jsx';
import PageLoader from '../components/ui/PageLoader.jsx';
import { useCreature } from '../hooks/useCreatures.js';
import OfflinePage from './OfflinePage.jsx';
import '../styles/catalog.css';

function formatTemperature(value) {
  return `${value > 0 ? '+' : ''}${value} °C`;
}

export default function CreatureDetailsPage() {
  const { creatureId } = useParams();
  const location = useLocation();
  const { data: creature, error, loading, refetch } = useCreature(creatureId);
  const { isOnline } = useOnlineStatus();

  // Showing the offline copy and the connection is back: ask the server again.
  useEffect(() => {
    if (isOnline && creature?.offlineCopy) refetch();
  }, [isOnline, creature, refetch]);

  // Back to the same catalog page and filters the user came from.
  const backTo = `/creatures${location.state?.returnSearch ?? ''}`;
  const backLink = <p><Link to={backTo}>← К бестиарию</Link></p>;

  const isCurrent = creature && String(creature.id) === creatureId;

  if (error?.isNotFound) {
    return (
      <div className="container narrow">
        <title>Существо не найдено — MythKeeper</title>
        {backLink}
        <EmptyState title="Существо не найдено" message={`В бестиарии нет существа с номером «${creatureId}».`}>
          <Link to="/creatures" className="btn btn-primary">Открыть бестиарий</Link>
        </EmptyState>
      </div>
    );
  }

  if (error?.isNetworkError) return <OfflinePage onRetry={refetch} />;

  if (error) {
    return (
      <div className="container narrow">
        {backLink}
        <ErrorState message={error.message} onRetry={refetch} />
      </div>
    );
  }

  if (loading || !isCurrent) return <PageLoader label="Открываем бестиарий…" />;

  const facts = [
    ['Мифология', LABELS.mythology[creature.mythology]],
    ['Тип', LABELS.type[creature.type]],
    ['Среда обитания', creature.habitats.map((h) => LABELS.habitat[h]).join(', ')],
    ['Рацион', LABELS.diet[creature.diet]],
    ['Темперамент', LABELS.temperament[creature.temperament]],
    ['Размер', LABELS.size[creature.size]],
    ['Опасность', <><DangerMeter level={creature.danger} /> {creature.danger} из 5</>],
    ['Редкость', LABELS.rarity[creature.rarity]],
    ['Активность', LABELS.activity[creature.activity]],
    ['Образ жизни', LABELS.social[creature.social]],
  ];

  return (
    <article className="container creature-details">
      <title>{`${creature.name} — MythKeeper`}</title>
      {backLink}
      {creature.offlineCopy && <OfflineCopyNotice savedAt={creature.offlineCopy.savedAt} />}

      <header className="details-header">
        <CreatureAvatar creature={creature} size="lg" />
        <div>
          <p className="eyebrow">{LABELS.mythology[creature.mythology]} мифология</p>
          <h1>{creature.name}</h1>
          {creature.nameOriginal !== creature.name && (
            <p className="creature-original details-original" lang="und">{creature.nameOriginal}</p>
          )}
          <div className="details-tags">
            <RarityBadge rarity={creature.rarity} />
            <span className="pill">{LABELS.type[creature.type]}</span>
            <span className="pill">{LABELS.diet[creature.diet]}</span>
            <FavoriteButton creature={creature} withLabel />
          </div>
        </div>
      </header>

      <div className="details-layout">
        <section className="card" aria-labelledby="about-title">
          <h2 id="about-title">О существе</h2>
          <p className="details-description">{creature.description}</p>
          <dl className="facts">
            {facts.map(([term, value]) => (
              <div key={term} className="fact">
                <dt>{term}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </section>

        <div className="details-side">
        <SettlePanel creature={creature} />
        <aside className="card" aria-labelledby="needs-title">
          <h2 id="needs-title">Требования к вольеру</h2>
          <dl className="facts facts-single">
            <div className="fact">
              <dt>Биом</dt>
              <dd>{creature.habitats.map((h) => LABELS.habitat[h]).join(' или ')}</dd>
            </div>
            <div className="fact">
              <dt>Уровень защиты</dt>
              <dd>не ниже {creature.danger}</dd>
            </div>
            <div className="fact">
              <dt>Площадь</dt>
              <dd>{creature.spaceNeed} м²</dd>
            </div>
            <div className="fact">
              <dt>Комфортная температура</dt>
              <dd>от {formatTemperature(creature.tempMin)} до {formatTemperature(creature.tempMax)}</dd>
            </div>
            <div className="fact">
              <dt>Корм</dt>
              <dd>{creature.feedCost} монет в день</dd>
            </div>
          </dl>
        </aside>
        </div>
      </div>
    </article>
  );
}
