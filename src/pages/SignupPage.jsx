import { Link } from 'react-router';
import PagePlaceholder from '../components/ui/PagePlaceholder.jsx';

export default function SignupPage() {
  return (
    <>
      <h1>Регистрация</h1>
      <PagePlaceholder
        stage={3}
        items={[
          'Имя, email, пароль и подтверждение',
          'Пароль: от 8 символов, цифра и спецсимвол',
          'Создание заповедника: 1000 монет, день 1',
        ]}
      />
      <p className="muted">
        Уже есть аккаунт? <Link to="/login">Войдите</Link>
      </p>
    </>
  );
}
