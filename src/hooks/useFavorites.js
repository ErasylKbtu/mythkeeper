import { useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  removeFavorite,
  selectFavoriteIds,
  selectFavorites,
  toggleFavorite,
  updateFavoriteNote,
} from '../features/favorites/favoritesSlice.js';

/**
 * Business-logic hook for favorites. Works the same for guests (localStorage)
 * and signed-in users (Firestore) — components don't need to know which.
 */
export function useFavorites() {
  const dispatch = useDispatch();
  const { items, status, source, error } = useSelector(selectFavorites);
  const ids = useSelector(selectFavoriteIds);

  const isFavorite = useCallback((creatureId) => ids.has(creatureId), [ids]);
  const toggle = useCallback((creature) => dispatch(toggleFavorite(creature)), [dispatch]);
  const remove = useCallback((creatureId) => dispatch(removeFavorite(creatureId)), [dispatch]);
  const updateNote = useCallback((creatureId, note) => dispatch(updateFavoriteNote({ creatureId, note })), [dispatch]);

  return {
    items,
    count: items.length,
    isReady: status === 'ready',
    error: status === 'error' ? error : null,
    isGuest: source === 'guest',
    isFavorite,
    toggle,
    remove,
    updateNote,
  };
}
