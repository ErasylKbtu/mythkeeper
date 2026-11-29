import { CREATURES } from './_data/creatures.js';
import { buildMeta } from './_lib/creaturesQuery.js';
import { handleApi } from './_lib/http.js';

/** GET /api/meta — filter values with creature counts. */
export default function handler(req, res) {
  return handleApi(req, res, () => ({ status: 200, body: buildMeta(CREATURES) }));
}
