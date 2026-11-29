import { Link } from 'react-router';
import EnclosureCard from '../components/enclosures/EnclosureCard.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import ErrorState from '../components/ui/ErrorState.jsx';
import PageLoader from '../components/ui/PageLoader.jsx';
import { useSanctuary } from '../hooks/useSanctuary.js';

export default function EnclosuresPage() {
  const { status, error, enclosures, residentsByEnclosure, costs } = useSanctuary();

  if (status === 'error') return <ErrorState title="Не удалось загрузить заповедник" message={error} />;
  if (status !== 'ready') return <PageLoader label="Загружаем вольеры…" />;

  return (
    <>
      <title>Вольеры — MythKeeper</title>
      <div className="page-head">
        <div>
          <h1>Вольеры</h1>
          {enclosures.length > 0 && (
            <p className="muted page-subtitle">
              {enclosures.length} шт. · содержание {costs.upkeep} монет в день
            </p>
          )}
        </div>
        <Link to="/enclosures/new" className="btn btn-primary">Построить вольер</Link>
      </div>

      {enclosures.length === 0 ? (
        <EmptyState
          title="Постройте первый вольер"
          message="Выберите биом, площадь, температуру и уровень защиты — и можно заселять существ из бестиария."
        >
          <Link to="/enclosures/new" className="btn btn-primary">Построить вольер</Link>
        </EmptyState>
      ) : (
        <ul className="enclosure-grid">
          {enclosures.map((enclosure) => (
            <EnclosureCard key={enclosure.id} enclosure={enclosure} residents={residentsByEnclosure[enclosure.id]} />
          ))}
        </ul>
      )}
    </>
  );
}
