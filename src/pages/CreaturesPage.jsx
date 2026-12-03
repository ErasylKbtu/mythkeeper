import { useEffect, useRef, useState } from 'react';
import FilterPanel from '../components/creatures/FilterPanel.jsx';
import SearchBar from '../components/creatures/SearchBar.jsx';
import SortControl from '../components/creatures/SortControl.jsx';
import CreatureCard, { CreatureCardSkeleton } from '../components/creatures/CreatureCard.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import ErrorState from '../components/ui/ErrorState.jsx';
import Pagination from '../components/ui/Pagination.jsx';
import { useCreatureQuery } from '../hooks/useCreatureQuery.js';
import { useCreatures, useCreaturesMeta } from '../hooks/useCreatures.js';
import OfflinePage from './OfflinePage.jsx';
import OfflineCopyNotice from '../components/creatures/OfflineCopyNotice.jsx';
import { useOnlineStatus } from '../hooks/useOnlineStatus.js';
import '../styles/catalog.css';

const SKELETON_COUNT = 6;
const WIDE_SCREEN = '(min-width: 900px)';

function pluralCreatures(count) {
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 === 1 && mod100 !== 11) return 'существо';
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return 'существа';
  return 'существ';
}

export default function CreaturesPage() {
  const {
    query, queryString, activeFilterCount,
    setSearch, toggleFilter, setDangerRange, setSort, setOrder, setLimit, setPage, resetFilters, resetAll,
  } = useCreatureQuery();
  const { data, error, loading, refetch } = useCreatures(queryString);
  const { data: meta } = useCreaturesMeta();
  const { isOnline } = useOnlineStatus();

  // Showing the offline copy and the connection is back: ask the server again.
  useEffect(() => {
    if (isOnline && data?.offlineCopy) refetch();
  }, [isOnline, data, refetch]);
  const resultsRef = useRef(null);
  // Local UI state: filters start open on wide screens and collapsed on phones.
  const [filtersOpen, setFiltersOpen] = useState(() => window.matchMedia(WIDE_SCREEN).matches);

  // On wide screens the panel has no toggle, so make sure it is open after a resize.
  useEffect(() => {
    const media = window.matchMedia(WIDE_SCREEN);
    const handleChange = (event) => { if (event.matches) setFiltersOpen(true); };
    media.addEventListener('change', handleChange);
    return () => media.removeEventListener('change', handleChange);
  }, []);

  const goToPage = (page) => {
    setPage(page);
    resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  // No connection and this search is not cached: show the dedicated offline page.
  // useFetch retries by itself when the connection is back.
  if (error?.isNetworkError) return <OfflinePage onRetry={refetch} />;

  const hasSearchOrFilters = activeFilterCount > 0 || query.q !== '';
  const returnSearch = queryString ? `?${queryString}` : '';

  let results;
  // On an error, never show the previous query's results: they no longer match the URL.
  if (error) {
    results = <ErrorState message={error.message} onRetry={refetch} />;
  } else if (!data) {
    results = (
      <ul className="creature-grid">
        {Array.from({ length: SKELETON_COUNT }, (_, i) => <CreatureCardSkeleton key={i} />)}
      </ul>
    );
  } else if (data.meta.total === 0) {
    results = (
      <EmptyState
        title="Никого не нашли"
        message={hasSearchOrFilters ? 'Попробуйте изменить запрос или убрать часть фильтров.' : 'Бестиарий пуст.'}
      >
        {hasSearchOrFilters && <button type="button" className="btn btn-primary" onClick={resetAll}>Сбросить всё</button>}
      </EmptyState>
    );
  } else if (data.data.length === 0) {
    results = (
      <EmptyState title="Такой страницы нет" message={`Всего страниц: ${data.meta.totalPages}.`}>
        <button type="button" className="btn btn-primary" onClick={() => goToPage(1)}>На первую страницу</button>
      </EmptyState>
    );
  } else {
    results = (
      <>
        <ul className="creature-grid">
          {data.data.map((creature) => (
            <CreatureCard key={creature.id} creature={creature} returnSearch={returnSearch} />
          ))}
        </ul>
        <Pagination page={data.meta.page} totalPages={data.meta.totalPages} onChange={goToPage} />
      </>
    );
  }

  return (
    <div className="container catalog">
      <title>Бестиарий — MythKeeper</title>
      <header className="catalog-header">
        <h1>Бестиарий</h1>
        <SearchBar value={query.q} onCommit={setSearch} />
      </header>

      <div className="catalog-layout">
        <details
          className="filters-drawer"
          open={filtersOpen}
          onToggle={(event) => setFiltersOpen(event.currentTarget.open)}
        >
          <summary>Фильтры{activeFilterCount > 0 && ` (${activeFilterCount})`}</summary>
          <FilterPanel
            query={query}
            counts={meta?.counts}
            activeCount={activeFilterCount}
            onToggle={toggleFilter}
            onDangerChange={setDangerRange}
            onReset={resetFilters}
          />
        </details>

        <section className="catalog-results" ref={resultsRef} aria-labelledby="results-title">
          {data?.offlineCopy && <OfflineCopyNotice savedAt={data.offlineCopy.savedAt} />}
          <div className="results-toolbar">
            <p id="results-title" className="results-count" aria-live="polite">
              {error && 'Результаты не загружены'}
              {!error && (data && !loading ? `Найдено: ${data.meta.total} ${pluralCreatures(data.meta.total)}` : 'Ищем…')}
            </p>
            <SortControl
              sort={query.sort}
              order={query.order}
              limit={query.limit}
              onSortChange={setSort}
              onOrderChange={setOrder}
              onLimitChange={setLimit}
            />
          </div>
          <div className={loading && data ? 'results-loading' : undefined} aria-busy={loading}>
            {results}
          </div>
        </section>
      </div>
    </div>
  );
}
