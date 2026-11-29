import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { CREATURES } from '../api/_data/creatures.js';
import { bucketOf, buildDashboard } from '../src/domain/dashboardStats.js';
import { toCreatureSnapshot } from '../src/domain/economy.js';

const bySlug = (slug) => CREATURES.find((c) => c.slug === slug);
const resident = (id, slug, enclosureId, happiness, status = 'active') => ({
  id, creatureId: bySlug(slug).id, creature: toCreatureSnapshot(bySlug(slug)), enclosureId, nickname: '', happiness, status,
});

const enclosures = [
  { id: 'e1', name: 'Степь', biome: 'steppe', area: 400, temperature: 20, security: 5 },
  { id: 'e2', name: 'Горы', biome: 'mountains', area: 2000, temperature: 0, security: 3 },
];
const residents = [
  resident('r1', 'zheztyrnak', 'e1', 80), // kazakh, rare, 120 m², feed 24
  resident('r2', 'kok-bori', 'e1', 20), // turkic, rare, 120 m², feed 24
  resident('r3', 'samruk', 'e2', 50), // kazakh, legendary, 800 m², feed 60
  resident('r4', 'tulpar', null, 40, 'escaped'),
  resident('r5', 'peri', null, 40, 'released'),
];
const journal = [
  { day: 3, coinsBefore: 900, coinsAfter: 950, income: 150, expenses: 100, penalties: 0, escapedCount: 0, fed: true },
  { day: 2, coinsBefore: 1000, coinsAfter: 900, income: 50, expenses: 100, penalties: 50, escapedCount: 1, fed: true },
];

const dashboard = buildDashboard({ profile: { coins: 950, day: 4 }, enclosures, residents, journal });

describe('buildDashboard', () => {
  it('computes the headline statistics from active residents only', () => {
    const { stats } = dashboard;
    assert.equal(stats.residents, 3);
    assert.equal(stats.enclosures, 2);
    assert.equal(stats.avgHappiness, 50); // (80 + 20 + 50) / 3
    assert.equal(stats.lastDayNet, 50);
    assert.equal(stats.feedCost, 24 + 24 + 60);
    assert.equal(stats.upkeepCost, 25 + 15);
    assert.equal(stats.dailyCosts, 148);
    // income = rare 60×80% + rare 60×20% + legendary 120×50% = 48 + 12 + 60
    assert.equal(stats.expectedIncome, 120);
    assert.equal(stats.expectedNet, 120 - 148);
    assert.equal(stats.escaped, 1);
    assert.equal(stats.released, 1);
    assert.equal(stats.daysLived, 3);
  });

  it('breaks residents down by mythology, largest group first', () => {
    assert.deepEqual(dashboard.byMythology.map((m) => [m.key, m.count]), [['kazakh', 2], ['turkic', 1]]);
  });

  it('breaks enclosures down by fill, fullest first', () => {
    assert.deepEqual(dashboard.byEnclosure.map((e) => [e.id, e.used, e.fill]), [['e1', 240, 60], ['e2', 800, 40]]);
  });

  it('groups residents by happiness and lists those at risk', () => {
    assert.deepEqual(dashboard.byHappiness.map((b) => [b.key, b.count]), [['happy', 1], ['ok', 1], ['risk', 1]]);
    assert.deepEqual(dashboard.atRisk.map((r) => r.id), ['r2']);
    assert.deepEqual([bucketOf(60), bucketOf(59), bucketOf(25), bucketOf(24)], ['happy', 'ok', 'ok', 'risk']);
  });

  it('turns the journal into a chronological balance history', () => {
    assert.deepEqual(dashboard.history.map((d) => [d.day, d.net]), [[2, -100], [3, 50]]);
  });

  it('handles an empty sanctuary', () => {
    const empty = buildDashboard({ profile: { coins: 1000, day: 1 }, enclosures: [], residents: [], journal: [] });
    assert.equal(empty.stats.avgHappiness, null);
    assert.equal(empty.stats.lastDayNet, null);
    assert.deepEqual(empty.byMythology, []);
    assert.deepEqual(empty.history, []);
  });
});
