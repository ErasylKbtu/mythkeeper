import { LABELS } from '../../shared/creatureSchema.js';
import { activitiesClash, calcComfort, isHostile, temperatureDistance } from './comfort.js';
import { adoptionFee, occupiedSpace } from './economy.js';

const habitatList = (habitats) => habitats.map((h) => LABELS.habitat[h].toLowerCase()).join(', ');
const nameList = (creatures) => creatures.map((c) => c.name).join(', ');

/**
 * Can `creature` be settled in `enclosure`?
 *
 * Errors block settling; warnings are allowed but lower happiness.
 * Every problem has a `code` (for tests and UI icons) and a `message` for the user.
 *
 * @param creature   full creature from the catalog (needs `id`)
 * @param enclosure  { id, biome, area, temperature, security }
 * @param options.residents  all residents of the sanctuary (any status)
 * @param options.coins      current balance
 */
export function checkCompatibility(creature, enclosure, { residents = [], coins = 0 } = {}) {
  const active = residents.filter((resident) => resident.status === 'active');
  const neighbors = active
    .filter((resident) => resident.enclosureId === enclosure.id)
    .map((resident) => resident.creature);

  const errors = [];
  const warnings = [];
  const fee = adoptionFee(creature.rarity);

  // ---- Errors ----
  if (!creature.habitats.includes(enclosure.biome)) {
    errors.push({
      code: 'biome',
      message: `${creature.name} живёт в местах: ${habitatList(creature.habitats)}. Биом вольера — ${LABELS.habitat[enclosure.biome].toLowerCase()}.`,
    });
  }

  if (enclosure.security < creature.danger) {
    errors.push({
      code: 'security',
      message: `Нужна защита не ниже ${creature.danger}, у вольера — ${enclosure.security}.`,
    });
  }

  const free = enclosure.area - occupiedSpace(neighbors);
  if (creature.spaceNeed > free) {
    errors.push({
      code: 'space',
      message: `Не хватает места: нужно ${creature.spaceNeed} м², свободно ${Math.max(0, free)} м².`,
    });
  }

  const preyOrPredators = neighbors.filter((neighbor) =>
    (creature.diet === 'carnivore' && neighbor.diet === 'herbivore')
    || (creature.diet === 'herbivore' && neighbor.diet === 'carnivore'));
  if (preyOrPredators.length > 0) {
    const self = creature.diet === 'carnivore' ? 'хищник' : 'травоядное';
    const others = creature.diet === 'carnivore' ? 'травоядные' : 'хищники';
    errors.push({
      code: 'predator-prey',
      message: `${creature.name} — ${self}, а в вольере ${others}: ${nameList(preyOrPredators)}.`,
    });
  }

  if (coins < fee) {
    errors.push({ code: 'coins', message: `Не хватает монет: нужно ${fee}, есть ${coins}.` });
  }

  if (creature.rarity === 'legendary' && active.some((resident) => resident.creatureId === creature.id)) {
    errors.push({
      code: 'legendary-duplicate',
      message: `${creature.name} уже живёт в заповеднике. Легендарное существо может быть только одно.`,
    });
  }

  // ---- Warnings ----
  const degreesOff = temperatureDistance(creature, enclosure.temperature);
  if (degreesOff > 0) {
    warnings.push({
      code: 'temperature',
      message: `Температура вольера ${enclosure.temperature} °C, а ${creature.name} комфортно от ${creature.tempMin} до ${creature.tempMax} °C.`,
    });
  }

  if (creature.social === 'solitary' && neighbors.length > 0) {
    warnings.push({ code: 'solitary', message: `${creature.name} — одиночка и будет недоволен соседями.` });
  }
  if (creature.social === 'herd' && neighbors.length === 0) {
    warnings.push({ code: 'herd-alone', message: `${creature.name} привык жить группой и будет скучать один.` });
  }

  const lonelyNeighbors = neighbors.filter((neighbor) => neighbor.social === 'solitary');
  if (lonelyNeighbors.length > 0) {
    warnings.push({ code: 'neighbor-solitary', message: `Соседям-одиночкам станет хуже: ${nameList(lonelyNeighbors)}.` });
  }

  if (isHostile(creature)) {
    const rivals = neighbors.filter(isHostile);
    if (rivals.length > 0) {
      warnings.push({ code: 'temperament', message: `Возможны стычки с соседями: ${nameList(rivals)}.` });
    }
  }

  const clashes = neighbors.filter((neighbor) => activitiesClash(creature.activity, neighbor.activity));
  if (clashes.length > 0) {
    warnings.push({ code: 'activity', message: `Другой режим дня у соседей: ${nameList(clashes)}.` });
  }

  const comfort = calcComfort(creature, enclosure, neighbors);

  return {
    canSettle: errors.length === 0,
    errors,
    warnings,
    fee,
    predictedComfort: comfort.score,
    comfortFactors: comfort.factors,
  };
}
