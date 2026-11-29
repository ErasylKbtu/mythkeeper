import {
  ESCAPE_CHANCE_PER_POINT,
  ESCAPE_THRESHOLD,
  HAPPINESS_ADJUST_RATE,
  HUNGER_PENALTY,
  MOOD_EVENT_CHANCE,
  MOOD_EVENT_SIZE,
} from './constants.js';
import { calcComfort } from './comfort.js';
import { dailyCosts, escapePenalty, occupiedSpace, residentIncome, sum } from './economy.js';
import { createRng } from './rng.js';

const clamp = (value) => Math.min(100, Math.max(0, value));
const displayName = (resident) => resident.nickname || resident.creature.name;

/**
 * Lives one day in the sanctuary. Pure function: it does not save anything,
 * it returns what changed so the service can write it in one transaction.
 *
 * Order of the day:
 *  1. Is there money for food and upkeep? If not, nobody is fed (−20 happiness to all).
 *  2. Every resident's happiness moves halfway towards its comfort, plus a rare random mood.
 *  3. Residents below 25 happiness may escape (less likely if security is above their danger).
 *  4. Remaining residents bring income by happiness; costs and escape fines are paid.
 *
 * @param state.uid, state.day, state.coins
 * @param state.enclosures  [{ id, biome, area, temperature, security }]
 * @param state.residents   [{ id, creatureId, creature, enclosureId, nickname, happiness, status }]
 * @param options.rngFor    (residentId) => () => number in [0,1). Tests inject fixed numbers.
 */
export function simulateDay({ uid, day, coins, enclosures, residents }, { rngFor } = {}) {
  const randomFor = rngFor ?? ((residentId) => createRng(`${uid}:${day}:${residentId}`));
  const active = residents.filter((resident) => resident.status === 'active');
  const enclosureById = new Map(enclosures.map((enclosure) => [enclosure.id, enclosure]));

  const costs = dailyCosts(enclosures, active);
  const fed = coins >= costs.total;
  const events = [];
  if (!fed && active.length > 0) {
    events.push({ type: 'hunger', text: `Монет не хватило на корм (${costs.feed}). Все жильцы голодают: −${HUNGER_PENALTY} к счастью.` });
  }

  const residentUpdates = active.map((resident) => {
    const enclosure = enclosureById.get(resident.enclosureId);
    const neighbors = active
      .filter((other) => other.id !== resident.id && other.enclosureId === resident.enclosureId)
      .map((other) => other.creature);
    const comfort = enclosure ? calcComfort(resident.creature, enclosure, neighbors).score : 0;
    const random = randomFor(resident.id);

    const delta = Math.round((comfort - resident.happiness) * HAPPINESS_ADJUST_RATE);
    let mood = 0;
    if (random() < MOOD_EVENT_CHANCE) {
      mood = random() < 0.5 ? MOOD_EVENT_SIZE : -MOOD_EVENT_SIZE;
      events.push({
        type: mood > 0 ? 'mood-up' : 'mood-down',
        residentId: resident.id,
        text: mood > 0
          ? `${displayName(resident)} в отличном настроении (+${MOOD_EVENT_SIZE}).`
          : `${displayName(resident)} хандрит (−${MOOD_EVENT_SIZE}).`,
      });
    }
    const hunger = fed ? 0 : -HUNGER_PENALTY;
    const happiness = clamp(resident.happiness + delta + mood + hunger);

    let escaped = false;
    if (happiness < ESCAPE_THRESHOLD) {
      let chance = (ESCAPE_THRESHOLD - happiness) * ESCAPE_CHANCE_PER_POINT;
      if (enclosure && enclosure.security > resident.creature.danger) chance /= 2;
      escaped = random() < chance;
    }

    return {
      id: resident.id,
      enclosureId: resident.enclosureId,
      happinessBefore: resident.happiness,
      happiness,
      comfort,
      change: happiness - resident.happiness,
      status: escaped ? 'escaped' : 'active',
      resident,
    };
  });

  const escaped = residentUpdates.filter((update) => update.status === 'escaped');
  const remaining = residentUpdates.filter((update) => update.status === 'active');

  let penalties = 0;
  for (const update of escaped) {
    const fine = escapePenalty(update.resident.creature);
    penalties += fine;
    events.push({
      type: 'escape',
      residentId: update.id,
      text: `Побег: ${displayName(update.resident)} покидает заповедник. Штраф ${fine} монет.`,
    });
  }

  const income = sum(remaining.map((update) => residentIncome({ ...update.resident, happiness: update.happiness })));
  const expenses = fed ? costs.total : costs.upkeep;
  const coinsAfter = Math.max(0, coins + income - expenses - penalties);

  const enclosureUpdates = enclosures.map((enclosure) => {
    const inside = remaining.filter((update) => update.enclosureId === enclosure.id);
    return {
      id: enclosure.id,
      residentCount: inside.length,
      occupiedSpace: occupiedSpace(inside.map((update) => update.resident.creature)),
    };
  });

  return {
    day,
    nextDay: day + 1,
    fed,
    coinsBefore: coins,
    coinsAfter,
    income,
    expenses,
    costs,
    penalties,
    avgHappiness: remaining.length > 0
      ? Math.round(sum(remaining.map((update) => update.happiness)) / remaining.length)
      : null,
    residentUpdates: residentUpdates.map(({ resident: _omitted, ...update }) => update),
    escapedIds: escaped.map((update) => update.id),
    enclosureUpdates,
    events,
  };
}
