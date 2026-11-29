import { DANGER_MAX, DANGER_MIN, FILTER_FIELDS, LABELS } from '../../../shared/creatureSchema.js';

const GROUP_TITLES = {
  mythology: 'Мифология',
  type: 'Тип',
  habitat: 'Среда обитания',
  diet: 'Рацион',
  size: 'Размер',
  rarity: 'Редкость',
  activity: 'Активность',
};

const DANGER_LEVELS = Array.from({ length: DANGER_MAX - DANGER_MIN + 1 }, (_, i) => DANGER_MIN + i);

/**
 * All catalog filters. Chips inside one group are combined with OR, groups with AND
 * (the same rule as the API). `counts` comes from /api/meta and may still be loading.
 */
export default function FilterPanel({ query, counts, activeCount, onToggle, onDangerChange, onReset }) {
  return (
    <div className="filter-panel">
      <div className="filter-panel-head">
        <h2 className="filter-title">Фильтры{activeCount > 0 && ` (${activeCount})`}</h2>
        {activeCount > 0 && (
          <button type="button" className="link-button" onClick={onReset}>Сбросить</button>
        )}
      </div>

      {Object.entries(FILTER_FIELDS).map(([field, values]) => (
        <fieldset key={field} className="filter-group">
          <legend>{GROUP_TITLES[field]}</legend>
          <div className="chips">
            {values.map((value) => {
              const selected = query.filters[field]?.includes(value) ?? false;
              const count = counts?.[field]?.[value];
              return (
                <button
                  key={value}
                  type="button"
                  className={`chip ${selected ? 'chip-selected' : ''}`}
                  aria-pressed={selected}
                  onClick={() => onToggle(field, value)}
                >
                  {LABELS[field][value]}
                  {count !== undefined && <span className="chip-count">{count}</span>}
                </button>
              );
            })}
          </div>
        </fieldset>
      ))}

      <fieldset className="filter-group">
        <legend>Опасность</legend>
        <div className="danger-range">
          <label>
            от
            <select
              value={query.dangerMin}
              onChange={(event) => onDangerChange(Number(event.target.value), query.dangerMax)}
            >
              {DANGER_LEVELS.filter((level) => level <= query.dangerMax).map((level) => (
                <option key={level} value={level}>{level}</option>
              ))}
            </select>
          </label>
          <label>
            до
            <select
              value={query.dangerMax}
              onChange={(event) => onDangerChange(query.dangerMin, Number(event.target.value))}
            >
              {DANGER_LEVELS.filter((level) => level >= query.dangerMin).map((level) => (
                <option key={level} value={level}>{level}</option>
              ))}
            </select>
          </label>
        </div>
      </fieldset>
    </div>
  );
}
