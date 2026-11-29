import { COMFORT } from './constants.js';
import { occupiedSpace, sum } from './economy.js';

const isHostile = (creature) => creature.temperament === 'aggressive' || creature.temperament === 'territorial';

/** Crepuscular (twilight) creatures get along with both day and night neighbours. */
function activitiesClash(a, b) {
  if (a === 'crepuscular' || b === 'crepuscular') return false;
  return a !== b;
}

function temperatureDistance(creature, temperature) {
  if (temperature < creature.tempMin) return creature.tempMin - temperature;
  if (temperature > creature.tempMax) return temperature - creature.tempMax;
  return 0;
}

/**
 * How comfortable a creature is in an enclosure with given neighbours, 0–100.
 * Happiness moves towards this number every day.
 *
 * Returns the score and the list of reasons, so the UI can explain it:
 * `{ score: 80, factors: [{ label: 'Родной биом', delta: 10 }, …] }`.
 *
 * @param creature   creature (or resident snapshot) being evaluated
 * @param enclosure  { biome, area, temperature }
 * @param neighbors  snapshots of the other creatures in the same enclosure
 */
export function calcComfort(creature, enclosure, neighbors = []) {
  const factors = [];
  const add = (label, delta) => {
    if (delta !== 0) factors.push({ label, delta });
  };

  // Biome
  if (!creature.habitats.includes(enclosure.biome)) add('Чужой биом', COMFORT.foreignBiome);
  else if (creature.habitats[0] === enclosure.biome) add('Родной биом', COMFORT.primaryBiome);

  // Temperature
  const degreesOff = temperatureDistance(creature, enclosure.temperature);
  if (degreesOff === 0) {
    add('Подходящая температура', COMFORT.temperatureOk);
  } else {
    const penalty = Math.max(COMFORT.maxTemperaturePenalty, degreesOff * COMFORT.perDegreeOutside);
    add(`Температура на ${degreesOff}° вне нормы`, penalty);
  }

  // Space
  const occupied = creature.spaceNeed + occupiedSpace(neighbors);
  if (occupied > enclosure.area) add('Вольер переполнен', COMFORT.overcrowded);
  else if (enclosure.area >= occupied * 1.5) add('Просторно', COMFORT.roomy);
  else if (enclosure.area - occupied < enclosure.area * 0.1) add('Тесно', COMFORT.cramped);

  // Company
  if (creature.social === 'solitary' && neighbors.length > 0) add('Одиночке мешают соседи', COMFORT.solitaryWithNeighbors);
  if (creature.social === 'herd' && neighbors.length === 0) add('Скучает без сородичей', COMFORT.herdAlone);
  if (creature.social === 'pair' && neighbors.length === 1) add('Живёт парой', COMFORT.pairTogether);

  if (isHostile(creature)) {
    const rivals = neighbors.filter(isHostile).length;
    if (rivals > 0) add(`Соперничает с соседями (${rivals})`, rivals * COMFORT.temperamentConflict);
  }

  if (neighbors.some((neighbor) => activitiesClash(creature.activity, neighbor.activity))) {
    add('Соседи живут в другом режиме дня', COMFORT.activityMismatch);
  }

  const score = Math.min(100, Math.max(0, COMFORT.base + sum(factors.map((f) => f.delta))));
  return { score, factors };
}

export { isHostile, activitiesClash, temperatureDistance };
