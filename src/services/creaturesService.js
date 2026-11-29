import { ApiError, getJson } from './apiClient.js';

/**
 * Creatures API with a small in-memory cache.
 *
 * The cache makes "back" / "forward" and returning to a page instant and avoids
 * repeating a request for the same query. Entries expire, so data is refreshed
 * from the server after a while. (Offline caching is the Service Worker's job — see vite.config.js.)
 */

const LIST_TTL_MS = 60_000;
const DETAILS_TTL_MS = 5 * 60_000;
const META_TTL_MS = 10 * 60_000;
const MAX_ENTRIES = 60;

const cache = new Map();

function readCache(key) {
  const entry = cache.get(key);
  if (!entry) return undefined;
  if (entry.expiresAt < Date.now()) {
    cache.delete(key);
    return undefined;
  }
  // Re-insert so the Map keeps the most recently used entries at the end.
  cache.delete(key);
  cache.set(key, entry);
  return entry.value;
}

function writeCache(key, value, ttl) {
  cache.set(key, { value, expiresAt: Date.now() + ttl });
  if (cache.size > MAX_ENTRIES) cache.delete(cache.keys().next().value);
}

async function cachedGet(key, path, ttl, signal) {
  const cached = readCache(key);
  if (cached !== undefined) return cached;
  const value = await getJson(path, { signal });
  writeCache(key, value, ttl);
  return value;
}

/**
 * One page of creatures.
 * @param {string} queryString normalized query string (see creatureQueryParams.toQueryString)
 * @returns {Promise<{ data: import('../../shared/creatureSchema.js').CreatureSummary[], meta: { page: number, limit: number, total: number, totalPages: number } }>}
 */
export function listCreatures(queryString, { signal } = {}) {
  const path = queryString ? `/api/creatures?${queryString}` : '/api/creatures';
  return cachedGet(`list:${queryString}`, path, LIST_TTL_MS, signal);
}

/**
 * One creature with all fields. Ids that can't exist are rejected without a request.
 * @returns {Promise<import('../../shared/creatureSchema.js').Creature>}
 */
export function getCreature(id, { signal } = {}) {
  const normalized = String(id ?? '').trim();
  if (!/^[1-9]\d*$/.test(normalized)) {
    return Promise.reject(new ApiError('Существо не найдено.', 404));
  }
  return cachedGet(`creature:${normalized}`, `/api/creatures/${normalized}`, DETAILS_TTL_MS, signal);
}

/** Counts of creatures per filter value. */
export function getCreaturesMeta({ signal } = {}) {
  return cachedGet('meta', '/api/meta', META_TTL_MS, signal);
}

export function clearCreaturesCache() {
  cache.clear();
}
