import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router';
import {
  DEFAULT_QUERY,
  countActiveFilters,
  readCreatureQuery,
  toQueryString,
  toSearchParams,
} from '../services/creatureQueryParams.js';

/**
 * Catalog search state, stored in the URL with useSearchParams.
 *
 * Because the URL is the only copy of this state, the search survives a page refresh,
 * can be shared as a link, and the browser's back / forward buttons step through it.
 * Any change except moving between pages returns to page 1.
 */
export function useCreatureQuery() {
  const [searchParams, setSearchParams] = useSearchParams();

  const query = useMemo(() => readCreatureQuery(searchParams), [searchParams]);
  const queryString = useMemo(() => toQueryString(query), [query]);
  const activeFilterCount = useMemo(() => countActiveFilters(query), [query]);

  /**
   * @param {object | ((current: object) => object)} changes
   * @param {{ replace?: boolean }} options replace: don't add a history entry (used while typing)
   */
  const update = useCallback((changes, { replace = false } = {}) => {
    setSearchParams((previous) => {
      const current = readCreatureQuery(previous);
      const patch = typeof changes === 'function' ? changes(current) : changes;
      const next = { ...current, page: 1, ...patch };
      return toSearchParams(next);
    }, { replace });
  }, [setSearchParams]);

  const setSearch = useCallback((q) => update({ q }, { replace: true }), [update]);

  const toggleFilter = useCallback((field, value) => {
    update((current) => {
      const values = current.filters[field] ?? [];
      const nextValues = values.includes(value) ? values.filter((v) => v !== value) : [...values, value];
      return { filters: { ...current.filters, [field]: nextValues } };
    });
  }, [update]);

  const setDangerRange = useCallback((dangerMin, dangerMax) => update({ dangerMin, dangerMax }), [update]);
  const setSort = useCallback((sort) => update({ sort }), [update]);
  const setOrder = useCallback((order) => update({ order }), [update]);
  const setLimit = useCallback((limit) => update({ limit }), [update]);
  const setPage = useCallback((page) => update({ page }), [update]);

  const resetFilters = useCallback(() => {
    update({ filters: {}, dangerMin: DEFAULT_QUERY.dangerMin, dangerMax: DEFAULT_QUERY.dangerMax });
  }, [update]);

  const resetAll = useCallback(() => setSearchParams(new URLSearchParams()), [setSearchParams]);

  return {
    query,
    queryString,
    activeFilterCount,
    setSearch,
    toggleFilter,
    setDangerRange,
    setSort,
    setOrder,
    setLimit,
    setPage,
    resetFilters,
    resetAll,
  };
}
