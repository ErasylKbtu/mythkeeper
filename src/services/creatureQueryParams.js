import {
  DANGER_MAX,
  DANGER_MIN,
  DEFAULT_PAGE_SIZE,
  FILTER_FIELDS,
  PAGE_SIZES,
  SORT_FIELDS,
  SORT_ORDERS,
} from '../../shared/creatureSchema.js';

/**
 * Converts between the catalog URL (?q=&mythology=…) and a query object.
 *
 * The URL is the single source of truth for the catalog. Reading is forgiving —
 * a hand-edited URL with an unknown value just drops that value instead of failing.
 * Writing is normalized (fixed key order, sorted values, defaults left out), so the
 * same search always produces the same string. That string is also the cache key
 * and the API query string, which is how unchanged searches avoid new requests.
 */

export const DEFAULT_QUERY = Object.freeze({
  q: '',
  filters: Object.freeze({}),
  dangerMin: DANGER_MIN,
  dangerMax: DANGER_MAX,
  sort: 'name',
  order: 'asc',
  page: 1,
  limit: DEFAULT_PAGE_SIZE,
});

const MAX_SEARCH_LENGTH = 100;

function readInt(params, key, min, max, fallback) {
  const raw = params.get(key);
  if (raw === null || !/^\d+$/.test(raw.trim())) return fallback;
  const value = Number(raw);
  return value >= min && value <= max ? value : fallback;
}

/** @param {URLSearchParams} params */
export function readCreatureQuery(params) {
  const filters = {};
  for (const [field, allowed] of Object.entries(FILTER_FIELDS)) {
    const requested = (params.get(field) ?? '').split(',').map((v) => v.trim());
    // Keep the schema's order so "kazakh,japanese" and "japanese,kazakh" are the same query.
    const values = allowed.filter((value) => requested.includes(value));
    if (values.length > 0) filters[field] = values;
  }

  let dangerMin = readInt(params, 'dangerMin', DANGER_MIN, DANGER_MAX, DANGER_MIN);
  let dangerMax = readInt(params, 'dangerMax', DANGER_MIN, DANGER_MAX, DANGER_MAX);
  if (dangerMin > dangerMax) [dangerMin, dangerMax] = [dangerMax, dangerMin];

  const sort = params.get('sort');
  const order = params.get('order');
  const limit = readInt(params, 'limit', 1, 1000, DEFAULT_PAGE_SIZE);

  return {
    q: (params.get('q') ?? '').trim().slice(0, MAX_SEARCH_LENGTH),
    filters,
    dangerMin,
    dangerMax,
    sort: SORT_FIELDS.includes(sort) ? sort : DEFAULT_QUERY.sort,
    order: SORT_ORDERS.includes(order) ? order : DEFAULT_QUERY.order,
    page: readInt(params, 'page', 1, 10_000, 1),
    limit: PAGE_SIZES.includes(limit) ? limit : DEFAULT_PAGE_SIZE,
  };
}

/** Query object → normalized URLSearchParams (defaults are left out). */
export function toSearchParams(query) {
  const params = new URLSearchParams();
  if (query.q) params.set('q', query.q);
  for (const [field, allowed] of Object.entries(FILTER_FIELDS)) {
    const values = allowed.filter((value) => query.filters[field]?.includes(value));
    if (values.length > 0) params.set(field, values.join(','));
  }
  if (query.dangerMin !== DANGER_MIN) params.set('dangerMin', String(query.dangerMin));
  if (query.dangerMax !== DANGER_MAX) params.set('dangerMax', String(query.dangerMax));
  if (query.sort !== DEFAULT_QUERY.sort) params.set('sort', query.sort);
  if (query.order !== DEFAULT_QUERY.order) params.set('order', query.order);
  if (query.page !== 1) params.set('page', String(query.page));
  if (query.limit !== DEFAULT_PAGE_SIZE) params.set('limit', String(query.limit));
  return params;
}

export function toQueryString(query) {
  return toSearchParams(query).toString();
}

/** Number of active filter values, for the «Фильтры (3)» label. Search and sort are not filters. */
export function countActiveFilters(query) {
  const values = Object.values(query.filters).reduce((sum, list) => sum + list.length, 0);
  const dangerChanged = query.dangerMin !== DANGER_MIN || query.dangerMax !== DANGER_MAX;
  return values + (dangerChanged ? 1 : 0);
}
