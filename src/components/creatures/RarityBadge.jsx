import { LABELS } from '../../../shared/creatureSchema.js';

export default function RarityBadge({ rarity }) {
  return <span className={`pill rarity-${rarity}`}>{LABELS.rarity[rarity]}</span>;
}
