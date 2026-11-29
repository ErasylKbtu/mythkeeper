/** Helpers shared by the Firestore services. */

/** Firestore Timestamp → milliseconds (Redux state must stay serializable). */
export function toMillis(value) {
  return value?.toMillis?.() ?? null;
}

/** Document snapshot → plain object with `id`; pending server timestamps use the local estimate. */
export function fromSnapshot(snapshot) {
  const data = snapshot.data({ serverTimestamps: 'estimate' });
  const plain = { id: snapshot.id };
  for (const [key, value] of Object.entries(data)) {
    plain[key] = value?.toMillis ? value.toMillis() : value;
  }
  return plain;
}

/**
 * Changes need a connection: Firestore would queue them offline, but the promise
 * would only settle once back online, leaving the form spinning. Fail fast instead.
 */
export function assertOnline() {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    throw Object.assign(new Error('Нужен интернет, чтобы сохранить изменения.'), { code: 'app/offline' });
  }
}

const FIRESTORE_ERRORS = {
  'permission-denied': 'Нет доступа к данным. Проверьте, опубликованы ли правила Firestore.',
  unavailable: 'Сервер недоступен. Проверьте интернет и попробуйте снова.',
  'deadline-exceeded': 'Сервер слишком долго не отвечает. Попробуйте снова.',
  'not-found': 'Запись не найдена — возможно, её уже удалили.',
  aborted: 'Данные изменились во время сохранения. Попробуйте ещё раз.',
  'failed-precondition': 'Данные изменились во время сохранения. Попробуйте ещё раз.',
};

/** Firestore or app error → message for the user. */
export function dataErrorMessage(error) {
  if (error?.code === 'app/offline' || error?.code?.startsWith?.('app/')) return error.message;
  return FIRESTORE_ERRORS[error?.code] ?? 'Не удалось сохранить. Попробуйте ещё раз.';
}
