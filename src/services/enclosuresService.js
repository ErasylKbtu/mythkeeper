import {
  addDoc,
  collection,
  doc,
  increment,
  onSnapshot,
  serverTimestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { db } from './firebase.js';
import { assertOnline, fromSnapshot } from './firestoreUtils.js';
import { profileRef } from './profileService.js';

/**
 * Enclosures — the second entity, full CRUD.
 * Path: users/{uid}/enclosures/{enclosureId}
 *
 * @typedef {Object} Enclosure
 * @property {string} id
 * @property {string} name          3–40 characters, unique per user
 * @property {string} biome         one of HABITATS
 * @property {number} area          m², 50–5000
 * @property {number} temperature   °C, −40…60
 * @property {number} security      1–5
 * @property {string} notes         up to 300 characters
 * @property {number} residentCount kept up to date by the services
 * @property {number} occupiedSpace m² taken by residents, kept up to date by the services
 * @property {number} createdAt     ms
 * @property {number} updatedAt     ms
 */

const enclosuresCollection = (uid) => collection(db, 'users', uid, 'enclosures');
const enclosureRef = (uid, id) => doc(db, 'users', uid, 'enclosures', id);
const residentRef = (uid, id) => doc(db, 'users', uid, 'residents', id);

/** Only the fields a user can edit — counters are never taken from the form. */
function editableFields({ name, biome, area, temperature, security, notes }) {
  return { name, biome, area, temperature, security, notes };
}

/** Live list of the user's enclosures, oldest first. Works offline from the local cache. */
export function subscribeToEnclosures(uid, onChange, onError) {
  return onSnapshot(
    enclosuresCollection(uid),
    (snapshot) => {
      const enclosures = snapshot.docs.map(fromSnapshot).sort((a, b) => (a.createdAt ?? 0) - (b.createdAt ?? 0));
      onChange(enclosures);
    },
    onError,
  );
}

/** @returns {Promise<string>} the new enclosure id */
export async function createEnclosure(uid, values) {
  assertOnline();
  const ref = await addDoc(enclosuresCollection(uid), {
    ...editableFields(values),
    residentCount: 0,
    occupiedSpace: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return ref.id;
}

export async function updateEnclosure(uid, id, values) {
  assertOnline();
  await updateDoc(enclosureRef(uid, id), { ...editableFields(values), updatedAt: serverTimestamp() });
}

/**
 * Deletes an enclosure. Its residents are released into the wild first, in the same
 * batch, so there are never residents pointing at a missing enclosure.
 *
 * @param residents active residents of this enclosure
 * @param day       current sanctuary day (stored as the day they left)
 */
export async function deleteEnclosure(uid, id, { residents = [], day = 1 } = {}) {
  assertOnline();
  const batch = writeBatch(db);
  for (const resident of residents) {
    batch.update(residentRef(uid, resident.id), {
      status: 'released',
      enclosureId: null,
      leftDay: day,
      updatedAt: serverTimestamp(),
    });
  }
  if (residents.length > 0) {
    batch.update(profileRef(uid), { 'stats.totalReleased': increment(residents.length) });
  }
  batch.delete(enclosureRef(uid, id));
  await batch.commit();
}
