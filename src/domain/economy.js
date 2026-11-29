import {
  ADOPTION_FEE,
  BASE_INCOME,
  ESCAPE_PENALTY_PER_DANGER,
  UPKEEP_PER_SECURITY_LEVEL,
} from './constants.js';

export const adoptionFee = (rarity) => ADOPTION_FEE[rarity];

export const upkeepCost = (enclosure) => enclosure.security * UPKEEP_PER_SECURITY_LEVEL;

export const escapePenalty = (creature) => creature.danger * ESCAPE_PENALTY_PER_DANGER;

/** Income a resident brings today, proportional to its happiness. */
export const residentIncome = (resident) => Math.round((BASE_INCOME[resident.creature.rarity] * resident.happiness) / 100);

export const sum = (values) => values.reduce((total, value) => total + value, 0);

/** Fields of a creature a resident keeps, so the sanctuary works without the catalog API (and offline). */
export function toCreatureSnapshot(creature) {
  const {
    name, mythology, type, habitats, diet, temperament, size, danger, rarity,
    activity, social, tempMin, tempMax, spaceNeed, feedCost,
  } = creature;
  return {
    name, mythology, type, habitats: [...habitats], diet, temperament, size, danger, rarity,
    activity, social, tempMin, tempMax, spaceNeed, feedCost,
  };
}

/** Area taken by a list of creature snapshots, m². */
export const occupiedSpace = (creatures) => sum(creatures.map((creature) => creature.spaceNeed));

/** Daily running costs of the whole sanctuary. */
export function dailyCosts(enclosures, activeResidents) {
  const feed = sum(activeResidents.map((resident) => resident.creature.feedCost));
  const upkeep = sum(enclosures.map(upkeepCost));
  return { feed, upkeep, total: feed + upkeep };
}
