/**
 * The only place in the app that touches localStorage (ESLint forbids it in UI code).
 * Guests keep their favorites here until they sign in; then they are moved to their account.
 */

const FAVORITES_KEY = 'mythkeeper:guest-favorites';
const MAX_ITEMS = 200;

function storage() {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null; // blocked (e.g. some private modes)
  }
}

const isFavorite = (item) => item
  && Number.isInteger(item.creatureId)
  && typeof item.name === 'string'
  && typeof item.note === 'string';

/** @returns {Array<{ creatureId: number, name: string, mythology: string, rarity: string, note: string, addedAt: number }>} */
export function readGuestFavorites() {
  try {
    const parsed = JSON.parse(storage()?.getItem(FAVORITES_KEY) ?? '[]');
    return Array.isArray(parsed) ? parsed.filter(isFavorite).slice(0, MAX_ITEMS) : [];
  } catch {
    return []; // corrupted value: start over rather than crash
  }
}

export function writeGuestFavorites(items) {
  try {
    storage()?.setItem(FAVORITES_KEY, JSON.stringify(items.slice(0, MAX_ITEMS)));
  } catch {
    // Storage full or blocked: favorites just won't survive a reload.
  }
}

export function clearGuestFavorites() {
  try {
    storage()?.removeItem(FAVORITES_KEY);
  } catch {
    // nothing to do
  }
}
