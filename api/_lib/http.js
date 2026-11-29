import { QueryError } from './creaturesQuery.js';

/** Upper bound for the `_delay` test parameter, ms. */
const MAX_TEST_DELAY_MS = 3000;

const CACHE_HEADER = 'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400';

function sendJson(res, status, body, extraHeaders = {}) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  for (const [name, value] of Object.entries(extraHeaders)) res.setHeader(name, value);
  res.end(JSON.stringify(body));
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Shared wrapper for every API route. Works both on Vercel and in the Vite dev server.
 *
 * - only GET (and HEAD) are allowed;
 * - QueryError → 400, anything else → 500 without leaking details;
 * - `?_delay=1500` slows the response down, to demonstrate loading states and
 *   out-of-order responses during the project defense.
 *
 * @param {(url: URL, req: import('node:http').IncomingMessage) => { status: number, body: unknown }} handle
 */
export async function handleApi(req, res, handle) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    sendJson(res, 405, { error: 'Method not allowed' }, { Allow: 'GET, HEAD' });
    return;
  }

  const url = new URL(req.url, 'http://localhost');

  try {
    const delay = Number(url.searchParams.get('_delay'));
    if (Number.isFinite(delay) && delay > 0) await wait(Math.min(delay, MAX_TEST_DELAY_MS));

    const { status, body } = handle(url, req);
    sendJson(res, status, body, status === 200 ? { 'Cache-Control': CACHE_HEADER } : {});
  } catch (error) {
    if (error instanceof QueryError) {
      sendJson(res, error.status, { error: error.message });
      return;
    }
    console.error('[api]', error);
    sendJson(res, 500, { error: 'Internal server error' });
  }
}

/** Last path segment, e.g. "42" for /api/creatures/42. */
export function lastPathSegment(url) {
  return decodeURIComponent(url.pathname.split('/').filter(Boolean).pop() ?? '');
}
