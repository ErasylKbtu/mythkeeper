import { LABELS } from '../../shared/creatureSchema.js';
import { ESCAPE_THRESHOLD, HAPPY_THRESHOLD } from './constants.js';
import { dailyCosts, residentIncome, sum } from './economy.js';

/** Happiness groups shown on the dashboard. */
export const HAPPINESS_BUCKETS = [
  { key: 'happy', label: 'Счастливы', hint: `${HAPPY_THRESHOLD}% и выше`, test: (h) => h >= HAPPY_THRESHOLD },
  { key: 'ok', label: 'Терпимо', hint: `${ESCAPE_THRESHOLD}–${HAPPY_THRESHOLD - 1}%`, test: (h) => h >= ESCAPE_THRESHOLD && h < HAPPY_THRESHOLD },
  { key: 'risk', label: 'Могут сбежать', hint: `ниже ${ESCAPE_THRESHOLD}%`, test: (h) => h < ESCAPE_THRESHOLD },
];

export const bucketOf = (happiness) => HAPPINESS_BUCKETS.find((bucket) => bucket.test(happiness)).key;

const HISTORY_DAYS = 14;

/**
 * Every number on the dashboard, computed from the real sanctuary data.
 * Pure function: the page only renders what this returns.
 *
 * @param data.profile     { coins, day, stats }
 * @param data.enclosures  enclosures
 * @param data.residents   all residents (any status)
 * @param data.journal     journal entries, newest first
 */
export function buildDashboard({ profile, enclosures, residents, journal }) {
  const active = residents.filter((resident) => resident.status === 'active');
  const costs = dailyCosts(enclosures, active);
  const expectedIncome = sum(active.map(residentIncome));
  const lastDay = journal[0] ?? null;

  const stats = {
    residents: active.length,
    enclosures: enclosures.length,
    avgHappiness: active.length > 0 ? Math.round(sum(active.map((r) => r.happiness)) / active.length) : null,
    coins: profile?.coins ?? 0,
    lastDayNet: lastDay ? lastDay.coinsAfter - lastDay.coinsBefore : null,
    dailyCosts: costs.total,
    feedCost: costs.feed,
    upkeepCost: costs.upkeep,
    expectedIncome,
    expectedNet: expectedIncome - costs.total,
    escaped: residents.filter((r) => r.status === 'escaped').length,
    released: residents.filter((r) => r.status === 'released').length,
    daysLived: Math.max(0, (profile?.day ?? 1) - 1),
  };

  // Breakdown 1: residents by mythology (largest first).
  const mythologyCounts = active.reduce((counts, r) => {
    counts[r.creature.mythology] = (counts[r.creature.mythology] ?? 0) + 1;
    return counts;
  }, {});
  const byMythology = Object.entries(mythologyCounts)
    .map(([key, count]) => ({ key, label: LABELS.mythology[key], count }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, 'ru'));

  // Breakdown 2: enclosures by how full they are.
  const byEnclosure = enclosures
    .map((enclosure) => {
      const inside = active.filter((r) => r.enclosureId === enclosure.id);
      const used = sum(inside.map((r) => r.creature.spaceNeed));
      return {
        id: enclosure.id,
        name: enclosure.name,
        biome: enclosure.biome,
        residents: inside.length,
        used,
        area: enclosure.area,
        fill: enclosure.area > 0 ? Math.round((used / enclosure.area) * 100) : 0,
      };
    })
    .sort((a, b) => b.fill - a.fill || a.name.localeCompare(b.name, 'ru'));

  // Breakdown 3: residents by happiness group.
  const byHappiness = HAPPINESS_BUCKETS.map(({ key, label, hint }) => ({
    key,
    label,
    hint,
    count: active.filter((r) => bucketOf(r.happiness) === key).length,
  }));

  // Balance change for the last 14 days, oldest first.
  const history = journal
    .slice(0, HISTORY_DAYS)
    .map((entry) => ({
      day: entry.day,
      net: entry.coinsAfter - entry.coinsBefore,
      income: entry.income,
      expenses: entry.expenses,
      penalties: entry.penalties ?? 0,
      escaped: entry.escapedCount ?? 0,
      fed: entry.fed,
    }))
    .reverse();

  const atRisk = active
    .filter((r) => r.happiness < ESCAPE_THRESHOLD)
    .sort((a, b) => a.happiness - b.happiness);

  return { stats, byMythology, byEnclosure, byHappiness, history, atRisk };
}
