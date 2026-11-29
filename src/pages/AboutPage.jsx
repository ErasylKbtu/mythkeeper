export default function AboutPage() {
  return (
    <div className="container narrow">
      <h1>О проекте</h1>
      <p>
        MythKeeper — учебный финальный проект по React. Пользователь изучает каталог
        мифических существ, строит вольеры, заселяет в них существ с проверкой
        совместимости и проживает дни своего заповедника.
      </p>

      <h2>Технологии</h2>
      <ul>
        <li>React 19, React Router 7, Redux Toolkit</li>
        <li>Vercel Serverless Functions — API каталога с поиском, фильтрами и пагинацией</li>
        <li>Firebase Authentication и Cloud Firestore — аккаунты и данные заповедника</li>
        <li>PWA: установка, Service Worker, офлайн-режим</li>
      </ul>

      <h2>Источники изображений</h2>
      <p className="muted">
        Список источников и лицензий появится, когда будут добавлены иллюстрации существ.
      </p>
    </div>
  );
}
