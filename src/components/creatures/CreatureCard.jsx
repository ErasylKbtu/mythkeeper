import { Link } from 'react-router';
import { LABELS } from '../../../shared/creatureSchema.js';
import FavoriteButton from '../favorites/FavoriteButton.jsx';
import CreatureAvatar from './CreatureAvatar.jsx';
import DangerMeter from './DangerMeter.jsx';
import RarityBadge from './RarityBadge.jsx';

/** `returnSearch` is the catalog query, so the details page can link back to the same results. */
export default function CreatureCard({ creature, returnSearch = '' }) {
  return (
    <li className="creature-card">
      <Link
        to={`/creatures/${creature.id}`}
        state={{ returnSearch }}
        className="creature-card-link"
      >
        <CreatureAvatar creature={creature} />
        <div className="creature-card-body">
          <div className="creature-card-head">
            <h3>{creature.name}</h3>
            <RarityBadge rarity={creature.rarity} />
          </div>
          {creature.nameOriginal !== creature.name && (
            <p className="creature-original" lang="und">{creature.nameOriginal}</p>
          )}
          <p className="creature-meta">
            {LABELS.mythology[creature.mythology]} · {LABELS.type[creature.type]}
          </p>
          <p className="creature-meta">
            {creature.habitats.map((h) => LABELS.habitat[h]).join(', ')}
          </p>
          <DangerMeter level={creature.danger} />
        </div>
      </Link>
      {/* Outside the link: a button inside <a> is invalid HTML and confusing for screen readers. */}
      <FavoriteButton creature={creature} />
    </li>
  );
}

export function CreatureCardSkeleton() {
  return (
    <li className="creature-card skeleton-card" aria-hidden="true">
      <span className="avatar avatar-md skeleton" />
      <div className="creature-card-body">
        <span className="skeleton skeleton-line" style={{ width: '60%' }} />
        <span className="skeleton skeleton-line" style={{ width: '40%' }} />
        <span className="skeleton skeleton-line" style={{ width: '75%' }} />
      </div>
    </li>
  );
}
