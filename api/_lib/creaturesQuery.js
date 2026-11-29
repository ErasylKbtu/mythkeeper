import {
  DANGER_MAX,
  DANGER_MIN,
  DEFAULT_PAGE_SIZE,
  FILTER_FIELDS,
  PAGE_SIZES,
  RARITY_ORDER,
  SIZE_ORDER,
  SORT_FIELDS,
  SORT_ORDERS,
} from '../../shared/creatureSchema.js';

const MAX_SEARCH_LENGTH = 100;

/** A bad request parameter. The HTTP layer turns it into a 400 response. */
export class QueryError extends Error {
  constructor(message) {
    super(message);
    this.name = 'QueryError';
    this.status = 400;
  }
}

function parseInteger(raw, name, { min, max, fallback }) {
  if (raw === '') return fallback;
  if (!/^\d+$/.test(raw)) throw new QueryError(`${name} must be a whole number`);
  const value = Number(raw);
  if (value < min || value > max) throw new QueryError(`${name} must be between ${min} and ${max}`);
  return value;
}

/**
 * Reads and validates the list query parameters.
 * Multi-value filters are comma-separated: ?mythology=kazakh,japanese
 *
 * @param {URLSearchParams} params
 */
export function parseCreatureQuery(params) {
  const get = (key) => (params.get(key) ?? '').trim();

  const q = get('q');
  if (q.length > MAX_SEARCH_LENGTH) {
    throw new QueryError(`q must be at most ${MAX_SEARCH_LENGTH} characters`);
  }

  const filters = {};
  for (const [field, allowed] of Object.entries(FILTER_FIELDS)) {
    const values = [...new Set(get(field).split(',').map((v) => v.trim()).filter(Boolean))];
    if (values.length === 0) continue;
    const unknown = values.filter((value) => !allowed.includes(value));
    if (unknown.length > 0) throw new QueryError(`Unknown ${field}: ${unknown.join(', ')}`);
    filters[field] = values;
  }

  const dangerRange = { min: DANGER_MIN, max: DANGER_MAX };
  const dangerMin = parseInteger(get('dangerMin'), 'dangerMin', { ...dangerRange, fallback: DANGER_MIN });
  const dangerMax = parseInteger(get('dangerMax'), 'dangerMax', { ...dangerRange, fallback: DANGER_MAX });
  if (dangerMin > dangerMax) throw new QueryError('dangerMin must not be greater than dangerMax');

  const sort = get('sort') || 'name';
  if (!SORT_FIELDS.includes(sort)) throw new QueryError(`Invalid sort: ${sort}`);

  const order = get('order') || 'asc';
  if (!SORT_ORDERS.includes(order)) throw new QueryError(`Invalid order: ${order}`);

  const page = parseInteger(get('page'), 'page', { min: 1, max: 10_000, fallback: 1 });
  const limit = parseInteger(get('limit'), 'limit', { min: 1, max: 1000, fallback: DEFAULT_PAGE_SIZE });
  if (!PAGE_SIZES.includes(limit)) throw new QueryError(`limit must be one of ${PAGE_SIZES.join(', ')}`);

  return { q, filters, dangerMin, dangerMax, sort, order, page, limit };
}

/** Lowercase and treat «ё» as «е», so «леший» and «ЛЕШИЙ» match. */
function normalize(text) {
  return text.toLocaleLowerCase('ru').replaceAll('ё', 'е');
}

function matchesSearch(creature, needle) {
  if (!needle) return true;
  return [creature.name, creature.nameOriginal, creature.slug, creature.description]
    .some((text) => normalize(text).includes(needle));
}

function matchesFilters(creature, query) {
  for (const [field, values] of Object.entries(query.filters)) {
    const value = field === 'habitat' ? creature.habitats : creature[field];
    const matches = Array.isArray(value) ? value.some((v) => values.includes(v)) : values.includes(value);
    if (!matches) return false;
  }
  return creature.danger >= query.dangerMin && creature.danger <= query.dangerMax;
}

const SORT_VALUE = {
  danger: (c) => c.danger,
  rarity: (c) => RARITY_ORDER[c.rarity],
  size: (c) => SIZE_ORDER[c.size],
  feedCost: (c) => c.feedCost,
};

function compareCreatures(sort, order) {
  const direction = order === 'desc' ? -1 : 1;
  const byName = (a, b) => a.name.localeCompare(b.name, 'ru');
  return (a, b) => {
    const primary = sort === 'name' ? byName(a, b) : SORT_VALUE[sort](a) - SORT_VALUE[sort](b);
    // Ties are always broken by name, then id, so pages never shuffle between requests.
    return direction * primary || byName(a, b) || a.id - b.id;
  };
}

/** @returns {import('../../shared/creatureSchema.js').CreatureSummary} */
export function toSummary(creature) {
  const { id, slug, name, nameOriginal, mythology, type, habitats, diet, size, danger, rarity, image } = creature;
  return { id, slug, name, nameOriginal, mythology, type, habitats, diet, size, danger, rarity, image };
}

/**
 * Search, filter, sort and paginate the bestiary.
 * @param {import('../../shared/creatureSchema.js').Creature[]} creatures
 * @param {ReturnType<typeof parseCreatureQuery>} query
 */
export function queryCreatures(creatures, query) {
  const needle = normalize(query.q);
  const matched = creatures
    .filter((creature) => matchesSearch(creature, needle) && matchesFilters(creature, query))
    .sort(compareCreatures(query.sort, query.order));

  const start = (query.page - 1) * query.limit;
  return {
    data: matched.slice(start, start + query.limit).map(toSummary),
    meta: {
      page: query.page,
      limit: query.limit,
      total: matched.length,
      totalPages: Math.ceil(matched.length / query.limit),
      sort: query.sort,
      order: query.order,
    },
  };
}

/** Finds one creature by its numeric id. Returns null when there is none. */
export function findCreature(creatures, rawId) {
  const id = String(rawId ?? '').trim();
  if (!/^\d+$/.test(id)) throw new QueryError('Creature id must be a positive whole number');
  return creatures.find((creature) => creature.id === Number(id)) ?? null;
}

/** How many creatures have each filter value — used for filter labels like «Казахская (11)». */
export function buildMeta(creatures) {
  const counts = {};
  for (const [field, allowed] of Object.entries(FILTER_FIELDS)) {
    counts[field] = Object.fromEntries(allowed.map((value) => [value, 0]));
  }
  counts.danger = {};
  for (let level = DANGER_MIN; level <= DANGER_MAX; level += 1) counts.danger[level] = 0;

  for (const creature of creatures) {
    for (const field of Object.keys(FILTER_FIELDS)) {
      const values = field === 'habitat' ? creature.habitats : [creature[field]];
      for (const value of values) counts[field][value] += 1;
    }
    counts.danger[creature.danger] += 1;
  }

  return {
    total: creatures.length,
    counts,
    sortFields: SORT_FIELDS,
    pageSizes: PAGE_SIZES,
    defaultPageSize: DEFAULT_PAGE_SIZE,
  };
}
