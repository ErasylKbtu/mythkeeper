import { createAsyncThunk, createSelector, createSlice } from '@reduxjs/toolkit';
import * as enclosuresService from '../../services/enclosuresService.js';
import * as sanctuaryService from '../../services/sanctuaryService.js';
import { dataErrorMessage } from '../../services/firestoreUtils.js';
import { notify } from '../notifications/notificationsSlice.js';

/**
 * The signed-in user's sanctuary: profile (coins, day), enclosures and residents.
 *
 * The data arrives through live Firestore subscriptions (app/sanctuaryListener.js),
 * so after any change — here, in another tab or on another device — the state updates
 * by itself. Thunks only send changes; they never patch the state by hand.
 */
const initialState = {
  status: 'idle', // 'idle' (signed out) | 'loading' | 'ready' | 'error'
  error: null,
  loaded: { profile: false, enclosures: false, residents: false, journal: false },
  profile: null,
  enclosures: [],
  residents: [],
  journal: [], // newest day first
};

function markLoaded(state, part) {
  state.loaded[part] = true;
  if (Object.values(state.loaded).every(Boolean)) state.status = 'ready';
}

/** Wraps a service call: shows a success toast, or turns the error into a readable message. */
const mutation = (type, run, successMessage) => createAsyncThunk(type, async (args, { getState, dispatch, rejectWithValue }) => {
  const uid = getState().auth.user?.uid;
  if (!uid) return rejectWithValue('Войдите, чтобы изменить заповедник.');
  try {
    const result = await run(uid, args, getState());
    const message = typeof successMessage === 'function' ? successMessage(args, result) : successMessage;
    if (message) dispatch(notify(message));
    return result;
  } catch (error) {
    return rejectWithValue(dataErrorMessage(error));
  }
});

export const createEnclosure = mutation(
  'sanctuary/createEnclosure',
  (uid, values) => enclosuresService.createEnclosure(uid, values),
  (values) => `Вольер «${values.name}» построен.`,
);

export const updateEnclosure = mutation(
  'sanctuary/updateEnclosure',
  (uid, { id, values }) => enclosuresService.updateEnclosure(uid, id, values),
  ({ values }) => `Вольер «${values.name}» сохранён.`,
);

export const deleteEnclosure = mutation(
  'sanctuary/deleteEnclosure',
  (uid, { enclosure }, state) => {
    const residents = selectActiveResidents(state).filter((r) => r.enclosureId === enclosure.id);
    return enclosuresService.deleteEnclosure(uid, enclosure.id, { residents, day: state.sanctuary.profile?.day ?? 1 })
      .then(() => residents.length);
  },
  ({ enclosure }, released) => (released > 0
    ? `Вольер «${enclosure.name}» снесён, жильцов выпущено на волю: ${released}.`
    : `Вольер «${enclosure.name}» снесён.`),
);

export const settleCreature = mutation(
  'sanctuary/settleCreature',
  (uid, { creature, enclosureId, nickname }, state) => sanctuaryService.settleCreature(uid, {
    creature, enclosureId, nickname, residents: state.sanctuary.residents,
  }),
  ({ creature, nickname }, result) => `${nickname || creature.name} теперь живёт в заповеднике (−${result.fee} монет).`,
);

/** Resolves with the simulation result, used for the day report. */
export const simulateDay = mutation(
  'sanctuary/simulateDay',
  (uid, _args, state) => sanctuaryService.liveDay(uid, {
    profile: state.sanctuary.profile,
    enclosures: state.sanctuary.enclosures,
    residents: state.sanctuary.residents,
  }),
  null, // the day report dialog is the feedback
);

export const releaseResident = mutation(
  'sanctuary/releaseResident',
  (uid, { resident }, state) => sanctuaryService.releaseResident(uid, resident, state.sanctuary.profile?.day ?? 1),
  ({ resident }) => `${resident.nickname || resident.creature.name} выпущен(а) на волю.`,
);

export const moveResident = mutation(
  'sanctuary/moveResident',
  (uid, { resident, enclosureId }, state) => sanctuaryService.moveResident(
    uid, resident, enclosureId, selectActiveResidents(state),
  ),
  ({ resident, enclosureName }) => `${resident.nickname || resident.creature.name} переселён(а) в «${enclosureName}».`,
);

export const renameResident = mutation(
  'sanctuary/renameResident',
  (uid, { resident, nickname }) => sanctuaryService.renameResident(uid, resident.id, nickname),
  ({ nickname, resident }) => (nickname.trim() ? `Теперь это ${nickname.trim()}.` : `Кличка снята, это снова ${resident.creature.name}.`),
);

const sanctuarySlice = createSlice({
  name: 'sanctuary',
  initialState,
  reducers: {
    sanctuaryLoading() {
      return { ...initialState, status: 'loading' };
    },
    profileReceived(state, action) {
      state.profile = action.payload;
      markLoaded(state, 'profile');
    },
    enclosuresReceived(state, action) {
      state.enclosures = action.payload;
      markLoaded(state, 'enclosures');
    },
    residentsReceived(state, action) {
      state.residents = action.payload;
      markLoaded(state, 'residents');
    },
    journalReceived(state, action) {
      state.journal = action.payload;
      markLoaded(state, 'journal');
    },
    sanctuaryFailed(state, action) {
      state.status = 'error';
      state.error = action.payload;
    },
    sanctuaryReset() {
      return initialState;
    },
  },
});

export const {
  sanctuaryLoading,
  profileReceived,
  enclosuresReceived,
  residentsReceived,
  journalReceived,
  sanctuaryFailed,
  sanctuaryReset,
} = sanctuarySlice.actions;
export default sanctuarySlice.reducer;

// ---------- Selectors ----------
export const selectSanctuary = (state) => state.sanctuary;
export const selectProfile = (state) => state.sanctuary.profile;
export const selectEnclosures = (state) => state.sanctuary.enclosures;
export const selectResidents = (state) => state.sanctuary.residents;
export const selectJournal = (state) => state.sanctuary.journal;

export const selectActiveResidents = createSelector(
  [selectResidents],
  (residents) => residents.filter((resident) => resident.status === 'active'),
);

/** Active residents grouped by enclosure id: { [enclosureId]: Resident[] } */
export const selectResidentsByEnclosure = createSelector(
  [selectActiveResidents],
  (residents) => residents.reduce((groups, resident) => {
    (groups[resident.enclosureId] ??= []).push(resident);
    return groups;
  }, {}),
);
