import { Link } from 'react-router';

export default function OfflinePage() {
  return (
    <div className="container narrow center-page">
      <h1>Нет подключения</h1>
      <p>Эта страница ещё не сохранена для офлайн-режима.</p>
      <p className="muted">Уже открытые существа и ваши вольеры по-прежнему доступны.</p>
      <Link to="/" className="btn btn-primary">На главную</Link>
    </div>
  );
}
