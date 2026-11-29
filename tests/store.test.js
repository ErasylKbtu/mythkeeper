import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { configureStore } from '@reduxjs/toolkit';

import authReducer, { authStateChanged, signInUser } from '../src/features/auth/authSlice.js';
import notificationsReducer, { dismiss, notify } from '../src/features/notifications/notificationsSlice.js';
import sanctuaryReducer, {
  createEnclosure,
  enclosuresReceived,
  journalReceived,
  profileReceived,
  residentsReceived,
  sanctuaryFailed,
  sanctuaryLoading,
  sanctuaryReset,
  selectActiveResidents,
  selectResidentsByEnclosure,
  settleCreature,
  simulateDay,
} from '../src/features/sanctuary/sanctuarySlice.js';

const makeStore = () => configureStore({
  reducer: { auth: authReducer, sanctuary: sanctuaryReducer, notifications: notificationsReducer },
});

const user = { uid: 'u1', email: 'keeper@mail.kz', displayName: 'Ерасыл', createdAt: 0 };

describe('auth slice', () => {
  it('starts loading and follows the Firebase listener', () => {
    const store = makeStore();
    assert.equal(store.getState().auth.status, 'loading');
    store.dispatch(authStateChanged(user));
    assert.equal(store.getState().auth.status, 'authenticated');
    store.dispatch(authStateChanged(null));
    assert.deepEqual([store.getState().auth.status, store.getState().auth.user], ['guest', null]);
  });

  it('keeps the display name set during sign-up when Firebase reports the user without it', () => {
    const store = makeStore();
    store.dispatch(authStateChanged(user));
    store.dispatch(authStateChanged({ ...user, displayName: '' }));
    assert.equal(store.getState().auth.user.displayName, 'Ерасыл');
  });

  it('shows a readable error when sign-in fails', () => {
    const state = authReducer(undefined, { type: signInUser.rejected.type, payload: 'Неверный email или пароль.' });
    assert.equal(state.error, 'Неверный email или пароль.');
    assert.equal(state.pending, false);
  });
});

describe('sanctuary slice', () => {
  const enclosures = [{ id: 'e1', name: 'Степь' }, { id: 'e2', name: 'Горы' }];
  const residents = [
    { id: 'r1', enclosureId: 'e1', status: 'active' },
    { id: 'r2', enclosureId: 'e1', status: 'escaped' },
    { id: 'r3', enclosureId: 'e2', status: 'active' },
  ];

  it('is ready only after profile, enclosures, residents and journal have all arrived', () => {
    const store = makeStore();
    store.dispatch(sanctuaryLoading());
    store.dispatch(profileReceived({ coins: 1000, day: 1 }));
    store.dispatch(enclosuresReceived(enclosures));
    store.dispatch(residentsReceived(residents));
    assert.equal(store.getState().sanctuary.status, 'loading');
    store.dispatch(journalReceived([{ day: 1, income: 10 }]));
    assert.equal(store.getState().sanctuary.status, 'ready');
    assert.equal(store.getState().sanctuary.journal.length, 1);
  });

  it('refuses to settle or live a day when nobody is signed in', async () => {
    const store = makeStore();
    const settle = await store.dispatch(settleCreature({ creature: { name: 'Самрук' }, enclosureId: 'e1' }));
    const day = await store.dispatch(simulateDay());
    assert.equal(settle.type, settleCreature.rejected.type);
    assert.equal(day.type, simulateDay.rejected.type);
  });

  it('groups active residents by enclosure and ignores those who left', () => {
    const store = makeStore();
    store.dispatch(residentsReceived(residents));
    const state = store.getState();
    assert.deepEqual(selectActiveResidents(state).map((r) => r.id), ['r1', 'r3']);
    assert.deepEqual(Object.keys(selectResidentsByEnclosure(state)), ['e1', 'e2']);
    assert.equal(selectResidentsByEnclosure(state).e1.length, 1);
  });

  it('reports errors and clears everything on sign-out', () => {
    const store = makeStore();
    store.dispatch(enclosuresReceived(enclosures));
    store.dispatch(sanctuaryFailed('Нет доступа'));
    assert.equal(store.getState().sanctuary.status, 'error');
    store.dispatch(sanctuaryReset());
    assert.deepEqual(store.getState().sanctuary.enclosures, []);
    assert.equal(store.getState().sanctuary.status, 'idle');
  });

  it('refuses changes when nobody is signed in', async () => {
    const store = makeStore();
    const result = await store.dispatch(createEnclosure({ name: 'Степь' }));
    assert.equal(result.type, createEnclosure.rejected.type);
    assert.match(result.payload, /Войдите/);
  });
});

describe('notifications slice', () => {
  it('adds, limits to three and dismisses', () => {
    const store = makeStore();
    for (const text of ['a', 'b', 'c', 'd']) store.dispatch(notify(text));
    const list = store.getState().notifications;
    assert.deepEqual(list.map((n) => n.message), ['b', 'c', 'd']);
    store.dispatch(dismiss(list[0].id));
    assert.equal(store.getState().notifications.length, 2);
  });
});
