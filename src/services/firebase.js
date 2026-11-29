import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import {
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
} from 'firebase/firestore';

/**
 * Firebase setup. Keys come from .env.local locally and from the Vercel project
 * settings in production (see .env.example for the variable names).
 */
// import.meta.env is filled by Vite; in plain Node (unit tests) it is undefined.
const env = import.meta.env ?? {};

const config = {
  apiKey: env.VITE_FIREBASE_API_KEY,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: env.VITE_FIREBASE_APP_ID,
};

const missing = Object.entries(config).filter(([, value]) => !value).map(([key]) => key);

/** Set when keys are missing, so the UI can explain why sign-in is unavailable. */
export const firebaseConfigError = missing.length > 0
  ? `Вход временно недоступен: Firebase не настроен (нет ${missing.join(', ')}).`
  : null;

let app = null;
let auth = null;
let db = null;

if (!firebaseConfigError) {
  app = initializeApp(config);
  // getAuth keeps the session in IndexedDB, so the user stays signed in after a reload.
  auth = getAuth(app);
  // Offline cache for sanctuary data: enclosures and residents are readable without a connection.
  db = initializeFirestore(app, {
    localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
  });
}

export { app, auth, db };
