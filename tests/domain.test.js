import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { CREATURES } from '../api/_data/creatures.js';
import { calcComfort } from '../src/domain/comfort.js';
import { checkCompatibility } from '../src/domain/compatibility.js';
import { toCreatureSnapshot } from '../src/domain/economy.js';
import { enclosureChangeWarnings, normalizeEnclosureInput, validateEnclosure } from '../src/domain/enclosureRules.js';
import { createRng } from '../src/domain/rng.js';
import { simulateDay } from '../src/domain/simulation.js';

const bySlug = (slug) => {
  const creature = CREATURES.find((c) => c.slug === slug);
  if (!creature) throw new Error(`No creature ${slug}`);
  return creature;
};

// Real creatures from the bestiary:
const zheztyrnak = bySlug('zheztyrnak'); // steppe/ruins, carnivore, aggressive, medium (120 m²), danger 5, rare, nocturnal, solitary
const tulpar = bySlug('tulpar');         // steppe/mountains, herbivore, large (300 m²), danger 2, rare, diurnal, herd
const kokBori = bySlug('kok-bori');      // steppe/mountains, carnivore, territorial, medium, danger 3, rare, nocturnal, herd
const samruk = bySlug('samruk');         // legendary
const sirin = bySlug('sirin');           // forest, omnivore, docile, pair, diurnal
const alkonost = bySlug('alkonost');     // sea/forest, herbivore, docile, pair, diurnal

const steppe = { id: 'e1', biome: 'steppe', area: 400, temperature: 20, security: 5 };

let nextId = 1;
const resident = (creature, enclosureId = 'e1', extra = {}) => ({
  id: `r${nextId++}`,
  creatureId: creature.id,
  creature: toCreatureSnapshot(creature),
  enclosureId,
  nickname: '',
  happiness: 50,
  status: 'active',
  ...extra,
});

/** rngFor that returns the same number for every draw. */
const always = (value) => () => () => value;
/** rngFor that returns the given numbers in order, then 0.99. */
const sequence = (...values) => () => {
  let index = 0;
  return () => values[index++] ?? 0.99;
};

describe('seeded random', () => {
  it('is reproducible and stays in [0, 1)', () => {
    const a = createRng('uid:7:r1');
    const b = createRng('uid:7:r1');
    const first = Array.from({ length: 50 }, a);
    assert.deepEqual(first, Array.from({ length: 50 }, b));
    assert.ok(first.every((n) => n >= 0 && n < 1));
    assert.notDeepEqual(first, Array.from({ length: 50 }, createRng('uid:8:r1')));
  });
});

describe('calcComfort', () => {
  it('scores an ideal enclosure: home biome, right temperature, plenty of space', () => {
    const { score, factors } = calcComfort(zheztyrnak, steppe, []);
    assert.equal(score, 90); // 60 + 10 biome + 10 temperature + 10 space
    assert.deepEqual(factors.map((f) => f.delta), [10, 10, 10]);
  });

  it('penalizes a solitary, aggressive creature living with a territorial neighbour', () => {
    // 60 + 10 + 10 + 10 (400 ≥ 1.5 × 240) − 15 solitary − 10 rival
    assert.equal(calcComfort(zheztyrnak, steppe, [kokBori]).score, 65);
  });

  it('caps the temperature penalty at −30', () => {
    assert.equal(calcComfort(zheztyrnak, { ...steppe, temperature: 60 }, []).score, 50); // 20° off → −40 → −30
    assert.equal(calcComfort(zheztyrnak, { ...steppe, temperature: 45 }, []).score, 70); // 5° off → −10
  });

  it('handles cramped and overcrowded enclosures', () => {
    assert.equal(calcComfort(zheztyrnak, { ...steppe, area: 130 }, []).score, 70); // 10 m² free < 10 % → −10
    assert.equal(calcComfort(zheztyrnak, { ...steppe, area: 100 }, []).score, 60); // over capacity → −20
  });

  it('makes herd creatures sad alone and pairs happy together', () => {
    assert.equal(calcComfort(tulpar, { ...steppe, area: 600 }, []).score, 75); // 90 − 15 alone
    const forest = { id: 'f', biome: 'forest', area: 400, temperature: 10, security: 1 };
    assert.equal(calcComfort(sirin, forest, [alkonost]).score, 100); // 60 + 10 + 10 + 10 + 10 pair
  });

  it('applies a foreign biome penalty and never leaves 0–100', () => {
    const awful = { id: 'x', biome: 'sea', area: 60, temperature: 60, security: 5 };
    const { score, factors } = calcComfort(zheztyrnak, awful, [kokBori]);
    assert.equal(score, 0);
    assert.ok(factors.some((f) => f.label === 'Чужой биом'));
  });
});

