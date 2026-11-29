/**
 * Every number the sanctuary rules use, in one place.
 * The rules themselves live next to this file (comfort.js, compatibility.js, simulation.js).
 */

export const START_COINS = 1000;

/** One-off price to settle a creature, by rarity. */
export const ADOPTION_FEE = { common: 50, uncommon: 120, rare: 250, legendary: 500 };

/** Visitor income per day from a creature at 100 % happiness, by rarity. */
export const BASE_INCOME = { common: 15, uncommon: 30, rare: 60, legendary: 120 };

/** Daily upkeep of an enclosure = security level × this. */
export const UPKEEP_PER_SECURITY_LEVEL = 5;

/** Fine for an escape = creature danger × this. */
export const ESCAPE_PENALTY_PER_DANGER = 30;

/** Happiness lost by every resident on a day without food. */
export const HUNGER_PENALTY = 20;

/** Below this happiness a creature may escape. */
export const ESCAPE_THRESHOLD = 25;
/** Escape chance per happiness point below the threshold (at 0 happiness: 25 × 3 % = 75 %). */
export const ESCAPE_CHANCE_PER_POINT = 0.03;

/** Each day happiness moves this share of the way towards comfort. */
export const HAPPINESS_ADJUST_RATE = 0.5;

/** Chance of a random good or bad mood on a day, and its size. */
export const MOOD_EVENT_CHANCE = 0.1;
export const MOOD_EVENT_SIZE = 8;

/** Happiness at or above this counts as "happy" on the dashboard. */
export const HAPPY_THRESHOLD = 60;

/** Comfort score parts, see calcComfort. */
export const COMFORT = {
  base: 60,
  primaryBiome: 10,
  foreignBiome: -25,
  temperatureOk: 10,
  perDegreeOutside: -2,
  maxTemperaturePenalty: -30,
  roomy: 10,
  cramped: -10,
  overcrowded: -20,
  solitaryWithNeighbors: -15,
  herdAlone: -15,
  pairTogether: 10,
  temperamentConflict: -10,
  activityMismatch: -5,
};

/** Validation limits for the enclosure form. */
export const ENCLOSURE_LIMITS = {
  nameMin: 3,
  nameMax: 40,
  areaMin: 50,
  areaMax: 5000,
  temperatureMin: -40,
  temperatureMax: 60,
  securityMin: 1,
  securityMax: 5,
  notesMax: 300,
};
