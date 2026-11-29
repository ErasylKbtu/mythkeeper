import { useMemo } from 'react';
import { Link } from 'react-router';
import { LABELS } from '../../../shared/creatureSchema.js';

const STATUS_ORDER = { active: 0, escaped: 1, released: 2 };

/** Everyone who has ever lived in the sanctuary: still here, escaped or released. */
export default function ResidentHistory({ residents, enclosures }) {
  const enclosureNames = useMemo(() => Object.fromEntries(enclosures.map((e) => [e.id, e.name])), [enclosures]);
  const sorted = useMemo(
    () => [...residents].sort((a, b) => (STATUS_ORDER[a.status] - STATUS_ORDER[b.status])
      || ((b.settledDay ?? 0) - (a.settledDay ?? 0))),
    [residents],
  );

  if (sorted.length === 0) {
    return <p className="muted">Пока никто не заселён. Откройте существо в бестиарии и нажмите «Заселить».</p>;
  }

  return (
    <ul className="history-list">
      {sorted.map((resident) => {
        const name = resident.nickname || resident.creature.name;
        let status;
        if (resident.status === 'active') {
          status = (
            <span className="pill pill-success">
              живёт в <Link to={`/enclosures/${resident.enclosureId}`}>«{enclosureNames[resident.enclosureId] ?? 'вольере'}»</Link>
            </span>
          );
        } else if (resident.status === 'escaped') {
          status = <span className="pill pill-danger">сбежал(а) на день {resident.leftDay}</span>;
        } else {
          status = <span className="pill">выпущен(а) на день {resident.leftDay}</span>;
        }
        return (
          <li key={resident.id} className="history-item">
            <div>
              <Link to={`/creatures/${resident.creatureId}`} className="resident-name">{name}</Link>
              <span className="muted"> · {LABELS.mythology[resident.creature.mythology]} · заселён(а) на день {resident.settledDay}</span>
            </div>
            {status}
          </li>
        );
      })}
    </ul>
  );
}
