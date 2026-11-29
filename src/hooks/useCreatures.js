import { useCallback } from 'react';
import { getCreature, getCreaturesMeta, listCreatures } from '../services/creaturesService.js';
import { useFetch } from './useFetch.js';

/** One page of the catalog. `queryString` is the normalized string, so an unchanged search never refetches. */
export function useCreatures(queryString) {
  const fetcher = useCallback((signal) => listCreatures(queryString, { signal }), [queryString]);
  return useFetch(fetcher);
}

/** One creature by id (list and details are separate requests). */
export function useCreature(id) {
  const fetcher = useCallback((signal) => getCreature(id, { signal }), [id]);
  return useFetch(fetcher);
}

/** Counts for filter labels. Loaded once and cached by the service. */
export function useCreaturesMeta() {
  const fetcher = useCallback((signal) => getCreaturesMeta({ signal }), []);
  return useFetch(fetcher);
}
