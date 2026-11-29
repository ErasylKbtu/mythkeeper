import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  updateProfile,
} from 'firebase/auth';
import { auth, firebaseConfigError } from './firebase.js';
import { ensureProfile } from './profileService.js';

/**
 * Firebase Authentication wrapped in plain functions.
 * Components never import Firebase directly; they go through Redux thunks that call these.
 */

/** The serializable part of a Firebase user, stored in Redux. */
export function toAuthUser(user) {
  return {
    uid: user.uid,
    email: user.email,
    displayName: user.displayName ?? '',
    createdAt: user.metadata?.creationTime ? Date.parse(user.metadata.creationTime) : null,
  };
}

function requireAuth() {
  if (!auth) throw Object.assign(new Error(firebaseConfigError), { code: 'app/not-configured' });
  return auth;
}

export async function signUp({ name, email, password }) {
  const displayName = name.trim();
  const credential = await createUserWithEmailAndPassword(requireAuth(), email.trim(), password);
  await updateProfile(credential.user, { displayName });
  await ensureProfile(credential.user.uid, { displayName, email: credential.user.email });
  return { ...toAuthUser(credential.user), displayName };
}

export async function signIn({ email, password }) {
  const credential = await signInWithEmailAndPassword(requireAuth(), email.trim(), password);
  return toAuthUser(credential.user);
}

export function signOut() {
  return firebaseSignOut(requireAuth());
}

/**
 * Calls `callback(user | null)` now and on every sign-in / sign-out.
 * Without Firebase keys it reports "signed out" once, so the app still works for guests.
 */
export function subscribeToAuth(callback) {
  if (!auth) {
    callback(null);
    return () => {};
  }
  return onAuthStateChanged(auth, (user) => callback(user ? toAuthUser(user) : null));
}

const AUTH_ERRORS = {
  'auth/email-already-in-use': 'Этот email уже зарегистрирован. Войдите или укажите другой.',
  'auth/invalid-email': 'Похоже, в email ошибка.',
  'auth/weak-password': 'Пароль слишком простой.',
  'auth/invalid-credential': 'Неверный email или пароль.',
  'auth/wrong-password': 'Неверный email или пароль.',
  'auth/user-not-found': 'Неверный email или пароль.',
  'auth/user-disabled': 'Этот аккаунт отключён.',
  'auth/too-many-requests': 'Слишком много попыток. Подождите немного и попробуйте снова.',
  'auth/network-request-failed': 'Нет связи с сервером. Проверьте интернет.',
  'auth/operation-not-allowed': 'Вход по email и паролю не включён в настройках Firebase.',
  'auth/invalid-api-key': 'Неверные ключи Firebase. Проверьте настройки приложения.',
  'auth/api-key-not-valid.-please-pass-a-valid-api-key.': 'Неверные ключи Firebase. Проверьте настройки приложения.',
  'permission-denied': 'Нет доступа к данным. Проверьте правила Firestore.',
};

/** Firebase error → message for the user. */
export function authErrorMessage(error) {
  if (error?.code === 'app/not-configured') return error.message;
  return AUTH_ERRORS[error?.code] ?? 'Не получилось. Попробуйте ещё раз.';
}
