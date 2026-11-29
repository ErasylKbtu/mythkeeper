import { useMemo, useState } from 'react';
import { checkCompatibility } from '../../domain/compatibility.js';
import CompatibilityReport from '../sanctuary/CompatibilityReport.jsx';
import ConfirmDialog from '../ui/ConfirmDialog.jsx';
import Modal from '../ui/Modal.jsx';

/** Runs an async action with pending / error state; closes the dialog on success. */
function useAction(onDone) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(null);
  const run = async (action) => {
    setPending(true);
    setError(null);
    try {
      await action();
      onDone();
    } catch (message) {
      setError(String(message));
    } finally {
      setPending(false);
    }
  };
  return { pending, error, run };
}

export function RenameDialog({ resident, onRename, onClose }) {
  const [nickname, setNickname] = useState(resident.nickname ?? '');
  const { pending, error, run } = useAction(onClose);

  const submit = (event) => {
    event.preventDefault();
    run(() => onRename(resident, nickname));
  };

  return (
    <Modal open title={`Кличка для: ${resident.creature.name}`} onClose={onClose} locked={pending}>
      <form className="form" onSubmit={submit}>
        <div className="field">
          <label htmlFor="resident-nickname">Кличка</label>
          <input
            id="resident-nickname"
            value={nickname}
            maxLength={30}
            placeholder={resident.creature.name}
            onChange={(event) => setNickname(event.target.value)}
          />
          <p className="field-hint">До 30 символов. Оставьте пустым, чтобы убрать кличку.</p>
        </div>
        {error && <p className="form-alert" role="alert">{error}</p>}
        <div className="modal-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose} disabled={pending}>Отмена</button>
          <button type="submit" className="btn btn-primary" disabled={pending}>{pending ? 'Сохраняем…' : 'Сохранить'}</button>
        </div>
      </form>
    </Modal>
  );
}

export function MoveDialog({ resident, enclosures, residents, onMove, onClose }) {
  const targets = useMemo(() => {
    const others = residents.filter((r) => r.id !== resident.id);
    const creature = { ...resident.creature, id: resident.creatureId };
    return enclosures
      .filter((e) => e.id !== resident.enclosureId)
      .map((enclosure) => {
        const report = checkCompatibility(creature, enclosure, { residents: others, coins: Number.MAX_SAFE_INTEGER });
        // Moving is free and the creature already lives here: ignore the fee and legendary rules.
        const errors = report.errors.filter((e) => e.code !== 'coins' && e.code !== 'legendary-duplicate');
        return { enclosure, report: { ...report, errors, canSettle: errors.length === 0 } };
      });
  }, [enclosures, residents, resident]);

  const [targetId, setTargetId] = useState(() => targets.find((t) => t.report.canSettle)?.enclosure.id ?? targets[0]?.enclosure.id);
  const { pending, error, run } = useAction(onClose);
  const target = targets.find((t) => t.enclosure.id === targetId);
  const name = resident.nickname || resident.creature.name;

  return (
    <Modal
      open
      title={`Переселить: ${name}`}
      onClose={onClose}
      locked={pending}
      footer={(
        <>
          <button type="button" className="btn btn-ghost" onClick={onClose} disabled={pending}>Отмена</button>
          <button
            type="button"
            className="btn btn-primary"
            disabled={pending || !target?.report.canSettle}
            onClick={() => run(() => onMove(resident, target.enclosure))}
          >
            {pending ? 'Переселяем…' : 'Переселить'}
          </button>
        </>
      )}
    >
      {targets.length === 0 ? (
        <p className="muted">Других вольеров нет. Постройте ещё один, чтобы переселять жильцов.</p>
      ) : (
        <>
          <div className="field">
            <label htmlFor="move-target">Новый вольер</label>
            <select id="move-target" value={targetId} onChange={(event) => setTargetId(event.target.value)}>
              {targets.map(({ enclosure, report }) => (
                <option key={enclosure.id} value={enclosure.id}>
                  {enclosure.name} — {report.canSettle ? `комфорт ${report.predictedComfort}` : 'не подходит'}
                </option>
              ))}
            </select>
          </div>
          {target && <CompatibilityReport report={target.report} />}
          <p className="field-hint">Переселение бесплатное. Счастье начнёт меняться со следующего дня.</p>
        </>
      )}
      {error && <p className="form-alert" role="alert">{error}</p>}
    </Modal>
  );
}

export function ReleaseDialog({ resident, onRelease, onClose }) {
  const { pending, error, run } = useAction(onClose);
  const name = resident.nickname || resident.creature.name;
  return (
    <ConfirmDialog
      open
      title={`Выпустить ${name}?`}
      confirmLabel="Выпустить"
      danger
      pending={pending}
      onConfirm={() => run(() => onRelease(resident))}
      onCancel={onClose}
    >
      <p>Существо уйдёт на волю и освободит {resident.creature.spaceNeed} м². Деньги за заселение не возвращаются.</p>
      {error && <p className="form-alert" role="alert">{error}</p>}
    </ConfirmDialog>
  );
}
