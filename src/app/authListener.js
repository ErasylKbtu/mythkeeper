import { authStateChanged } from '../features/auth/authSlice.js';
import { subscribeToAuth } from '../services/authService.js';
import { ensureProfile } from '../services/profileService.js';

/**
 * Connects Firebase's auth state to Redux for the whole lifetime of the app.
 * Firebase restores the saved session on page load and reports it here, so a reload
 * keeps the user signed in, and signing out in another tab is picked up too.
 */
export function startAuthListener(store) {
  return subscribeToAuth((user) => {
    store.dispatch(authStateChanged(user));

    // A returning user whose profile document is missing (for example, created before
    // the Firestore rules were published) gets one now. New users get it during sign-up.
    if (user?.displayName) {
      ensureProfile(user.uid, { displayName: user.displayName, email: user.email }).catch((error) => {
        console.warn('[profile] could not ensure the profile document:', error.code ?? error);
      });
    }
  });
}
