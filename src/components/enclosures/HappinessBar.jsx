import { ESCAPE_THRESHOLD, HAPPY_THRESHOLD } from '../../domain/constants.js';

/** Resident happiness 0–100: green when happy, amber in between, red when it may escape. */
export default function HappinessBar({ value, label = 'Счастье' }) {
  const level = value >= HAPPY_THRESHOLD ? 'free' : value >= ESCAPE_THRESHOLD ? 'busy' : 'full';
  return (
    <div className="space-bar">
      <div className="meter" role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={value}>
        <span className={`meter-fill meter-${level}`} style={{ width: `${value}%` }} />
      </div>
      <span className="space-bar-label">{value}%</span>
    </div>
  );
}
