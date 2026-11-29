import { HABITATS, LABELS } from '../../shared/creatureSchema.js';
import { ENCLOSURE_LIMITS as L } from './constants.js';
import { temperatureDistance } from './comfort.js';
import { occupiedSpace } from './economy.js';

const isWholeNumber = (value) => Number.isInteger(value);

/** Form values (strings) → typed enclosure fields. Bad numbers become NaN and fail validation. */
export function normalizeEnclosureInput(values) {
  const toNumber = (value) => (value === '' || value === null || value === undefined ? NaN : Number(value));
  return {
    name: String(values.name ?? '').trim().replace(/\s+/g, ' '),
    biome: values.biome ?? '',
    area: toNumber(values.area),
    temperature: toNumber(values.temperature),
    security: toNumber(values.security),
    notes: String(values.notes ?? '').trim(),
  };
}

/**
 * Validates an enclosure for create and update.
 *
 * @param values          normalized fields (see normalizeEnclosureInput)
 * @param options.otherNames  names of the user's other enclosures (names must be unique)
 * @param options.residents   active residents of THIS enclosure (empty when creating)
 * @returns {{ isValid: boolean, errors: Record<string, string> }} one message per invalid field
 */
export function validateEnclosure(values, { otherNames = [], residents = [] } = {}) {
  const errors = {};
  const creatures = residents.map((resident) => resident.creature);

  if (values.name.length < L.nameMin || values.name.length > L.nameMax) {
    errors.name = `Название — от ${L.nameMin} до ${L.nameMax} символов.`;
  } else if (otherNames.some((name) => name.trim().toLowerCase() === values.name.toLowerCase())) {
    errors.name = 'Вольер с таким названием уже есть.';
  }

  if (!HABITATS.includes(values.biome)) {
    errors.biome = 'Выберите биом.';
  }

  const needed = occupiedSpace(creatures);
  if (!isWholeNumber(values.area) || values.area < L.areaMin || values.area > L.areaMax) {
    errors.area = `Площадь — целое число от ${L.areaMin} до ${L.areaMax} м².`;
  } else if (values.area < needed) {
    errors.area = `Жильцам нужно ${needed} м², меньше сделать нельзя.`;
  }

  if (!isWholeNumber(values.temperature) || values.temperature < L.temperatureMin || values.temperature > L.temperatureMax) {
    errors.temperature = `Температура — целое число от ${L.temperatureMin} до ${L.temperatureMax} °C.`;
  }

  const mostDangerous = creatures.reduce((top, creature) => (!top || creature.danger > top.danger ? creature : top), null);
  if (!isWholeNumber(values.security) || values.security < L.securityMin || values.security > L.securityMax) {
    errors.security = `Уровень защиты — от ${L.securityMin} до ${L.securityMax}.`;
  } else if (mostDangerous && values.security < mostDangerous.danger) {
    errors.security = `Нужна защита не ниже ${mostDangerous.danger}: здесь живёт ${mostDangerous.name}.`;
  }

  if (values.notes.length > L.notesMax) {
    errors.notes = `Заметки — не длиннее ${L.notesMax} символов.`;
  }

  return { isValid: Object.keys(errors).length === 0, errors };
}

/**
 * Allowed changes that will make residents unhappy — shown in the form before saving.
 * @returns {string[]}
 */
export function enclosureChangeWarnings(values, residents = []) {
  const warnings = [];
  for (const { creature, nickname } of residents) {
    const name = nickname || creature.name;
    if (HABITATS.includes(values.biome) && !creature.habitats.includes(values.biome)) {
      warnings.push(`${name}: биом «${LABELS.habitat[values.biome]}» не подходит, счастье упадёт.`);
    }
    if (Number.isFinite(values.temperature) && temperatureDistance(creature, values.temperature) > 0) {
      warnings.push(`${name}: комфортно от ${creature.tempMin} до ${creature.tempMax} °C.`);
    }
  }
  return warnings;
}