describe('checkCompatibility', () => {
  it('allows a good match and predicts comfort', () => {
    const result = checkCompatibility(zheztyrnak, steppe, { coins: 1000 });
    assert.equal(result.canSettle, true);
    assert.deepEqual(result.errors, []);
    assert.equal(result.fee, 250);
    assert.equal(result.predictedComfort, 90);
  });

  const codes = (result) => result.errors.map((e) => e.code);

  it('blocks the wrong biome', () => {
    const forest = { ...steppe, biome: 'forest' };
    assert.deepEqual(codes(checkCompatibility(zheztyrnak, forest, { coins: 1000 })), ['biome']);
  });

  it('blocks weak security', () => {
    assert.deepEqual(codes(checkCompatibility(zheztyrnak, { ...steppe, security: 3 }, { coins: 1000 })), ['security']);
  });

  it('blocks when there is not enough space left', () => {
    const small = { ...steppe, area: 150 };
    const residents = [resident(kokBori)];
    const result = checkCompatibility(zheztyrnak, small, { coins: 1000, residents });
    assert.ok(codes(result).includes('space'));
    assert.match(result.errors.find((e) => e.code === 'space').message, /свободно 30 м²/);
  });

  it('blocks predators together with herbivores, both ways', () => {
    assert.ok(codes(checkCompatibility(zheztyrnak, steppe, { coins: 1000, residents: [resident(tulpar)] })).includes('predator-prey'));
    assert.ok(codes(checkCompatibility(tulpar, steppe, { coins: 1000, residents: [resident(zheztyrnak)] })).includes('predator-prey'));
  });

  it('ignores residents of other enclosures and those who left', () => {
    const residents = [resident(tulpar, 'other'), resident(tulpar, 'e1', { status: 'escaped' })];
    assert.equal(checkCompatibility(zheztyrnak, steppe, { coins: 1000, residents }).canSettle, true);
  });

  it('blocks when the fee is not affordable', () => {
    assert.deepEqual(codes(checkCompatibility(zheztyrnak, steppe, { coins: 249 })), ['coins']);
  });

  it('allows only one copy of a legendary creature', () => {
    const mountains = { id: 'm', biome: 'mountains', area: 2000, temperature: 0, security: 5 };
    const living = [resident(samruk, 'other')];
    assert.ok(codes(checkCompatibility(samruk, mountains, { coins: 1000, residents: living })).includes('legendary-duplicate'));
    const escaped = [resident(samruk, 'other', { status: 'escaped' })];
    assert.equal(checkCompatibility(samruk, mountains, { coins: 1000, residents: escaped }).canSettle, true);
  });

  it('warns about things that lower happiness without blocking', () => {
    const result = checkCompatibility(zheztyrnak, { ...steppe, temperature: 45 }, { coins: 1000, residents: [resident(kokBori)] });
    assert.equal(result.canSettle, true);
    const warnings = result.warnings.map((w) => w.code);
    assert.ok(warnings.includes('temperature'));
    assert.ok(warnings.includes('solitary'));
    assert.ok(warnings.includes('temperament'));
    assert.ok(checkCompatibility(tulpar, steppe, { coins: 1000 }).warnings.some((w) => w.code === 'herd-alone'));
  });
});

