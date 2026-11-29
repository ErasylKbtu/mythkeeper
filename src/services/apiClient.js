/** An API call that failed. `status` is 0 when the server could not be reached. */
export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }

  get isNotFound() {
    return this.status === 404;
  }

  get isNetworkError() {
    return this.status === 0;
  }
}

const STATUS_MESSAGES = {
  400: 'Сервер не понял запрос. Попробуйте сбросить фильтры.',
  404: 'Ничего не найдено.',
  500: 'На сервере что-то сломалось. Попробуйте ещё раз чуть позже.',
};

/**
 * GET a JSON resource from our API.
 * Aborted requests re-throw the original AbortError so callers can ignore them.
 */
export async function getJson(path, { signal } = {}) {
  let response;
  try {
    response = await fetch(path, { signal, headers: { Accept: 'application/json' } });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    const offline = typeof navigator !== 'undefined' && !navigator.onLine;
    throw new ApiError(
      offline ? 'Нет подключения к интернету.' : 'Не удалось связаться с сервером.',
      0,
    );
  }

  let body = null;
  try {
    body = await response.json();
  } catch {
    // Not JSON (for example an HTML error page) — handled below.
  }

  if (!response.ok) {
    throw new ApiError(STATUS_MESSAGES[response.status] ?? `Ошибка сервера (${response.status}).`, response.status);
  }
  if (body === null) throw new ApiError('Сервер вернул неожиданный ответ.', response.status);
  return body;
}
