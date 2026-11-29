import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { db } from './firebase.js';
import { fromSnapshot } from './firestoreUtils.js';

/**
 * Favorite creatures of a signed-in user: users/{uid}/favorites/{creatureId}.
 *
 * Writes are not awaited by the UI: Firestore applies them to the local cache at once
 * (the heart fills immediately) and sends them when online — so favorites work offline too.
 *
 * @typedef {Object} Favorite
 * @property {number} creatureId
 * @property {string} name
 * @property {string} mythology
 * @property {string} rarity
 * @property {string} note      up to 200 characters, editable
 * @property {number} addedAt   ms
 */

const favoritesCollection = (uid) => collection(db, 'users', uid, 'favorites');
const favoriteRef = (uid, creatureId) => doc(db, 'users', uid, 'favorites', String(creatureId));

/** The fields of a creature kept in a favorite, so the list shows without the catalog API. */
export function toFavorite(creature, note = '') {
  return {
    creatureId: creature.id,
    name: creature.name,
    mythology: creature.mythology,
    rarity: creature.rarity,
    note,
  };
}

export function subscribeToFavorites(uid, onChange, onError) {
  return onSnapshot(
    favoritesCollection(uid),
    (snapshot) => onChange(
      snapshot.docs.map(fromSnapshot).sort((a, b) => (b.addedAt ?? 0) - (a.addedAt ?? 0)),
    ),
    onError,
  );
}

export function addFavorite(uid, favorite) {
  return setDoc(favoriteRef(uid, favorite.creatureId), { ...favorite, addedAt: serverTimestamp() });
}

export function removeFavorite(uid, creatureId) {
  return deleteDoc(favoriteRef(uid, creatureId));
}

export function updateFavoriteNote(uid, creatureId, note) {
  return updateDoc(favoriteRef(uid, creatureId), { note: note.trim().slice(0, 200) });
}

/**
 * Moves a guest's favorites into the account after sign-in.
 * Creatures already in the account's favorites are left as they are (their notes are kept).
 * @returns {Promise<number>} how many were added
 */
export async function mergeGuestFavorites(uid, guestItems) {
  if (guestItems.length === 0) return 0;
  const existing = new Set((await getDocs(favoritesCollection(uid))).docs.map((d) => d.id));
  const toAdd = guestItems.filter((item) => !existing.has(String(item.creatureId)));
  if (toAdd.length === 0) return 0;

  const batch = writeBatch(db);
  for (const item of toAdd) {
    batch.set(favoriteRef(uid, item.creatureId), {
      creatureId: item.creatureId,
      name: item.name,
      mythology: item.mythology,
      rarity: item.rarity,
      note: (item.note ?? '').slice(0, 200),
      addedAt: serverTimestamp(),
    });
  }
  await batch.commit();
  return toAdd.length;
}
