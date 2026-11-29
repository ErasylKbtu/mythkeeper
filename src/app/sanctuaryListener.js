import {
  enclosuresReceived,
  journalReceived,
  profileReceived,
  residentsReceived,
  sanctuaryFailed,
  sanctuaryLoading,
  sanctuaryReset,
} from '../features/sanctuary/sanctuarySlice.js';
import { dataErrorMessage } from '../services/firestoreUtils.js';
import { subscribeToEnclosures } from '../services/enclosuresService.js';
import { subscribeToProfile } from '../services/profileService.js';
import { subscribeToResidents } from '../services/residentsService.js';
import { subscribeToJournal } from '../services/sanctuaryService.js';

/**
 * Keeps the sanctuary in Redux in sync with Firestore for whoever is signed in.
 * Signing in opens four live subscriptions (profile, enclosures, residents, journal);
 * signing out closes them and clears the data, so the next user never sees it.
 */
export function startSanctuaryListener(store) {
  let currentUid = null;
  let unsubscribers = [];

  const stop = () => {
    unsubscribers.forEach((unsubscribe) => unsubscribe());
    unsubscribers = [];
  };

  const onError = (error) => {
    console.warn('[sanctuary] subscription failed:', error.code ?? error);
    store.dispatch(sanctuaryFailed(dataErrorMessage(error)));
  };

  return store.subscribe(() => {
    const uid = store.getState().auth.user?.uid ?? null;
    if (uid === currentUid) return;

    currentUid = uid;
    stop();

    if (!uid) {
      store.dispatch(sanctuaryReset());
      return;
    }

    store.dispatch(sanctuaryLoading());
    unsubscribers = [
      subscribeToProfile(uid, (profile) => store.dispatch(profileReceived(profile)), onError),
      subscribeToEnclosures(uid, (enclosures) => store.dispatch(enclosuresReceived(enclosures)), onError),
      subscribeToResidents(uid, (residents) => store.dispatch(residentsReceived(residents)), onError),
      subscribeToJournal(uid, (journal) => store.dispatch(journalReceived(journal)), onError),
    ];
  });
}
