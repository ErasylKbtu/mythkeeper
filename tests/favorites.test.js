import { beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { configureStore } from '@reduxjs/toolkit';

// A tiny in-memory localStorage so the guest storage service can run in Node.
const memory = new Map();
globalThis.window = {
  localStorage: {
    getItem: (key) => (memory.has(key) ? memory.get(key) : null),
    setItem: (key, value) => memory.set(key, String(value)),
    removeItem: (key) => memory.delete(key),
  },
};

const { readGuestFavorites, writeGuestFavorites, clearGuestFavorites } = await import('../src/services/guestStorage.js');
const { default: authReducer } = await import('../src/features/auth/authSlice.js');
const { default: notificationsReducer } = await import('../src/features/notifications/notificationsSlice.js');
const favoritesModule = await import('../src/features/favorites/favoritesSlice.js');
const {
  default: favoritesReducer, guestFavoritesLoaded, toggleFavorite, removeFavorite, updateFavoriteNote, selectFavoriteIds,
} = favoritesModule;

const samruk = { id: 1, name: 'Самрук', mythology: 'kazakh', rarity: 'legendary' };
const tulpar = { id: 2, name: 'Тулпар', mythology: 'kazakh', rarity: 'rare' };

const makeStore = () => configureStore({
  reducer: { auth: authReducer, favorites: favoritesReducer, notifications: notificationsReducer },
});

describe('guest storage', () => {
  beforeEach(() => memory.clear());

  it('round-trips favorites and survives corrupted data', () => {
    writeGuestFavorites([{ creatureId: 1, name: 'Самрук', mythology: 'kazakh', rarity: 'legendary', note: '', addedAt: 1 }]);
    assert.equal(readGuestFavorites().length, 1);
    memory.set('mythkeeper:guest-favorites', '{not json');
    assert.deepEqual(readGuestFavorites(), []);
    memory.set('mythkeeper:guest-favorites', JSON.stringify([{ creatureId: 'x' }, { creatureId: 2, name: 'Тулпар', note: '' }]));
    assert.deepEqual(readGuestFavorites().map((f) => f.creatureId), [2]);
    clearGuestFavorites();
    assert.deepEqual(readGuestFavorites(), []);
  });
});

describe('guest favorites in the store', () => {
  beforeEach(() => memory.clear());

  it('toggles, saves notes, removes — and persists every change to localStorage', async () => {
    const store = makeStore();
    store.dispatch(guestFavoritesLoaded([]));

    await store.dispatch(toggleFavorite(samruk));
    await store.dispatch(toggleFavorite(tulpar));
    assert.deepEqual(store.getState().favorites.items.map((f) => f.name), ['Тулпар', 'Самрук']);
    assert.ok(selectFavoriteIds(store.getState()).has(1));
    assert.equal(readGuestFavorites().length, 2);

    await store.dispatch(updateFavoriteNote({ creatureId: 1, note: '  заселить в горы  ' }));
    assert.equal(readGuestFavorites().find((f) => f.creatureId === 1).note, 'заселить в горы');
    assert.equal(store.getState().notifications.at(-1).message, 'Заметка сохранена.');

    await store.dispatch(toggleFavorite(samruk)); // toggle off
    await store.dispatch(removeFavorite(2));
    assert.deepEqual(store.getState().favorites.items, []);
    assert.deepEqual(readGuestFavorites(), []);
  });
});
