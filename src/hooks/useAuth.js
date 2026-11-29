import { useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  clearAuthError,
  selectAuth,
  signInUser,
  signOutUser,
  signUpUser,
} from '../features/auth/authSlice.js';

/**
 * Everything components need about authentication.
 * The actions return promises that reject on failure (the message is also in `error`).
 */
export function useAuth() {
  const dispatch = useDispatch();
  const { status, user, pending, error } = useSelector(selectAuth);

  const signUp = useCallback((values) => dispatch(signUpUser(values)).unwrap(), [dispatch]);
  const signIn = useCallback((values) => dispatch(signInUser(values)).unwrap(), [dispatch]);
  const signOut = useCallback(() => dispatch(signOutUser()).unwrap(), [dispatch]);
  const clearError = useCallback(() => dispatch(clearAuthError()), [dispatch]);

  return {
    status,
    user,
    pending,
    error,
    isLoading: status === 'loading',
    isAuthenticated: status === 'authenticated',
    signUp,
    signIn,
    signOut,
    clearError,
  };
}
