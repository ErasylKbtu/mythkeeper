import { Link } from 'react-router';
import { LABELS, MYTHOLOGIES } from '../../shared/creatureSchema.js';
import { useCreaturesMeta } from '../hooks/useCreatures.js';

const FEATURES = [
  ['Бестиарий', 'Серверный поиск, 8 фильтров, сортировка и пагинация — всё хранится в адресе страницы.'],
  ['Вольеры', 'Биом, площадь, температура и уровень защиты; создание, изменение и снос.'],
  ['Заселение', 'Проверка совместимости: биом, защита, место, хищники и травоядные, бюджет, легендарные — в одном экземпляре.'],
  ['Прожить день', 'Счастье стремится к комфорту, случаются настроения и побеги, посетители приносят доход.'],
  ['Избранное', 'С заметками; у гостя — в браузере, после входа — в аккаунте.'],
  ['Офлайн', 'Приложение устанавливается, а весь бестиарий сохраняется в браузере — поиск и фильтры работают без интернета.'],
];

export default function AboutPage() {
  const { data: meta } = useCreaturesMeta();

  return (
    <div className="container narrow about">
      <title>О проекте — MythKeeper</title>
      <h1>О проекте</h1>
      <p className="hero-text">
        MythKeeper — финальный проект по React. Пользователь изучает бестиарий мифических существ,
        строит вольеры, заселяет в них существ с проверкой совместимости и проживает дни своего заповедника.
      </p>

      <h2>Что умеет</h2>
      <dl className="about-features">
        {FEATURES.map(([title, text]) => (
          <div key={title}><dt>{title}</dt><dd>{text}</dd></div>
        ))}
      </dl>

      <h2>Бестиарий</h2>
      <p>
        {meta ? `${meta.total} существ` : 'Существа'} из {MYTHOLOGIES.length} мифологий. Описания — краткие пересказы
        легенд и поверий; игровые характеристики (опасность, размер, рацион, нужная площадь) придуманы для
        механики заповедника и не претендуют на научность.
      </p>
      {meta && (
        <ul className="about-mythologies">
          {MYTHOLOGIES.map((mythology) => (
            <li key={mythology}>
              <Link to={`/creatures?mythology=${mythology}`}>{LABELS.mythology[mythology]}</Link>
              <span className="muted"> {meta.counts.mythology[mythology]}</span>
            </li>
          ))}
        </ul>
      )}

      <h2>Как это сделано</h2>
      <ul>
        <li>React 19, React Router 7 (вложенные маршруты, ленивая загрузка страниц), Redux Toolkit</li>
        <li>API бестиария — Vercel Serverless Functions: поиск, фильтры, сортировка и пагинация на сервере</li>
        <li>Firebase Authentication и Cloud Firestore с правилами безопасности: каждый видит только свой заповедник</li>
        <li>PWA: Service Worker кэширует приложение и данные, есть офлайн-страница и уведомление об обновлении</li>
        <li>Правила заповедника — чистые функции с unit-тестами</li>
      </ul>

      <h2>Изображения</h2>
      <p className="muted">
        Пока у существ нет иллюстраций: портрет заменяет первая буква имени на цвете родной среды обитания.
        Если иллюстрации появятся, они будут только из открытых источников (Wikimedia Commons, The Met Open Access,
        Openverse и др.) с указанием автора и лицензии на этой странице.
      </p>
    </div>
  );
}
