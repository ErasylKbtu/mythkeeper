import {
  QueryError,
  buildMeta,
  findCreature,
  parseCreatureQuery,
  queryCreatures,
} from '../../api/_lib/creaturesQuery.js';
import { ApiError } from './apiClient.js';

/**
 * Offline copy of the whole bestiary.
 *
 * After the first visit the app downloads GET /api/export (~60 kB) into Cache Storage.
 * While online, the catalog keeps using the server API for every search — this copy is
 * only a fallback: when a request fails for lack of connection, creaturesService answers
 * from here with the very same query code the server runs (api/_lib/creaturesQuery.js),
 * so search, filters, sorting and pages keep working offline.
 *
 * The copy is re-checked at most every few hours; the check sends the copy's version
 * and gets a tiny «up to date» answer unless the data changed.
 */

const CACHE_NAME = 'mythkeeper-bestiary';
const COPY_KEY = '/__offline__/bestiary.json'; // a key inside the cache, not a real URL
const RECHECK_MS = 6 * 60 * 60 * 1000;

let memoryCopy = null; // { version, data, savedAt, checkedAt }

const hasCacheStorage = () => typeof caches !== 'undefined';

async function readCopy() {
  if (memoryCopy) return memoryCopy;
  if (!hasCacheStorage()) return null;
  try {
    const response = await (await caches.open(CACHE_NAME)).match(COPY_KEY);
    memoryCopy = response ? await response.json() : null;
  } catch {
    memoryCopy = null;
  }
  return memoryCopy;
}

async function writeCopy(copy) {
  memoryCopy = copy;
  if (!hasCacheStorage()) return;
  const cache = await caches.open(CACHE_NAME);
  await cache.put(COPY_KEY, new Response(JSON.stringify(copy), { headers: { 'Content-Type': 'application/json' } }));
}

/** Downloads or refreshes the copy. Safe to call often: it does nothing offline or if checked recently. */
export async function syncOfflineBestiary({ force = false } = {}) {
  if (typeof navigator !== 'undefined' && !navigator.onLine) return readCopy();
  const current = await readCopy();
  if (!force && current && Date.now() - current.checkedAt < RECHECK_MS) return current;

  const url = current ? `/api/export?version=${encodeURIComponent(current.version)}` : '/api/export';
  const response = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!response.ok) return current;
  const body = await response.json();

  const now = Date.now();
  const copy = body.upToDate && current
    ? { ...current, checkedAt: now }
    : { version: body.version, data: body.data, savedAt: now, checkedAt: now };
  await writeCopy(copy);
  return copy;
}

/** { count, savedAt } of the saved copy, or null if there is none yet. */
export async function getOfflineBestiaryInfo() {
  const copy = await readCopy();
  return copy ? { count: copy.data.length, savedAt: copy.savedAt } : null;
}

// ---------- Answers in the same shape as the API (pure, tested) ----------

const marker = (savedAt) => ({ offlineCopy: { savedAt } });

function asApiError(error) {
  if (error instanceof QueryError) return new ApiError('Сервер не понял запрос. Попробуйте сбросить фильтры.', 400);
  return error;
}

export function listFromCopy(creatures, queryString, savedAt = null) {
  try {
    return { ...queryCreatures(creatures, parseCreatureQuery(new URLSearchParams(queryString))), ...marker(savedAt) };
  } catch (error) {
    throw asApiError(error);
  }
}

export function detailsFromCopy(creatures, id, savedAt = null) {
  let creature;
  try {
    creature = findCreature(creatures, id);
  } catch (error) {
    throw asApiError(error);
  }
  if (!creature) throw new ApiError('Существо не найдено.', 404);
  return { ...creature, ...marker(savedAt) };
}

export function metaFromCopy(creatures, savedAt = null) {
  return { ...buildMeta(creatures), ...marker(savedAt) };
}

// ---------- Used by creaturesService when the network is unavailable ----------

/** Each returns null when there is no saved copy (the caller then reports the network error). */
export async function offlineList(queryString) {
  const copy = await readCopy();
  return copy ? listFromCopy(copy.data, queryString, copy.savedAt) : null;
}

export async function offlineDetails(id) {
  const copy = await readCopy();
  return copy ? detailsFromCopy(copy.data, id, copy.savedAt) : null;
}

export async function offlineMeta() {
  const copy = await readCopy();
  return copy ? metaFromCopy(copy.data, copy.savedAt) : null;
}
