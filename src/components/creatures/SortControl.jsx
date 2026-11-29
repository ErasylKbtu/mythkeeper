import { PAGE_SIZES, SORT_FIELDS, SORT_LABELS } from '../../../shared/creatureSchema.js';

export default function SortControl({ sort, order, limit, onSortChange, onOrderChange, onLimitChange }) {
  return (
    <div className="sort-control">
      <label>
        <span className="visually-hidden">Сортировка</span>
        <select value={sort} onChange={(event) => onSortChange(event.target.value)}>
          {SORT_FIELDS.map((field) => (
            <option key={field} value={field}>{SORT_LABELS[field]}</option>
          ))}
        </select>
      </label>
      <button
        type="button"
        className="btn btn-ghost order-toggle"
        onClick={() => onOrderChange(order === 'asc' ? 'desc' : 'asc')}
        aria-label={order === 'asc' ? 'По возрастанию. Переключить на убывание' : 'По убыванию. Переключить на возрастание'}
        title={order === 'asc' ? 'По возрастанию' : 'По убыванию'}
      >
        {order === 'asc' ? '↑' : '↓'}
      </button>
      <label>
        <span className="visually-hidden">Сколько показывать на странице</span>
        <select value={limit} onChange={(event) => onLimitChange(Number(event.target.value))}>
          {PAGE_SIZES.map((size) => (
            <option key={size} value={size}>по {size}</option>
          ))}
        </select>
      </label>
    </div>
  );
}
