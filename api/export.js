import { CREATURES } from './_data/creatures.js';
import { handleApi } from './_lib/http.js';

/** FNV-1a over the data, so the app can tell whether its offline copy is out of date. */
function hashOf(text) {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16);
}

const VERSION = `${CREATURES.length}-${hashOf(JSON.stringify(CREATURES))}`;

/**
 * GET /api/export — the whole bestiary in one response (~60 kB).
 * Used only to keep an offline copy in the browser; the catalog itself always
 * searches through GET /api/creatures while online.
 * `?version=…` returns { upToDate: true } when the copy is current, so a check costs a few bytes.
 */
export default function handler(req, res) {
  return handleApi(req, res, (url) => {
    if (url.searchParams.get('version') === VERSION) {
      return { status: 200, body: { version: VERSION, upToDate: true } };
    }
    return { status: 200, body: { version: VERSION, count: CREATURES.length, data: CREATURES } };
  });
}
