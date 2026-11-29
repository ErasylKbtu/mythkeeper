import { useCallback, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { LABELS } from '../../shared/creatureSchema.js';
import { SECURITY_LABELS } from '../components/enclosures/EnclosureForm.jsx';
import SpaceBar from '../components/enclosures/SpaceBar.jsx';
import { MoveDialog, ReleaseDialog, RenameDialog } from '../components/residents/ResidentDialogs.jsx';
import ResidentRow from '../components/residents/ResidentRow.jsx';
import ConfirmDialog from '../components/ui/ConfirmDialog.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import ErrorState from '../components/ui/ErrorState.jsx';
import PageLoader from '../components/ui/PageLoader.jsx';
import { upkeepCost } from '../domain/economy.js';
import { useSanctuary } from '../hooks/useSanctuary.js';

const NO_RESIDENTS = [];

export default function EnclosureDetailsPage() {
  const { enclosureId } = useParams();
  const navigate = useNavigate();
  const {
    status, error, enclosures, activeResidents, residentsByEnclosure, removeEnclosure, rename, move, release,
  } = useSanctuary();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState(null);
  const [action, setAction] = useState(null); // { type: 'rename' | 'move' | 'release', resident }
  const closeAction = useCallback(() => setAction(null), []);

  const enclosure = enclosures.find((e) => e.id === enclosureId);
  const residents = residentsByEnclosure[enclosureId] ?? NO_RESIDENTS;

  // Each resident's neighbours (the other creatures here), for the comfort calculation.
  const neighborsById = useMemo(() => Object.fromEntries(residents.map((resident) => [
    resident.id,
    residents.filter((other) => other.id !== resident.id).map((other) => other.creature),
  ])), [residents]);

  if (status === 'error') return <ErrorState title="Не удалось загрузить заповедник" message={error} />;
  // While deleting, the live update removes the enclosure before we navigate away: keep a loader.
  if (status !== 'ready' || (deleting && !enclosure)) return <PageLoader />;

  if (!enclosure) {
    return (
      <EmptyState title="Вольер не найден" message="Возможно, его уже снесли.">
        <Link to="/enclosures" className="btn btn-primary">Ко всем вольерам</Link>
      </EmptyState>
    );
  }

  const handleDelete = async () => {
    setDeleting(true);
    setDeleteError(null);
    try {
      await removeEnclosure(enclosure);
      navigate('/enclosures', { replace: true });
    } catch (message) {
      setDeleteError(String(message));
      setDeleting(false);
    }
  };

  // Catalog link with filters that match this enclosure: same biome, not too dangerous.
  const findResidents = `/creatures?habitat=${enclosure.biome}&dangerMax=${enclosure.security}`;

  return (
    <>
      <title>{`${enclosure.name} — MythKeeper`}</title>
      <p><Link to="/enclosures">← Все вольеры</Link></p>

      <div className="page-head">
        <div>
          <span className={`biome-chip habitat-${enclosure.biome}`}>{LABELS.habitat[enclosure.biome]}</span>
          <h1>{enclosure.name}</h1>
        </div>
        <div className="page-actions">
          <Link to={`/enclosures/${enclosure.id}/edit`} className="btn btn-ghost">Изменить</Link>
          <button type="button" className="btn btn-danger-ghost" onClick={() => setConfirmOpen(true)}>Снести</button>
        </div>
      </div>

      <div className="details-layout">
        <section className="card" aria-labelledby="residents-title">
          <h2 id="residents-title">Жильцы ({residents.length})</h2>
          {residents.length === 0 ? (
            <EmptyState title="Пока никто не живёт" message="Найдите в бестиарии существ, которым подойдёт этот вольер.">
              <Link to={findResidents} className="btn btn-primary">Подобрать жильцов</Link>
            </EmptyState>
          ) : (
            <ul className="resident-list">
              {residents.map((resident) => (
                <ResidentRow
                  key={resident.id}
                  resident={resident}
                  enclosure={enclosure}
                  neighbors={neighborsById[resident.id]}
                  onAction={(type, target) => setAction({ type, resident: target })}
                />
              ))}
            </ul>
          )}
        </section>

        <aside className="card" aria-labelledby="enclosure-info-title">
          <h2 id="enclosure-info-title">Параметры</h2>
          <SpaceBar used={enclosure.occupiedSpace ?? 0} total={enclosure.area} />
          <dl className="facts facts-single">
            <div className="fact"><dt>Температура</dt><dd>{enclosure.temperature > 0 ? '+' : ''}{enclosure.temperature} °C</dd></div>
            <div className="fact"><dt>Защита</dt><dd>{SECURITY_LABELS[enclosure.security]}</dd></div>
            <div className="fact"><dt>Содержание</dt><dd>{upkeepCost(enclosure)} монет в день</dd></div>
            {enclosure.notes && <div className="fact"><dt>Заметки</dt><dd>{enclosure.notes}</dd></div>}
          </dl>
        </aside>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title={`Снести «${enclosure.name}»?`}
        confirmLabel={residents.length > 0 ? 'Выпустить и снести' : 'Снести'}
        danger
        pending={deleting}
        onConfirm={handleDelete}
        onCancel={() => { setConfirmOpen(false); setDeleteError(null); }}
      >
        {residents.length > 0 ? (
          <p>
            В вольере живут: {residents.map((r) => r.nickname || r.creature.name).join(', ')}.
            Они будут выпущены на волю. Деньги за заселение не возвращаются.
          </p>
        ) : (
          <p>Вольер пуст. Это действие нельзя отменить.</p>
        )}
        {deleteError && <p className="form-alert" role="alert">{deleteError}</p>}
      </ConfirmDialog>

      {action?.type === 'rename' && (
        <RenameDialog resident={action.resident} onRename={rename} onClose={closeAction} />
      )}
      {action?.type === 'move' && (
        <MoveDialog
          resident={action.resident}
          enclosures={enclosures}
          residents={activeResidents}
          onMove={move}
          onClose={closeAction}
        />
      )}
      {action?.type === 'release' && (
        <ReleaseDialog resident={action.resident} onRelease={release} onClose={closeAction} />
      )}
    </>
  );
}
