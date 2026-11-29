import { Link, useRouteError } from 'react-router';

/** Shown when a page throws during render or a lazy chunk fails to load. */
export default function RouteErrorPage() {
  const error = useRouteError();
  const message = error?.statusText || error?.message || 'Неизвестная ошибка';

  return (
    <div className="container narrow center-page">
      <title>Ошибка — MythKeeper</title>
      <h1>Что-то пошло не так</h1>
      <p className="muted">{message}</p>
      <div className="hero-actions">
        <button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>
          Перезагрузить
        </button>
        <Link to="/" className="btn btn-ghost">На главную</Link>
      </div>
    </div>
  );
}
