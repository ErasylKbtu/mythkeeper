/**
 * Reads what the Service Worker has saved, to tell the user what works offline.
 * The cache name must match `runtimeCaching` in vite.config.js.
 */
const API_CACHE = 'mythkeeper-api';
const DETAILS_PATH = /^\/api\/creatures\/(\d+)$/;

/** Creatures whose pages were opened before and can be shown without a connection. */
export async function getCreaturesAvailableOffline() {
  if (typeof caches === 'undefined' || !(await caches.has(API_CACHE))) return [];

  const cache = await caches.open(API_CACHE);
  const requests = await cache.keys();
  const detailRequests = requests.filter((request) => DETAILS_PATH.test(new URL(request.url).pathname));

  const creatures = await Promise.all(detailRequests.map(async (request) => {
    try {
      const response = await cache.match(request);
      const { id, name, mythology } = await response.json();
      return { id, name, mythology };
    } catch {
      return null;
    }
  }));

  return creatures
    .filter(Boolean)
    .sort((a, b) => a.name.localeCompare(b.name, 'ru'));
}
