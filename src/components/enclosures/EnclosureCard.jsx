import { Link } from 'react-router';
import { LABELS } from '../../../shared/creatureSchema.js';
import { upkeepCost } from '../../domain/economy.js';
import SpaceBar from './SpaceBar.jsx';

export default function EnclosureCard({ enclosure, residents = [] }) {
  return (
    <li className="enclosure-card">
      <Link to={`/enclosures/${enclosure.id}`} className="enclosure-card-link">
        <div className="enclosure-card-head">
          <span className={`biome-chip habitat-${enclosure.biome}`}>{LABELS.habitat[enclosure.biome]}</span>
          <span className="muted">Защита {enclosure.security}</span>
        </div>
        <h3>{enclosure.name}</h3>
        <SpaceBar used={enclosure.occupiedSpace ?? 0} total={enclosure.area} />
        <dl className="enclosure-stats">
          <div><dt>Жильцы</dt><dd>{residents.length}</dd></div>
          <div><dt>Температура</dt><dd>{enclosure.temperature > 0 ? '+' : ''}{enclosure.temperature} °C</dd></div>
          <div><dt>Содержание</dt><dd>{upkeepCost(enclosure)} / день</dd></div>
        </dl>
        {residents.length > 0 && (
          <p className="enclosure-residents">{residents.map((r) => r.nickname || r.creature.name).join(', ')}</p>
        )}
      </Link>
    </li>
  );
}
