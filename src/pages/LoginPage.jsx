import { Link } from 'react-router';
import PagePlaceholder from '../components/ui/PagePlaceholder.jsx';

export default function LoginPage() {
  return (
    <>
      <h1>Вход</h1>
      <PagePlaceholder
        stage={3}
        items={['Email и пароль', 'Ошибки Firebase понятным текстом', 'Возврат на страницу, с которой пришли']}
      />
      <p className="muted">
        Нет аккаунта? <Link to="/signup">Зарегистрируйтесь</Link>
      </p>
    </>
  );
}
