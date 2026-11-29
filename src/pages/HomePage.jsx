import { Link } from 'react-router';
import { MYTHOLOGIES, HABITATS } from '../../shared/creatureSchema.js';
import CreatureCard, { CreatureCardSkeleton } from '../components/creatures/CreatureCard.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { useCreatures, useCreaturesMeta } from '../hooks/useCreatures.js';
import '../styles/catalog.css';

const STEPS = [
  { title: 'Изучите бестиарий', text: 'Существа из мифов казахов, японцев, славян, кельтов, греков и других народов.' },
  { title: 'Постройте вольеры', text: 'Выберите биом, площадь, температуру и уровень защиты.' },
  { title: 'Заселяйте с умом', text: 'Хищник рядом с травоядным, слабая защита или чужой биом — заповедник не позволит.' },
  { title: 'Проживайте дни', text: 'Счастливые существа приносят доход, несчастные могут сбежать.' },
];

// Same normalized query strings the catalog uses, so these requests share its cache.
const LEGENDARY_QUERY = 'rarity=legendary&limit=6';
const STEPPE_QUERY = 'mythology=kazakh%2Cturkic&sort=danger&order=desc&limit=6';

function CreatureStrip({ queryString }) {
  const { data, error } = useCreatures(queryString);
  if (error) return <p className="muted">Не удалось загрузить существ. <Link to="/creatures">Открыть бестиарий</Link></p>;
  return (
    <ul className="creature-grid">
      {data
        ? data.data.map((creature) => <CreatureCard key={creature.id} creature={creature} returnSearch={`?${queryString}`} />)
        : Array.from({ length: 3 }, (_, i) => <CreatureCardSkeleton key={i} />)}
    </ul>
  );
}

export default function HomePage() {
  const { isAuthenticated, user } = useAuth();
  const { data: meta } = useCreaturesMeta();

  return (
    <div className="container">
      <title>MythKeeper — заповедник мифических существ</title>
      <section className="hero">
        <p className="eyebrow">Mythical Creature Sanctuary Manager</p>
        <h1>Заповедник для тех, кого не существует</h1>
        <p className="hero-text">
          Самрук, Жезтырнак, Кицунэ, Грифон — соберите своих мифических существ,
          постройте для них вольеры и сделайте так, чтобы никто не сбежал.
        </p>
        <div className="hero-actions">
          <Link to="/creatures" className="btn btn-primary">Открыть бестиарий</Link>
          {isAuthenticated
            ? <Link to="/dashboard" className="btn btn-ghost">Мой заповедник{user.displayName ? `, ${user.displayName}` : ''}</Link>
            : <Link to="/signup" className="btn btn-ghost">Создать заповедник</Link>}
        </div>
        <dl className="hero-stats">
          <div><dt>существ</dt><dd>{meta?.total ?? '…'}</dd></div>
          <div><dt>мифологий</dt><dd>{MYTHOLOGIES.length}</dd></div>
          <div><dt>сред обитания</dt><dd>{HABITATS.length}</dd></div>
        </dl>
      </section>

      <section className="home-section" aria-labelledby="legendary-title">
        <div className="section-head">
          <h2 id="legendary-title">Легендарные существа</h2>
          <Link to="/creatures?rarity=legendary">Все легендарные →</Link>
        </div>
        <p className="muted">Каждое может жить в заповеднике только в одном экземпляре.</p>
        <CreatureStrip queryString={LEGENDARY_QUERY} />
      </section>

      <section className="home-section" aria-labelledby="steppe-title">
        <div className="section-head">
          <h2 id="steppe-title">Мифы Великой степи</h2>
          <Link to="/creatures?mythology=kazakh,turkic">Казахские и тюркские →</Link>
        </div>
        <p className="muted">От небесного волка Кок бори до Жезтырнак с медными когтями — самые опасные первыми.</p>
        <CreatureStrip queryString={STEPPE_QUERY} />
      </section>

      <section className="home-section" aria-labelledby="how-title">
        <h2 id="how-title">Как это работает</h2>
        <ol className="steps">
          {STEPS.map((step) => (
            <li key={step.title} className="card step">
              <h3>{step.title}</h3>
              <p>{step.text}</p>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
