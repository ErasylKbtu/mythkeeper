import { CREATURES } from '../_data/creatures.js';
import { findCreature } from '../_lib/creaturesQuery.js';
import { handleApi, lastPathSegment } from '../_lib/http.js';

/** GET /api/creatures/:id */
export default function handler(req, res) {
  return handleApi(req, res, (url) => {
    // Vercel passes the dynamic segment in req.query; the dev server only has the URL.
    const creature = findCreature(CREATURES, req.query?.id ?? lastPathSegment(url));
    return creature
      ? { status: 200, body: creature }
      : { status: 404, body: { error: 'Creature not found' } };
  });
}
