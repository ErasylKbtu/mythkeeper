import {
  collection,
  doc,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { checkCompatibility } from '../domain/compatibility.js';
import { toCreatureSnapshot } from '../domain/economy.js';
import { simulateDay as simulateDayRules } from '../domain/simulation.js';
import { db } from './firebase.js';
import { assertOnline, fromSnapshot } from './firestoreUtils.js';
import { profileRef } from './profileService.js';

/**
 * The custom business operations that connect creatures (catalog API) and enclosures (Firestore):
 * settling a creature, living a day, releasing, moving and renaming residents.
 *
 * The rules themselves are pure functions in src/domain/. This file only checks them against
 * fresh data inside a Firestore transaction and writes the result atomically — so two tabs or a
 * double click can never spend the same coins twice or live the same day twice.
 */

const enclosureRef = (uid, id) => doc(db, 'users', uid, 'enclosures', id);
const residentsCollection = (uid) => collection(db, 'users', uid, 'residents');
const residentRef = (uid, id) => doc(db, 'users', uid, 'residents', id);
const journalCollection = (uid) => collection(db, 'users', uid, 'journal');

const appError = (message) => Object.assign(new Error(message), { code: 'app/rule' });

/**
 * Settles a catalog creature in an enclosure.
 *
 * @param creature   full creature from the API (with id)
 * @param enclosureId
 * @param nickname   optional, up to 30 characters
 * @param residents  current residents from the live state (for neighbours and the legendary rule)
 * @returns {Promise<{ residentId: string, fee: number, happiness: number }>}
 */
export async function settleCreature(uid, { creature, enclosureId, nickname = '', residents }) {
  assertOnline();
  const newResidentRef = doc(residentsCollection(uid));

  return runTransaction(db, async (transaction) => {
    const [profileSnap, enclosureSnap] = await Promise.all([
      transaction.get(profileRef(uid)),
      transaction.get(enclosureRef(uid, enclosureId)),
    ]);
    if (!enclosureSnap.exists()) throw appError('Вольер не найден — возможно, его уже снесли.');
    if (!profileSnap.exists()) throw appError('Профиль заповедника не найден. Перезайдите в аккаунт.');

    const profile = profileSnap.data();
    const enclosure = { id: enclosureId, ...enclosureSnap.data() };

    // Re-check every rule with the data as it is right now on the server.
    const check = checkCompatibility(creature, enclosure, { residents, coins: profile.coins });
    if (!check.canSettle) throw appError(check.errors[0].message);
    // Space is also checked against the server counter, in case another tab just settled someone.
    if ((enclosure.occupiedSpace ?? 0) + creature.spaceNeed > enclosure.area) {
      throw appError('Пока вы выбирали, место в вольере заняли. Выберите другой вольер.');
    }

    transaction.set(newResidentRef, {
      creatureId: creature.id,
      creature: toCreatureSnapshot(creature),
      enclosureId,
      nickname: nickname.trim().slice(0, 30),
      happiness: check.predictedComfort,
      status: 'active',
      settledDay: profile.day,
      leftDay: null,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    transaction.update(enclosureRef(uid, enclosureId), {
      residentCount: increment(1),
      occupiedSpace: increment(creature.spaceNeed),
      updatedAt: serverTimestamp(),
    });
    transaction.update(profileRef(uid), {
      coins: profile.coins - check.fee,
      'stats.totalSettled': increment(1),
    });

    return { residentId: newResidentRef.id, fee: check.fee, happiness: check.predictedComfort };
  });
}

/**
 * Lives one day: runs the pure simulation and saves everything it changed in one transaction —
 * residents, enclosure counters, coins, the day counter and a journal entry.
 *
 * The transaction checks that the day and coins on the server are the ones the simulation used,
 * so pressing the button twice or in two tabs can't live the same day twice.
 *
 * @returns the simulation result (for the day report)
 */
export async function liveDay(uid, { profile, enclosures, residents }) {
  assertOnline();
  const result = simulateDayRules({ uid, day: profile.day, coins: profile.coins, enclosures, residents });
  const residentNames = Object.fromEntries(residents.map((r) => [r.id, r.nickname || r.creature.name]));

  await runTransaction(db, async (transaction) => {
    const profileSnap = await transaction.get(profileRef(uid));
    const current = profileSnap.data();
    if (current.day !== profile.day || current.coins !== profile.coins) {
      throw appError('Заповедник только что изменился. Попробуйте прожить день ещё раз.');
    }

    for (const update of result.residentUpdates) {
      const escaped = update.status === 'escaped';
      transaction.update(residentRef(uid, update.id), {
        happiness: update.happiness,
        status: update.status,
        ...(escaped ? { enclosureId: null, leftDay: result.day } : {}),
        updatedAt: serverTimestamp(),
      });
    }

    for (const update of result.enclosureUpdates) {
      transaction.update(enclosureRef(uid, update.id), {
        residentCount: update.residentCount,
        occupiedSpace: update.occupiedSpace,
      });
    }

    transaction.update(profileRef(uid), {
      coins: result.coinsAfter,
      day: result.nextDay,
      'stats.totalEscaped': increment(result.escapedIds.length),
    });

    transaction.set(doc(journalCollection(uid), String(result.day)), {
      day: result.day,
      fed: result.fed,
      coinsBefore: result.coinsBefore,
      coinsAfter: result.coinsAfter,
      income: result.income,
      expenses: result.expenses,
      penalties: result.penalties,
      avgHappiness: result.avgHappiness,
      residentCount: result.residentUpdates.length - result.escapedIds.length,
      escapedCount: result.escapedIds.length,
      changes: result.residentUpdates.map((u) => ({
        residentId: u.id,
        name: residentNames[u.id],
        before: u.happinessBefore,
        after: u.happiness,
        status: u.status,
      })),
      events: result.events,
      createdAt: serverTimestamp(),
    });
  });

  return { ...result, residentNames };
}

/** Lets a resident go: frees its place in the enclosure. */
export async function releaseResident(uid, resident, day) {
  assertOnline();
  const batch = writeBatch(db);
  batch.update(residentRef(uid, resident.id), {
    status: 'released', enclosureId: null, leftDay: day, updatedAt: serverTimestamp(),
  });
  batch.update(enclosureRef(uid, resident.enclosureId), {
    residentCount: increment(-1),
    occupiedSpace: increment(-resident.creature.spaceNeed),
    updatedAt: serverTimestamp(),
  });
  batch.update(profileRef(uid), { 'stats.totalReleased': increment(1) });
  await batch.commit();
}

/**
 * Moves a resident to another enclosure, with the same rules as settling
 * (except the fee: moving is free).
 */
export async function moveResident(uid, resident, targetEnclosureId, residents) {
  assertOnline();
  if (targetEnclosureId === resident.enclosureId) throw appError('Существо уже живёт в этом вольере.');

  await runTransaction(db, async (transaction) => {
    const targetSnap = await transaction.get(enclosureRef(uid, targetEnclosureId));
    if (!targetSnap.exists()) throw appError('Вольер не найден — возможно, его уже снесли.');
    const target = { id: targetEnclosureId, ...targetSnap.data() };

    const others = residents.filter((r) => r.id !== resident.id);
    const check = checkCompatibility(
      { ...resident.creature, id: resident.creatureId },
      target,
      { residents: others, coins: Number.MAX_SAFE_INTEGER },
    );
    const blocking = check.errors.filter((e) => e.code !== 'legendary-duplicate');
    if (blocking.length > 0) throw appError(blocking[0].message);
    if ((target.occupiedSpace ?? 0) + resident.creature.spaceNeed > target.area) {
      throw appError('В этом вольере не хватает места.');
    }

    transaction.update(residentRef(uid, resident.id), { enclosureId: targetEnclosureId, updatedAt: serverTimestamp() });
    transaction.update(enclosureRef(uid, resident.enclosureId), {
      residentCount: increment(-1), occupiedSpace: increment(-resident.creature.spaceNeed),
    });
    transaction.update(enclosureRef(uid, targetEnclosureId), {
      residentCount: increment(1), occupiedSpace: increment(resident.creature.spaceNeed),
    });
  });
}

export async function renameResident(uid, residentId, nickname) {
  assertOnline();
  await updateDoc(residentRef(uid, residentId), { nickname: nickname.trim().slice(0, 30), updatedAt: serverTimestamp() });
}

/** The last 60 journal entries, newest first. */
export function subscribeToJournal(uid, onChange, onError) {
  return onSnapshot(
    query(journalCollection(uid), orderBy('day', 'desc'), limit(60)),
    (snapshot) => onChange(snapshot.docs.map(fromSnapshot)),
    onError,
  );
}
