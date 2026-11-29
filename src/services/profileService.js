import { doc, getDoc, onSnapshot, serverTimestamp, setDoc } from 'firebase/firestore';
import { START_COINS } from '../domain/constants.js';
import { db } from './firebase.js';

/**
 * The sanctuary profile: users/{uid}.
 * Firestore rules allow each user to read and write only their own document.
 */

export const profileRef = (uid) => doc(db, 'users', uid);

/** A new sanctuary: 1000 coins, day 1. The Firestore rules check these starting values. */
function newProfile({ displayName, email }) {
  return {
    displayName,
    email,
    createdAt: serverTimestamp(),
    coins: START_COINS,
    day: 1,
    stats: { totalSettled: 0, totalEscaped: 0, totalReleased: 0 },
  };
}

/** Creates the profile document if it does not exist yet (safe to call repeatedly). */
export async function ensureProfile(uid, { displayName, email }) {
  const ref = profileRef(uid);
  const snapshot = await getDoc(ref);
  if (snapshot.exists()) return;
  await setDoc(ref, newProfile({ displayName, email }));
}

/** Live profile updates (coins, day). Returns the unsubscribe function. */
export function subscribeToProfile(uid, onChange, onError) {
  return onSnapshot(
    profileRef(uid),
    (snapshot) => {
      if (!snapshot.exists()) {
        onChange(null);
        return;
      }
      const data = snapshot.data();
      onChange({
        ...data,
        // Timestamps are not serializable for Redux: keep milliseconds.
        createdAt: data.createdAt?.toMillis?.() ?? null,
      });
    },
    onError,
  );
}
