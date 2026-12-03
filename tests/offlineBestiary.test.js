import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import exportHandler from '../api/export.js';
import { CREATURES } from '../api/_data/creatures.js';
import { queryCreatures, parseCreatureQuery } from '../api/_lib/creaturesQuery.js';
import { detailsFromCopy, listFromCopy, metaFromCopy, syncOfflineBestiary } from '../src/services/offlineBestiary.js';
import { getCreature, listCreatures } from '../src/services/creaturesService.js';

/** Calls a Vercel-style handler with a fake request and returns { status, body }. */
async function call(handler, url) {
  const res = {
    statusCode: 0, headers: {}, body: '',
    setHeader(name, value) { this.headers[name] = value; },
    end(text) { this.body = text; },
  };
  await handler({ method: 'GET', url }, res);
  return { status: res.statusCode, body: JSON.parse(res.body) };
}

describe('GET /api/export', () => {
  it('returns the whole bestiary with a version', async () => {
    const { status, body } = await call(exportHandler, '/api/export');
    assert.equal(status, 200);
    assert.equal(body.count, CREATURES.length);
    assert.equal(body.data.length, CREATURES.length);
    assert.match(body.version, /^111-[0-9a-f]+$/);
  });

  it('answers «up to date» without data when the copy is current', async () => {
    const { body: full } = await call(exportHandler, '/api/export');
    const { body } = await call(exportHandler, `/api/export?version=${full.version}`);
    assert.deepEqual(body, { version: full.version, upToDate: true });
  });
});

describe('answers from the offline copy', () => {
  it('gives exactly what the server gives, plus a marker', () => {
    const qs = 'mythology=kazakh%2Cturkic&diet=carnivore&sort=danger&order=desc&limit=6';
    const fromCopy = listFromCopy(CREATURES, qs, 123);
    const fromServer = queryCreatures(CREATURES, parseCreatureQuery(new URLSearchParams(qs)));
    assert.deepEqual(fromCopy.data, fromServer.data);
    assert.deepEqual(fromCopy.meta, fromServer.meta);
    assert.deepEqual(fromCopy.offlineCopy, { savedAt: 123 });
  });

  it('supports search with the same rules as the server', () => {
    assert.deepEqual(listFromCopy(CREATURES, 'q=%D0%B4%D1%80%D0%B0%D0%BA%D0%BE%D0%BD').meta.total, 7); // «дракон»
  });

  it('returns details, 404 for unknown ids and 400 for bad queries', () => {
    assert.equal(detailsFromCopy(CREATURES, '3').name, 'Жезтырнак');
    assert.throws(() => detailsFromCopy(CREATURES, '9999'), (e) => e.status === 404);
    assert.throws(() => listFromCopy(CREATURES, 'limit=7'), (e) => e.status === 400);
    assert.equal(metaFromCopy(CREATURES).total, CREATURES.length);
  });
});

describe('falling back to the copy when the network is down', () => {
  it('syncs the copy online and answers from it offline', async () => {
    Object.defineProperty(globalThis.navigator, 'onLine', { configurable: true, get: () => true });
    const realFetch = globalThis.fetch;
    const { body } = await call(exportHandler, '/api/export');
    globalThis.fetch = async () => new Response(JSON.stringify(body), { status: 200 });

    const copy = await syncOfflineBestiary({ force: true });
    assert.equal(copy.data.length, CREATURES.length);

    // Now every request fails like a lost connection.
    globalThis.fetch = async () => { throw new TypeError('Failed to fetch'); };
    const list = await listCreatures('rarity=legendary&limit=6');
    assert.equal(list.data.length, 6);
    assert.ok(list.offlineCopy, 'marked as coming from the offline copy');
    assert.equal((await getCreature(1)).name, 'Самрук');
    await assert.rejects(() => getCreature(9999), (e) => e.status === 404);

    globalThis.fetch = realFetch;
  });
});
