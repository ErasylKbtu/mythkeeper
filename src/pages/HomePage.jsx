import { Link } from 'react-router';

const STEPS = [
  { title: 'Изучите бестиарий', text: '110+ существ из мифов казахов, японцев, славян, кельтов, греков и других народов.' },
  { title: 'Постройте вольеры', text: 'Выберите биом, площадь, температуру и уровень защиты.' },
  { title: 'Заселяйте с умом', text: 'Хищник рядом с травоядным, слабая защита или чужой биом — заповедник не позволит.' },
  { title: 'Проживайте дни', text: 'Счастливые существа приносят доход, несчастные могут сбежать.' },
];

export default function HomePage() {
  return (
    <div className="container">
      <section className="hero">
        <p className="eyebrow">Mythical Creature Sanctuary Manager</p>
        <h1>Заповедник для тех, кого не существует</h1>
        <p className="hero-text">
          Самрук, Жезтырнак, Кицунэ, Грифон — соберите своих мифических существ,
          постройте для них вольеры и сделайте так, чтобы никто не сбежал.
        </p>
        <div className="hero-actions">
          <Link to="/creatures" className="btn btn-primary">Открыть бестиарий</Link>
          <Link to="/signup" className="btn btn-ghost">Создать заповедник</Link>
        </div>
      </section>

      <section aria-labelledby="how-title">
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
