import { Link } from 'react-router';

/**
 * Horizontal bar breakdown. Each row is interactive:
 *  - `to`      → a link to the matching records (catalog filter, enclosure page);
 *  - `onClick` → a toggle that filters something on the same page (`selected` marks it).
 *
 * @param items [{ key, label, value, percent, display?, hint?, tone?, to?, onClick?, selected? }]
 *   percent: bar length 0–100; tone: 'free' | 'busy' | 'full' for status colours (default: main colour)
 */
export default function BarList({ items, ariaLabel }) {
  return (
    <ul className="bar-list" aria-label={ariaLabel}>
      {items.map((item) => {
        const content = (
          <>
            <span className="bar-label">
              {item.label}
              {item.hint && <span className="bar-hint">{item.hint}</span>}
            </span>
            <span className="bar-track" aria-hidden="true">
              <span className={`bar-fill ${item.tone ? `meter-${item.tone}` : ''}`} style={{ width: `${Math.max(item.percent, item.value > 0 ? 2 : 0)}%` }} />
            </span>
            <span className="bar-value">{item.display ?? item.value}</span>
          </>
        );

        return (
          <li key={item.key}>
            {item.to ? (
              <Link to={item.to} className="bar-row">{content}</Link>
            ) : (
              <button
                type="button"
                className={`bar-row ${item.selected ? 'bar-selected' : ''}`}
                aria-pressed={item.selected}
                onClick={item.onClick}
              >
                {content}
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
}
