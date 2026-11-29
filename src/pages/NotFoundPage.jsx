import { Link } from 'react-router';

export default function NotFoundPage() {
  return (
    <div className="container narrow center-page">
      <title>Страница не найдена — MythKeeper</title>
      <p className="big-code">404</p>
      <h1>Эта тропа никуда не ведёт</h1>
      <p className="muted">Такой страницы нет. Возможно, существо, которое здесь жило, сбежало.</p>
      <div className="hero-actions">
        <Link to="/" className="btn btn-primary">На главную</Link>
        <Link to="/creatures" className="btn btn-ghost">В бестиарий</Link>
      </div>
    </div>
  );
}
