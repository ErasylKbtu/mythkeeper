import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Runs an async request and tracks `{ data, error, loading }`.
 *
 * `fetcher(signal)` must be memoized with useCallback: a new fetcher means "load again".
 * When the fetcher changes or the component unmounts, the previous request is aborted.
 * On top of that every request gets an id, and only the latest one may write state —
 * so a slow old response can never overwrite a newer one, even if aborting is ignored.
 *
 * While a new request is loading, the previous `data` is kept (the list does not flash);
 * check `loading` to dim it. A request that failed for lack of connection is retried
 * automatically when the browser comes back online.
 *
 * @template T
 * @param {((signal: AbortSignal) => Promise<T>) | null} fetcher pass null to skip
 */
export function useFetch(fetcher) {
  const [state, setState] = useState({ data: null, error: null, loading: Boolean(fetcher) });
  const [reloadCount, setReloadCount] = useState(0);
  const latestRequestId = useRef(0);

  useEffect(() => {
    if (!fetcher) return undefined;

    const requestId = latestRequestId.current + 1;
    latestRequestId.current = requestId;
    const controller = new AbortController();
    const isLatest = () => requestId === latestRequestId.current;

    setState((previous) => ({ ...previous, loading: true, error: null }));

    fetcher(controller.signal)
      .then((data) => {
        if (isLatest()) setState({ data, error: null, loading: false });
      })
      .catch((error) => {
        if (error.name === 'AbortError' || !isLatest()) return;
        setState((previous) => ({ ...previous, error, loading: false }));
      });

    return () => controller.abort();
  }, [fetcher, reloadCount]);

  const refetch = useCallback(() => setReloadCount((count) => count + 1), []);

  // The request failed because the connection was lost: retry by itself once it is back.
  const failedOffline = state.error?.isNetworkError === true;
  useEffect(() => {
    if (!failedOffline) return undefined;
    window.addEventListener('online', refetch);
    return () => window.removeEventListener('online', refetch);
  }, [failedOffline, refetch]);

  return { ...state, refetch };
}
