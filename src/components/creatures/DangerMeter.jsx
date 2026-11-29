import { DANGER_MAX } from '../../../shared/creatureSchema.js';

export default function DangerMeter({ level }) {
  return (
    <span className="danger-meter" role="img" aria-label={`Опасность ${level} из ${DANGER_MAX}`}>
      {Array.from({ length: DANGER_MAX }, (_, index) => (
        <span key={index} className={`danger-pip ${index < level ? `danger-on danger-${level}` : ''}`} />
      ))}
    </span>
  );
}
