import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { CREATURES } from '../api/_data/creatures.js';
import {
  QueryError,
  buildMeta,
  findCreature,
  parseCreatureQuery,
  queryCreatures,
} from '../api/_lib/creaturesQuery.js';
import { FILTER_FIELDS, HABITATS, RARITY_ORDER } from '../shared/creatureSchema.js';

const run = (qs) => queryCreatures(CREATURES, parseCreatureQuery(new URLSearchParams(qs)));
const all = (qs) => run(`${qs}&limit=48`).meta.total;

describe('dataset', () => {
  it('has at least 100 creatures with unique ids and slugs', () => {
    assert.ok(CREATURES.length >= 100);
    assert.equal(new Set(CREATURES.map((c) => c.id)).size, CREATURES.length);
    assert.equal(new Set(CREATURES.map((c) => c.slug)).size, CREATURES.length);
  });

  it('uses only known enum values', () => {
    for (const creature of CREATURES) {
      for (const [field, allowed] of Object.entries(FILTER_FIELDS)) {
        const values = field === 'habitat' ? creature.habitats : [creature[field]];
        for (const value of values) assert.ok(allowed.includes(value), `${creature.slug}.${field} = ${value}`);
      }
      assert.ok(creature.danger >= 1 && creature.danger <= 5);
      assert.ok(creature.tempMin < creature.tempMax);
      assert.ok(creature.description.length > 20);
    }
  });

  it('has creatures in every habitat so every enclosure biome can be populated', () => {
    for (const habitat of HABITATS) {
      assert.ok(CREATURES.some((c) => c.habitats.includes(habitat)), habitat);
    }
  });
});

describe('parseCreatureQuery', () => {
  it('applies defaults', () => {
    const query = parseCreatureQuery(new URLSearchParams(''));
    assert.deepEqual(query, {
      q: '', filters: {}, dangerMin: 1, dangerMax: 5, sort: 'name', order: 'asc', page: 1, limit: 12,
    });
  });

  it('parses comma-separated filters and drops duplicates', () => {
    const query = parseCreatureQuery(new URLSearchParams('mythology=kazakh,japanese,kazakh'));
    assert.deepEqual(query.filters.mythology, ['kazakh', 'japanese']);
  });

  for (const [qs, reason] of [
    ['mythology=atlantis', 'unknown filter value'],
    ['sort=age', 'unknown sort field'],
    ['order=up', 'unknown order'],
    ['limit=10', 'page size not in the list'],
    ['page=0', 'page below 1'],
    ['page=abc', 'non-numeric page'],
    ['dangerMin=4&dangerMax=2', 'inverted danger range'],
    [`q=${'x'.repeat(101)}`, 'search too long'],
  ]) {
    it(`rejects ${reason}`, () => {
      assert.throws(() => parseCreatureQuery(new URLSearchParams(qs)), QueryError);
    });
  }
});

describe('queryCreatures', () => {
  it('searches name, original name and description, ignoring case and ё', () => {
    assert.deepEqual(run('q=ЖЕЗТЫРНАК').data.map((c) => c.slug), ['zheztyrnak']);
    assert.deepEqual(run('q=Жезтырнақ').data.map((c) => c.slug), ['zheztyrnak']);
    assert.ok(run('q=леший').data.some((c) => c.slug === 'leshy'));
    assert.ok(run('q=медными когтями').data.some((c) => c.slug === 'zheztyrnak'));
  });

  it('combines filters with AND between fields and OR inside a field', () => {
    const result = run('mythology=kazakh,turkic&diet=carnivore&limit=48');
    assert.ok(result.meta.total > 0);
    for (const c of result.data) {
      assert.ok(['kazakh', 'turkic'].includes(c.mythology));
      assert.equal(c.diet, 'carnivore');
    }
  });

  it('matches a habitat against any of the creature habitats', () => {
    const result = run('habitat=ruins&limit=48');
    assert.ok(result.data.some((c) => c.slug === 'zheztyrnak'), 'ruins is the second habitat of Zheztyrnak');
  });

  it('filters by danger range', () => {
    const result = run('dangerMin=5&limit=48');
    assert.ok(result.meta.total > 0);
    assert.ok(result.data.every((c) => c.danger === 5));
  });

  it('sorts by rarity descending, legendary first', () => {
    const { data } = run('sort=rarity&order=desc&limit=48');
    for (let i = 1; i < data.length; i += 1) {
      assert.ok(RARITY_ORDER[data[i - 1].rarity] >= RARITY_ORDER[data[i].rarity]);
    }
    assert.equal(data[0].rarity, 'legendary');
  });

  it('sorts by name in Russian alphabetical order', () => {
    const names = run('limit=48').data.map((c) => c.name);
    assert.deepEqual(names, [...names].sort((a, b) => a.localeCompare(b, 'ru')));
  });

  it('paginates without overlaps and reports totals', () => {
    const first = run('limit=6&page=1');
    const second = run('limit=6&page=2');
    assert.equal(first.data.length, 6);
    assert.equal(first.meta.total, CREATURES.length);
    assert.equal(first.meta.totalPages, Math.ceil(CREATURES.length / 6));
    const firstIds = new Set(first.data.map((c) => c.id));
    assert.ok(second.data.every((c) => !firstIds.has(c.id)));
  });

  it('returns an empty page past the end and for no matches', () => {
    assert.deepEqual(run('page=999').data, []);
    assert.equal(all('q=несуществующеесущество'), 0);
  });

  it('returns only summary fields in the list', () => {
    const [first] = run('').data;
    assert.equal(first.description, undefined);
    assert.equal(first.feedCost, undefined);
    assert.ok(first.name && first.mythology && first.rarity);
  });
});

describe('findCreature', () => {
  it('finds a creature by id with all fields', () => {
    const creature = findCreature(CREATURES, '3');
    assert.equal(creature.slug, 'zheztyrnak');
    assert.ok(Object.keys(creature).length >= 15);
  });

  it('returns null for an unknown id and throws for an invalid one', () => {
    assert.equal(findCreature(CREATURES, '9999'), null);
    assert.throws(() => findCreature(CREATURES, 'abc'), QueryError);
    assert.throws(() => findCreature(CREATURES, '-1'), QueryError);
  });
});

describe('buildMeta', () => {
  it('counts creatures for every filter value', () => {
    const meta = buildMeta(CREATURES);
    assert.equal(meta.total, CREATURES.length);
    const mythologyTotal = Object.values(meta.counts.mythology).reduce((a, b) => a + b, 0);
    assert.equal(mythologyTotal, CREATURES.length);
    assert.equal(meta.counts.mythology.kazakh, all('mythology=kazakh'));
  });
});
