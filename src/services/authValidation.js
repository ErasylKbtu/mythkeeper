/**
 * Sign-up and login form rules. Pure functions, used by the forms and by tests.
 * Firebase checks the same things on its side; these give instant, friendly feedback.
 */

export const NAME_MIN = 2;
export const NAME_MAX = 30;
export const PASSWORD_MIN = 8;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const isValidEmail = (email) => EMAIL_PATTERN.test(email.trim());

/** Password requirements, each with its own status — shown as a live checklist. */
export function passwordChecks(password) {
  return [
    { id: 'length', label: `Не меньше ${PASSWORD_MIN} символов`, ok: password.length >= PASSWORD_MIN },
    { id: 'digit', label: 'Хотя бы одна цифра', ok: /\d/.test(password) },
    { id: 'special', label: 'Хотя бы один спецсимвол (!, @, #, …)', ok: /[^\p{L}\p{N}\s]/u.test(password) },
  ];
}

/** @returns {Record<string, string>} one message per invalid field; empty object when valid */
export function validateSignup({ name, email, password, confirmPassword }) {
  const errors = {};
  const trimmedName = name.trim();

  if (trimmedName.length < NAME_MIN || trimmedName.length > NAME_MAX) {
    errors.name = `Имя — от ${NAME_MIN} до ${NAME_MAX} символов.`;
  }

  if (!email.trim()) errors.email = 'Введите email.';
  else if (!isValidEmail(email)) errors.email = 'Похоже, в email ошибка. Пример: name@mail.com';

  const failed = passwordChecks(password).filter((check) => !check.ok);
  if (!password) errors.password = 'Придумайте пароль.';
  else if (failed.length > 0) errors.password = `Пароль: ${failed.map((c) => c.label.toLowerCase()).join(', ')}.`;

  if (!confirmPassword) errors.confirmPassword = 'Повторите пароль.';
  else if (confirmPassword !== password) errors.confirmPassword = 'Пароли не совпадают.';

  return errors;
}

export function validateLogin({ email, password }) {
  const errors = {};
  if (!email.trim()) errors.email = 'Введите email.';
  else if (!isValidEmail(email)) errors.email = 'Похоже, в email ошибка. Пример: name@mail.com';
  if (!password) errors.password = 'Введите пароль.';
  return errors;
}

/**
 * Where to go after signing in. Only same-site paths are allowed, so a crafted
 * link like /login?redirect=https://evil.example can't send the user elsewhere.
 */
export function safeRedirect(target, fallback = '/dashboard') {
  if (typeof target !== 'string' || !target.startsWith('/') || target.startsWith('//') || target.startsWith('/\\')) {
    return fallback;
  }
  return target;
}
