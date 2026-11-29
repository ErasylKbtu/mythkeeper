import { useMemo } from 'react';
import { Link } from 'react-router';
import { LABELS } from '../../../shared/creatureSchema.js';
import { calcComfort } from '../../domain/comfort.js';
import HappinessBar from '../enclosures/HappinessBar.jsx';

/**
 * One resident in an enclosure: happiness now, comfort (where happiness is heading)
 * and the actions. `neighbors` are the other residents' creature snapshots.
 */
export default function ResidentRow({ resident, enclosure, neighbors, onAction }) {
  const comfort = useMemo(
    () => calcComfort(resident.creature, enclosure, neighbors),
    [resident.creature, enclosure, neighbors],
  );
  const name = resident.nickname || resident.creature.name;
  const trend = comfort.score > resident.happiness ? 'up' : comfort.score < resident.happiness ? 'down' : 'flat';
  const trendText = { up: 'растёт', down: 'падает', flat: 'стабильно' }[trend];
  const reasons = comfort.factors.map((f) => `${f.label} ${f.delta > 0 ? '+' : ''}${f.delta}`).join(', ');

  return (
    <li className="resident-row">
      <div>
        <Link to={`/creatures/${resident.creatureId}`} className="resident-name">{name}</Link>
        {resident.nickname && <span className="muted"> · {resident.creature.name}</span>}
        <p className="muted resident-meta">
          {LABELS.mythology[resident.creature.mythology]} · опасность {resident.creature.danger} · {resident.creature.spaceNeed} м²
        </p>
        <p className={`resident-comfort trend-${trend}`} title={reasons}>
          Комфорт {comfort.score} — счастье {trendText}
        </p>
      </div>
      <div className="resident-side">
        <HappinessBar value={resident.happiness} label={`Счастье: ${name}`} />
        <div className="resident-actions">
          <button type="button" className="link-button" onClick={() => onAction('rename', resident)}>Кличка</button>
          <button type="button" className="link-button" onClick={() => onAction('move', resident)}>Переселить</button>
          <button type="button" className="link-button link-danger" onClick={() => onAction('release', resident)}>Выпустить</button>
        </div>
      </div>
    </li>
  );
}
