import {
  favoritesFailed,
  guestFavoritesLoaded,
  userFavoritesLoading,
  userFavoritesReceived,
} from '../features/favorites/favoritesSlice.js';
import { dataErrorMessage } from '../services/firestoreUtils.js';
import { notify } from '../features/notifications/notificationsSlice.js';
import { mergeGuestFavorites, subscribeToFavorites } from '../services/favoritesService.js';
import { clearGuestFavorites, readGuestFavorites } from '../services/guestStorage.js';

/**
 * Chooses where favorites live:
 *  - guest → localStorage;
 *  - signed in → Firestore. On sign-in the guest's list is merged into the account first
 *    and then cleared from the browser, so nothing is lost and nothing is duplicated.
 */
export function startFavoritesListener(store) {
  let current = null; // 'guest' or a uid
  let unsubscribe = () => {};

  return store.subscribe(() => {
    const { status, user } = store.getState().auth;
    if (status === 'loading') return;
    const next = user?.uid ?? 'guest';
    if (next === current) return;

    current = next;
    unsubscribe();
    unsubscribe = () => {};

    if (next === 'guest') {
      store.dispatch(guestFavoritesLoaded(readGuestFavorites()));
      return;
    }

    const uid = next;
    store.dispatch(userFavoritesLoading());
    const guestItems = readGuestFavorites();

    mergeGuestFavorites(uid, guestItems)
      .then((added) => {
        clearGuestFavorites();
        if (added > 0) store.dispatch(notify(`Избранное из браузера перенесено в аккаунт: ${added}.`));
      })
      .catch((error) => console.warn('[favorites] merge failed, guest list kept for next time:', error.code ?? error))
      .finally(() => {
        if (current !== uid) return; // signed out meanwhile
        unsubscribe = subscribeToFavorites(
          uid,
          (items) => store.dispatch(userFavoritesReceived(items)),
          (error) => {
            console.warn('[favorites] subscription failed:', error.code ?? error);
            store.dispatch(favoritesFailed(dataErrorMessage(error)));
          },
        );
      });
  });
}
