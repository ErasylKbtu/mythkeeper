import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { authErrorMessage, signIn, signOut, signUp } from '../../services/authService.js';

/**
 * Global authentication state.
 *
 * status: 'loading'       — Firebase has not reported yet (show a loader, don't redirect);
 *         'authenticated' — `user` is set;
 *         'guest'         — nobody is signed in.
 * `pending` and `error` belong to the sign-in / sign-up / sign-out request in progress.
 */
const initialState = {
  status: 'loading',
  user: null,
  pending: false,
  error: null,
};

const withMessage = (request) => async (args, { rejectWithValue }) => {
  try {
    return await request(args);
  } catch (error) {
    return rejectWithValue(authErrorMessage(error));
  }
};

export const signUpUser = createAsyncThunk('auth/signUp', withMessage(signUp));
export const signInUser = createAsyncThunk('auth/signIn', withMessage(signIn));
export const signOutUser = createAsyncThunk('auth/signOut', withMessage(signOut));

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    /** Dispatched by the Firebase listener (app/authListener.js). */
    authStateChanged(state, action) {
      const user = action.payload;
      // Sign-up sets the display name a moment after Firebase reports the new user: keep it.
      const keepName = user && state.user?.uid === user.uid && !user.displayName;
      state.user = user ? { ...user, displayName: keepName ? state.user.displayName : user.displayName } : null;
      state.status = user ? 'authenticated' : 'guest';
    },
    clearAuthError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    for (const thunk of [signUpUser, signInUser, signOutUser]) {
      builder
        .addCase(thunk.pending, (state) => {
          state.pending = true;
          state.error = null;
        })
        .addCase(thunk.rejected, (state, action) => {
          state.pending = false;
          state.error = action.payload ?? 'Не получилось. Попробуйте ещё раз.';
        });
    }
    builder
      .addCase(signUpUser.fulfilled, (state, action) => {
        state.pending = false;
        state.user = action.payload;
        state.status = 'authenticated';
      })
      .addCase(signInUser.fulfilled, (state, action) => {
        state.pending = false;
        state.user = action.payload;
        state.status = 'authenticated';
      })
      .addCase(signOutUser.fulfilled, (state) => {
        state.pending = false;
        state.user = null;
        state.status = 'guest';
      });
  },
});

export const { authStateChanged, clearAuthError } = authSlice.actions;
export default authSlice.reducer;

export const selectAuth = (state) => state.auth;
export const selectUser = (state) => state.auth.user;
