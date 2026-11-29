/**
 * Creature data model shared by the API (api/) and the app (src/).
 *
 * @typedef {Object} Creature
 * @property {number} id              Stable numeric id, used in /creatures/:id
 * @property {string} slug            Latin identifier, e.g. "zheztyrnak"
 * @property {string} name            Russian name
 * @property {string} nameOriginal    Name in the original language
 * @property {Mythology} mythology
 * @property {CreatureType} type
 * @property {Habitat[]} habitats     1–2 habitats, the first one is the main habitat
 * @property {Diet} diet
 * @property {Temperament} temperament
 * @property {Size} size
 * @property {number} danger          1 (harmless) … 5 (deadly)
 * @property {Rarity} rarity
 * @property {Activity} activity
 * @property {Social} social
 * @property {number} tempMin         Comfortable temperature, °C
 * @property {number} tempMax
 * @property {number} spaceNeed       Area needed in an enclosure, m²
 * @property {number} feedCost        Coins per day
 * @property {string} description
 * @property {string|null} image
 * @property {string|null} imageCredit
 * @property {string|null} imageLicense
 *
 * @typedef {Pick<Creature, 'id'|'slug'|'name'|'nameOriginal'|'mythology'|'type'|'habitats'|'diet'|'size'|'danger'|'rarity'|'image'>} CreatureSummary
 *   The short form returned by the list endpoint.
 */

export const MYTHOLOGIES = [
  'kazakh', 'turkic', 'japanese', 'chinese', 'slavic', 'celtic',
  'greek', 'norse', 'arabian', 'mesoamerican', 'african', 'hindu',
];
export const CREATURE_TYPES = ['beast', 'bird', 'dragon', 'spirit', 'humanoid', 'aquatic', 'insectoid'];
export const HABITATS = ['steppe', 'mountains', 'forest', 'swamp', 'lake', 'sea', 'desert', 'tundra', 'caves', 'ruins'];
export const DIETS = ['carnivore', 'herbivore', 'omnivore', 'ethereal'];
export const TEMPERAMENTS = ['docile', 'neutral', 'territorial', 'aggressive'];
export const SIZES = ['tiny', 'small', 'medium', 'large', 'huge'];
export const RARITIES = ['common', 'uncommon', 'rare', 'legendary'];
export const ACTIVITIES = ['diurnal', 'nocturnal', 'crepuscular'];
export const SOCIAL_TYPES = ['solitary', 'pair', 'herd'];

export const DANGER_MIN = 1;
export const DANGER_MAX = 5;

/** Ordinal positions used for sorting by size and rarity. */
export const SIZE_ORDER = Object.fromEntries(SIZES.map((size, index) => [size, index]));
export const RARITY_ORDER = Object.fromEntries(RARITIES.map((rarity, index) => [rarity, index]));

/** Area a creature of each size needs in an enclosure, m². */
export const SPACE_NEED = { tiny: 20, small: 50, medium: 120, large: 300, huge: 800 };

/** Daily feed cost: base by size × multiplier by diet. */
export const FEED_BASE = { tiny: 5, small: 10, medium: 20, large: 35, huge: 60 };
export const DIET_FEED_MULTIPLIER = { carnivore: 1.2, omnivore: 1, herbivore: 0.8, ethereal: 0.5 };

/** Default comfortable temperature range by main habitat, °C. */
export const HABITAT_CLIMATE = {
  steppe: [-10, 40],
  mountains: [-25, 20],
  forest: [-5, 30],
  swamp: [5, 35],
  lake: [0, 30],
  sea: [0, 30],
  desert: [10, 50],
  tundra: [-40, 10],
  caves: [0, 25],
  ruins: [-5, 35],
};

/** List endpoint: filters accepted as query parameters and their allowed values. */
export const FILTER_FIELDS = {
  mythology: MYTHOLOGIES,
  type: CREATURE_TYPES,
  habitat: HABITATS,
  diet: DIETS,
  size: SIZES,
  rarity: RARITIES,
  activity: ACTIVITIES,
};

export const SORT_FIELDS = ['name', 'danger', 'rarity', 'size', 'feedCost'];
export const SORT_ORDERS = ['asc', 'desc'];
export const PAGE_SIZES = [6, 12, 24, 48];
export const DEFAULT_PAGE_SIZE = 12;

/** Russian labels for every enum value. */
export const LABELS = {
  mythology: {
    kazakh: 'Казахская',
    turkic: 'Тюркская',
    japanese: 'Японская',
    chinese: 'Китайская',
    slavic: 'Славянская',
    celtic: 'Кельтская',
    greek: 'Греческая',
    norse: 'Скандинавская',
    arabian: 'Арабская и персидская',
    mesoamerican: 'Мезоамериканская',
    african: 'Африканская',
    hindu: 'Индийская',
  },
  type: {
    beast: 'Зверь',
    bird: 'Птица',
    dragon: 'Дракон или змей',
    spirit: 'Дух',
    humanoid: 'Человекоподобное',
    aquatic: 'Водное',
    insectoid: 'Членистоногое',
  },
  habitat: {
    steppe: 'Степь',
    mountains: 'Горы',
    forest: 'Лес',
    swamp: 'Болото',
    lake: 'Озеро и реки',
    sea: 'Море',
    desert: 'Пустыня',
    tundra: 'Тундра и снега',
    caves: 'Пещеры',
    ruins: 'Руины',
  },
  diet: {
    carnivore: 'Хищник',
    herbivore: 'Травоядное',
    omnivore: 'Всеядное',
    ethereal: 'Питается энергией',
  },
  temperament: {
    docile: 'Кроткий',
    neutral: 'Спокойный',
    territorial: 'Территориальный',
    aggressive: 'Агрессивный',
  },
  size: {
    tiny: 'Крошечный',
    small: 'Маленький',
    medium: 'Средний',
    large: 'Крупный',
    huge: 'Огромный',
  },
  rarity: {
    common: 'Обычный',
    uncommon: 'Необычный',
    rare: 'Редкий',
    legendary: 'Легендарный',
  },
  activity: {
    diurnal: 'Дневной',
    nocturnal: 'Ночной',
    crepuscular: 'Сумеречный',
  },
  social: {
    solitary: 'Одиночка',
    pair: 'Живёт парой',
    herd: 'Живёт группой',
  },
};

export const SORT_LABELS = {
  name: 'По имени',
  danger: 'По опасности',
  rarity: 'По редкости',
  size: 'По размеру',
  feedCost: 'По стоимости корма',
};
