import { useEffect } from 'react';
import { Link, useSearchParams } from 'react-router';
import FormField from '../components/ui/FormField.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { useForm } from '../hooks/useForm.js';
import { passwordChecks, validateSignup } from '../services/authValidation.js';
import { firebaseConfigError } from '../services/firebase.js';

const INITIAL = { name: '', email: '', password: '', confirmPassword: '' };

export default function SignupPage() {
  const [searchParams] = useSearchParams();
  const { signUp, pending, error, clearError } = useAuth();
  const { values, fieldProps, handleSubmit } = useForm(INITIAL, validateSignup);

  // Don't carry a server error over to the next visit of the form.
  useEffect(() => clearError, [clearError]);

  // After a successful sign-up GuestOnlyRoute sends the user on (to ?redirect or the dashboard).
  const onValid = (form) => {
    signUp(form).catch(() => { /* the message is shown from the auth state */ });
  };

  const redirect = searchParams.get('redirect');
  const loginLink = redirect ? `/login?redirect=${encodeURIComponent(redirect)}` : '/login';

  return (
    <>
      <title>Регистрация — MythKeeper</title>
      <h1>Создать заповедник</h1>
      <p className="muted">На старте — 1000 монет и пустая степь. Остальное зависит от вас.</p>

      {firebaseConfigError && <p className="form-alert" role="alert">{firebaseConfigError}</p>}
      {error && <p className="form-alert" role="alert">{error}</p>}

      <form className="form" noValidate onSubmit={handleSubmit(onValid)}>
        <FormField label="Имя хранителя" autoComplete="name" maxLength={30} {...fieldProps('name')} />
        <FormField label="Email" type="email" autoComplete="email" inputMode="email" {...fieldProps('email')} />
        <FormField label="Пароль" type="password" autoComplete="new-password" {...fieldProps('password')}>
          <ul className="password-checklist" aria-label="Требования к паролю">
            {passwordChecks(values.password).map((check) => (
              <li key={check.id} className={check.ok ? 'check-ok' : ''}>
                <span aria-hidden="true">{check.ok ? '✓' : '•'}</span> {check.label}
                <span className="visually-hidden">{check.ok ? ' — выполнено' : ' — не выполнено'}</span>
              </li>
            ))}
          </ul>
        </FormField>
        <FormField label="Повторите пароль" type="password" autoComplete="new-password" {...fieldProps('confirmPassword')} />

        <button type="submit" className="btn btn-primary btn-block" disabled={pending || Boolean(firebaseConfigError)}>
          {pending ? 'Создаём заповедник…' : 'Зарегистрироваться'}
        </button>
      </form>

      <p className="muted form-switch">
        Уже есть аккаунт? <Link to={loginLink}>Войти</Link>
      </p>
    </>
  );
}
