import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  isValidEmail,
  passwordChecks,
  safeRedirect,
  validateLogin,
  validateSignup,
} from '../src/services/authValidation.js';

const valid = { name: 'Ерасыл', email: 'keeper@mail.kz', password: 'Samruk2026!', confirmPassword: 'Samruk2026!' };

describe('validateSignup', () => {
  it('accepts a valid form', () => {
    assert.deepEqual(validateSignup(valid), {});
  });

  it('checks the name length', () => {
    assert.ok(validateSignup({ ...valid, name: ' A ' }).name);
    assert.ok(validateSignup({ ...valid, name: 'x'.repeat(31) }).name);
  });

  it('checks the email format', () => {
    for (const email of ['', 'keeper', 'keeper@', 'keeper@mail', 'kee per@mail.kz']) {
      assert.ok(validateSignup({ ...valid, email }).email, email);
    }
    assert.ok(isValidEmail(' keeper@mail.kz '));
  });

  it('requires 8+ characters, a digit and a special character', () => {
    assert.match(validateSignup({ ...valid, password: 'Sam1!', confirmPassword: 'Sam1!' }).password, /8 символов/);
    assert.match(validateSignup({ ...valid, password: 'Samruk!!!', confirmPassword: 'Samruk!!!' }).password, /цифра/);
    assert.match(validateSignup({ ...valid, password: 'Samruk2026', confirmPassword: 'Samruk2026' }).password, /спецсимвол/);
  });

  it('treats Cyrillic letters as letters, not special characters', () => {
    const checks = passwordChecks('Самрук2026');
    assert.equal(checks.find((c) => c.id === 'special').ok, false);
    assert.equal(passwordChecks('Самрук2026!').every((c) => c.ok), true);
  });

  it('requires matching password confirmation', () => {
    assert.equal(validateSignup({ ...valid, confirmPassword: 'Samruk2026?' }).confirmPassword, 'Пароли не совпадают.');
    assert.ok(validateSignup({ ...valid, confirmPassword: '' }).confirmPassword);
  });
});

describe('validateLogin', () => {
  it('needs an email and a password', () => {
    assert.deepEqual(validateLogin({ email: 'keeper@mail.kz', password: 'x' }), {});
    assert.deepEqual(Object.keys(validateLogin({ email: '', password: '' })).sort(), ['email', 'password']);
  });
});

describe('safeRedirect', () => {
  it('keeps same-site paths', () => {
    assert.equal(safeRedirect('/enclosures/abc?x=1'), '/enclosures/abc?x=1');
  });

  it('rejects other sites and garbage', () => {
    for (const target of ['https://evil.example', '//evil.example', '/\\evil.example', 'javascript:alert(1)', null, '']) {
      assert.equal(safeRedirect(target), '/dashboard', String(target));
    }
  });
});
