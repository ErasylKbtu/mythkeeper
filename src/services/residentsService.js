import { collection, onSnapshot } from 'firebase/firestore';
import { db } from './firebase.js';
import { fromSnapshot } from './firestoreUtils.js';

/**
 * Residents — creatures settled in the sanctuary (the third resource).
 * Path: users/{uid}/residents/{residentId}
 * Settling, moving, releasing and the day simulation live in sanctuaryService.js.
 *
 * @typedef {Object} Resident
 * @property {string} id
 * @property {number} creatureId    id in the catalog API
 * @property {Object} creature      snapshot of the creature fields the rules need
 * @property {string|null} enclosureId
 * @property {string} nickname
 * @property {number} happiness     0–100
 * @property {'active'|'escaped'|'released'} status
 * @property {number} settledDay
 * @property {number|null} leftDay
 */

/** Live list of all residents, including those who escaped or were released (for history). */
export function subscribeToResidents(uid, onChange, onError) {
  return onSnapshot(
    collection(db, 'users', uid, 'residents'),
    (snapshot) => onChange(snapshot.docs.map(fromSnapshot)),
    onError,
  );
}
