import { CREATURES } from '../_data/creatures.js';
import { parseCreatureQuery, queryCreatures } from '../_lib/creaturesQuery.js';
import { handleApi } from '../_lib/http.js';

/**
 * GET /api/creatures
 * ?q=&mythology=&type=&habitat=&diet=&size=&rarity=&activity=
 *  &dangerMin=&dangerMax=&sort=&order=&page=&limit=
 */
export default function handler(req, res) {
  return handleApi(req, res, (url) => ({
    status: 200,
    body: queryCreatures(CREATURES, parseCreatureQuery(url.searchParams)),
  }));
}
