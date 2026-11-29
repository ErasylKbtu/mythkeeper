import { useEffect } from 'react';
import { Link, useSearchParams } from 'react-router';
import FormField from '../components/ui/FormField.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { useForm } from '../hooks/useForm.js';
import { validateLogin } from '../services/authValidation.js';
import { firebaseConfigError } from '../services/firebase.js';

const INITIAL = { email: '', password: '' };

export default function LoginPage() {
  const [searchParams] = useSearchParams();
  const { signIn, pending, error, clearError } = useAuth();
  const { fieldProps, handleSubmit } = useForm(INITIAL, validateLogin);

  useEffect(() => clearError, [clearError]);

  // After a successful login GuestOnlyRoute returns the user to ?redirect.
  const onValid = (form) => {
    signIn(form).catch(() => { /* the message is shown from the auth state */ });
  };

  const redirect = searchParams.get('redirect');
  const signupLink = redirect ? `/signup?redirect=${encodeURIComponent(redirect)}` : '/signup';

  return (
    <>
      <title>Вход — MythKeeper</title>
      <h1>Вход</h1>
      {redirect && <p className="form-info">Войдите, чтобы открыть эту страницу заповедника.</p>}

      {firebaseConfigError && <p className="form-alert" role="alert">{firebaseConfigError}</p>}
      {error && <p className="form-alert" role="alert">{error}</p>}

      <form className="form" noValidate onSubmit={handleSubmit(onValid)}>
        <FormField label="Email" type="email" autoComplete="email" inputMode="email" {...fieldProps('email')} />
        <FormField label="Пароль" type="password" autoComplete="current-password" {...fieldProps('password')} />
        <button type="submit" className="btn btn-primary btn-block" disabled={pending || Boolean(firebaseConfigError)}>
          {pending ? 'Входим…' : 'Войти'}
        </button>
      </form>

      <p className="muted form-switch">
        Нет аккаунта? <Link to={signupLink}>Зарегистрируйтесь</Link>
      </p>
    </>
  );
}