describe('simulateDay', () => {
  const base = { uid: 'u1', day: 3, coins: 1000, enclosures: [steppe] };

  it('moves happiness halfway to comfort and pays the bills', () => {
    const zh = resident(zheztyrnak, 'e1', { happiness: 50 });
    const result = simulateDay({ ...base, residents: [zh] }, { rngFor: always(0.99) });

    const update = result.residentUpdates[0];
    assert.equal(update.comfort, 90);
    assert.equal(update.happiness, 70); // 50 + (90 − 50) / 2
    assert.equal(result.fed, true);
    assert.equal(result.income, 42); // rare 60 × 70 %
    assert.equal(result.expenses, 24 + 25); // feed 24 + upkeep (security 5 × 5)
    assert.equal(result.coinsAfter, 1000 + 42 - 49);
    assert.equal(result.nextDay, 4);
    assert.deepEqual(result.events, []);
  });

  it('starves everyone when money runs out, and never goes below zero coins', () => {
    const zh = resident(zheztyrnak, 'e1', { happiness: 50 });
    const result = simulateDay({ ...base, coins: 10, residents: [zh] }, { rngFor: always(0.99) });
    assert.equal(result.fed, false);
    assert.equal(result.residentUpdates[0].happiness, 50); // +20 towards comfort, −20 hunger
    assert.equal(result.expenses, 25); // only upkeep is paid
    assert.equal(result.coinsAfter, 15); // 10 + 30 income − 25
    assert.equal(result.events[0].type, 'hunger');

    const broke = simulateDay({ ...base, coins: 0, enclosures: [{ ...steppe, security: 5 }], residents: [] });
    assert.equal(broke.coinsAfter, 0);
  });

  it('lets very unhappy creatures escape, frees space and charges a fine', () => {
    const awful = { id: 'e1', biome: 'forest', area: 100, temperature: 60, security: 5 };
    const zh = resident(zheztyrnak, 'e1', { happiness: 10 });
    // happiness 10 → 5; escape chance (25 − 5) × 3 % = 60 %; random 0.5 < 0.6 → escapes
    const result = simulateDay({ ...base, enclosures: [awful], residents: [zh] }, { rngFor: always(0.5) });

    assert.deepEqual(result.escapedIds, [zh.id]);
    assert.equal(result.residentUpdates[0].status, 'escaped');
    assert.equal(result.penalties, 150); // danger 5 × 30
    assert.equal(result.income, 0);
    assert.equal(result.coinsAfter, 1000 - 49 - 150);
    assert.deepEqual(result.enclosureUpdates, [{ id: 'e1', residentCount: 0, occupiedSpace: 0 }]);
    assert.equal(result.avgHappiness, null);
    assert.ok(result.events.some((e) => e.type === 'escape'));
  });

  it('halves the escape chance when security is above the creature danger', () => {
    const awful = (security) => ({ id: 'e1', biome: 'forest', area: 100, temperature: 60, security });
    const wolf = () => resident(kokBori, 'e1', { happiness: 10 }); // danger 3; chance 60 % or 30 %
    const strong = simulateDay({ ...base, enclosures: [awful(5)], residents: [wolf()] }, { rngFor: always(0.5) });
    const exact = simulateDay({ ...base, enclosures: [awful(3)], residents: [wolf()] }, { rngFor: always(0.5) });
    assert.deepEqual(strong.escapedIds, []);
    assert.equal(exact.escapedIds.length, 1);
  });

  it('adds rare random moods', () => {
    const zh = resident(zheztyrnak, 'e1', { happiness: 50 });
    const up = simulateDay({ ...base, residents: [zh] }, { rngFor: sequence(0.05, 0.2) });
    const down = simulateDay({ ...base, residents: [zh] }, { rngFor: sequence(0.05, 0.8) });
    assert.equal(up.residentUpdates[0].happiness, 78);
    assert.equal(down.residentUpdates[0].happiness, 62);
    assert.equal(up.events[0].type, 'mood-up');
    assert.equal(down.events[0].type, 'mood-down');
  });

  it('skips residents that are no longer active and is reproducible with the real generator', () => {
    const residents = [
      resident(zheztyrnak, 'e1', { happiness: 40 }),
      resident(kokBori, 'e1', { happiness: 30, status: 'escaped' }),
    ];
    const first = simulateDay({ ...base, residents });
    const second = simulateDay({ ...base, residents });
    assert.deepEqual(first, second);
    assert.equal(first.residentUpdates.length, 1);
  });
});

describe('enclosure rules', () => {
  const valid = normalizeEnclosureInput({
    name: '  Ночная   степь ', biome: 'steppe', area: '400', temperature: '20', security: '5', notes: '',
  });

  it('normalizes form input', () => {
    assert.deepEqual(valid, { name: 'Ночная степь', biome: 'steppe', area: 400, temperature: 20, security: 5, notes: '' });
  });

  it('accepts a valid enclosure', () => {
    assert.deepEqual(validateEnclosure(valid), { isValid: true, errors: {} });
  });

  it('rejects bad fields with a message per field', () => {
    const bad = normalizeEnclosureInput({ name: 'Ab', biome: 'moon', area: '10', temperature: '20.5', security: '9', notes: 'x'.repeat(301) });
    const { isValid, errors } = validateEnclosure(bad);
    assert.equal(isValid, false);
    assert.deepEqual(Object.keys(errors).sort(), ['area', 'biome', 'name', 'notes', 'security', 'temperature']);
  });

  it('requires a unique name, ignoring case', () => {
    assert.ok(validateEnclosure(valid, { otherNames: ['НОЧНАЯ СТЕПЬ'] }).errors.name);
  });

  it('does not let area or security drop below what residents need', () => {
    const residents = [resident(zheztyrnak), resident(kokBori)];
    const { errors } = validateEnclosure({ ...valid, area: 200, security: 4 }, { residents });
    assert.match(errors.area, /240 м²/);
    assert.match(errors.security, /не ниже 5: здесь живёт Жезтырнак/);
  });

  it('warns when a biome or temperature change hurts residents', () => {
    const warnings = enclosureChangeWarnings({ ...valid, biome: 'forest', temperature: 50 }, [resident(zheztyrnak)]);
    assert.equal(warnings.length, 2);
  });
});
