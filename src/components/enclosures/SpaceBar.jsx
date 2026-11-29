/** How much of an enclosure's area is taken by residents. */
export default function SpaceBar({ used, total }) {
  const percent = total > 0 ? Math.min(100, Math.round((used / total) * 100)) : 0;
  const level = percent >= 90 ? 'full' : percent >= 60 ? 'busy' : 'free';

  return (
    <div className="space-bar">
      <div
        className="meter"
        role="meter"
        aria-label="Занятая площадь"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={used}
        aria-valuetext={`${used} из ${total} м²`}
      >
        <span className={`meter-fill meter-${level}`} style={{ width: `${percent}%` }} />
      </div>
      <span className="space-bar-label">{used} / {total} м²</span>
    </div>
  );
}
