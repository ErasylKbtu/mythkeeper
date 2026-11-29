import { createAsyncThunk, createSelector, createSlice } from '@reduxjs/toolkit';
import * as favoritesService from '../../services/favoritesService.js';
import { dataErrorMessage } from '../../services/firestoreUtils.js';
import { writeGuestFavorites } from '../../services/guestStorage.js';
import { notify } from '../notifications/notificationsSlice.js';

/**
 * Favorite creatures — the personalized feature.
 *
 * Guests: kept in localStorage (services/guestStorage.js), lost when the browser data is cleared.
 * Signed-in users: kept in Firestore under their uid, so they survive logout and work on any device.
 * On sign-in the guest list is merged into the account (app/favoritesListener.js).
 */
const initialState = {
  source: 'guest', // 'guest' | 'user'
  status: 'loading', // 'loading' | 'ready' | 'error'
  error: null,
  items: [], // newest first
};

/** Writes for signed-in users are fire-and-forget (see favoritesService); failures become a toast. */
function sendToFirestore(promise, dispatch) {
  promise.catch((error) => dispatch(notify(dataErrorMessage(error), 'error')));
}

export const toggleFavorite = createAsyncThunk('favorites/toggle', async (creature, { getState, dispatch }) => {
  const { auth, favorites } = getState();
  const exists = favorites.items.some((item) => item.creatureId === creature.id);

  if (favorites.source === 'user' && auth.user) {
    sendToFirestore(
      exists
        ? favoritesService.removeFavorite(auth.user.uid, creature.id)
        : favoritesService.addFavorite(auth.user.uid, favoritesService.toFavorite(creature)),
      dispatch,
    );
    return { added: !exists };
  }

  const items = exists
    ? favorites.items.filter((item) => item.creatureId !== creature.id)
    : [{ ...favoritesService.toFavorite(creature), addedAt: Date.now() }, ...favorites.items];
  writeGuestFavorites(items);
  dispatch(guestFavoritesChanged(items));
  return { added: !exists };
});

export const removeFavorite = createAsyncThunk('favorites/remove', async (creatureId, { getState, dispatch }) => {
  const { auth, favorites } = getState();
  if (favorites.source === 'user' && auth.user) {
    sendToFirestore(favoritesService.removeFavorite(auth.user.uid, creatureId), dispatch);
    return;
  }
  const items = favorites.items.filter((item) => item.creatureId !== creatureId);
  writeGuestFavorites(items);
  dispatch(guestFavoritesChanged(items));
});

export const updateFavoriteNote = createAsyncThunk('favorites/note', async ({ creatureId, note }, { getState, dispatch }) => {
  const { auth, favorites } = getState();
  const clean = note.trim().slice(0, 200);
  if (favorites.source === 'user' && auth.user) {
    sendToFirestore(favoritesService.updateFavoriteNote(auth.user.uid, creatureId, clean), dispatch);
  } else {
    const items = favorites.items.map((item) => (item.creatureId === creatureId ? { ...item, note: clean } : item));
    writeGuestFavorites(items);
    dispatch(guestFavoritesChanged(items));
  }
  dispatch(notify('Заметка сохранена.'));
});

const favoritesSlice = createSlice({
  name: 'favorites',
  initialState,
  reducers: {
    guestFavoritesLoaded(state, action) {
      state.source = 'guest';
      state.status = 'ready';
      state.items = action.payload;
    },
    guestFavoritesChanged(state, action) {
      state.items = action.payload;
    },
    userFavoritesLoading(state) {
      state.source = 'user';
      state.status = 'loading';
      state.items = [];
    },
    userFavoritesReceived(state, action) {
      state.source = 'user';
      state.status = 'ready';
      state.error = null;
      state.items = action.payload;
    },
    favoritesFailed(state, action) {
      state.status = 'error';
      state.error = action.payload;
    },
  },
});

export const {
  guestFavoritesLoaded,
  guestFavoritesChanged,
  userFavoritesLoading,
  userFavoritesReceived,
  favoritesFailed,
} = favoritesSlice.actions;
export default favoritesSlice.reducer;

export const selectFavorites = (state) => state.favorites;
export const selectFavoriteIds = createSelector(
  [(state) => state.favorites.items],
  (items) => new Set(items.map((item) => item.creatureId)),
);
