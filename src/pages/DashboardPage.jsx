import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router';
import { LABELS } from '../../shared/creatureSchema.js';
import BalanceChart from '../components/dashboard/BalanceChart.jsx';
import BarList from '../components/dashboard/BarList.jsx';
import StatTile from '../components/dashboard/StatTile.jsx';
import HappinessBar from '../components/enclosures/HappinessBar.jsx';
import LiveDayButton from '../components/sanctuary/LiveDayButton.jsx';
import ErrorState from '../components/ui/ErrorState.jsx';
import PageLoader from '../components/ui/PageLoader.jsx';
import { bucketOf, buildDashboard, HAPPINESS_BUCKETS } from '../domain/dashboardStats.js';
import { useSanctuary } from '../hooks/useSanctuary.js';

const coinsFormat = new Intl.NumberFormat('ru');
const signed = (value) => `${value > 0 ? '+' : value < 0 ? '−' : ''}${coinsFormat.format(Math.abs(value))}`;
const BUCKET_TONE = { happy: 'free', ok: 'busy', risk: 'full' };
const BUCKET_KEYS = HAPPINESS_BUCKETS.map((b) => b.key);

export default function DashboardPage() {
  const { status, error, profile, enclosures, residents, activeResidents, journal } = useSanctuary();
  // The happiness filter lives in the URL (?happiness=risk), so it survives a reload and can be shared.
  const [searchParams, setSearchParams] = useSearchParams();
  const filter = BUCKET_KEYS.includes(searchParams.get('happiness')) ? searchParams.get('happiness') : null;

  const dashboard = useMemo(
    () => buildDashboard({ profile, enclosures, residents, journal }),
    [profile, enclosures, residents, journal],
  );

  const enclosureNames = useMemo(() => Object.fromEntries(enclosures.map((e) => [e.id, e.name])), [enclosures]);
  const tableRows = useMemo(
    () => activeResidents
      .filter((r) => !filter || bucketOf(r.happiness) === filter)
      .sort((a, b) => a.happiness - b.happiness),
    [activeResidents, filter],
  );

  const setFilter = (key) => {
    setSearchParams(key && key !== filter ? { happiness: key } : {}, { replace: true });
  };

  if (status === 'error') return <ErrorState title="Не удалось загрузить заповедник" message={error} />;
  if (status !== 'ready') return <PageLoader label="Считаем статистику…" />;

  const { stats, byMythology, byEnclosure, byHappiness, history, atRisk } = dashboard;
  const maxMythology = Math.max(1, ...byMythology.map((m) => m.count));

  if (enclosures.length === 0 && residents.length === 0) {
    return (
      <>
        <title>Дашборд — MythKeeper</title>
        <h1>Дашборд</h1>
        <section className="card onboarding">
          <h2>С чего начать</h2>
          <ol className="steps">
            <li className="card step"><h3>Постройте вольер</h3><p>Выберите биом, площадь и защиту.</p><Link to="/enclosures/new">Построить →</Link></li>
            <li className="card step"><h3>Заселите существо</h3><p>Откройте бестиарий и нажмите «Заселить».</p><Link to="/creatures">В бестиарий →</Link></li>
            <li className="card step"><h3>Проживите день</h3><p>Счастливые жильцы приносят доход.</p><span className="muted">Кнопка — вверху справа</span></li>
          </ol>
        </section>
      </>
    );
  }

  return (
    <>
      <title>Дашборд — MythKeeper</title>
      <div className="page-head">
        <div>
          <h1>Дашборд</h1>
          <p className="muted page-subtitle">День {profile.day} · прожито дней: {stats.daysLived}</p>
        </div>
      </div>

      {atRisk.length > 0 && (
        <div className="form-alert risk-alert" role="status">
          <span>
            Могут сбежать: {atRisk.map((r) => r.nickname || r.creature.name).join(', ')}. Улучшите их вольеры до следующего дня.
          </span>
          <button type="button" className="link-button" onClick={() => setFilter('risk')}>Показать</button>
        </div>
      )}

      <dl className="stat-grid dashboard-stats">
        <StatTile label="Жильцы" value={stats.residents} hint={`в вольерах: ${stats.enclosures}`} />
        <StatTile
          label="Среднее счастье"
          value={stats.avgHappiness === null ? '—' : `${stats.avgHappiness}%`}
          hint="ниже 25% — риск побега"
        />
        <StatTile
          label="Монеты"
          value={coinsFormat.format(stats.coins)}
          hint={stats.lastDayNet === null ? 'дней ещё не было' : `за последний день: ${signed(stats.lastDayNet)}`}
        />
        <StatTile label="Расходы в день" value={coinsFormat.format(stats.dailyCosts)} hint={`корм ${stats.feedCost} + содержание ${stats.upkeepCost}`} />
        <StatTile label="Доход в день (прогноз)" value={coinsFormat.format(stats.expectedIncome)} hint={`итог: ${signed(stats.expectedNet)} в день`} />
        <StatTile label="Побеги" value={stats.escaped} hint={`выпущено на волю: ${stats.released}`} />
      </dl>

      <section className="card dashboard-chart" aria-labelledby="balance-title">
        <div className="section-head">
          <h2 id="balance-title">Баланс по дням</h2>
          <LiveDayButton className="btn btn-ghost btn-small" />
        </div>
        <BalanceChart days={history} />
      </section>

      <div className="dashboard-grid">
        <section className="card" aria-labelledby="mythology-title">
          <h2 id="mythology-title">Жильцы по мифологиям</h2>
          {byMythology.length === 0 ? <p className="muted">Пока никто не живёт.</p> : (
            <BarList
              ariaLabel="Жильцы по мифологиям, ссылки на бестиарий"
              items={byMythology.map((m) => ({
                key: m.key,
                label: m.label,
                value: m.count,
                percent: (m.count / maxMythology) * 100,
                to: `/creatures?mythology=${m.key}`,
              }))}
            />
          )}
          <p className="field-hint">Нажмите, чтобы найти ещё существ этой мифологии.</p>
        </section>

        <section className="card" aria-labelledby="enclosures-title">
          <h2 id="enclosures-title">Заполненность вольеров</h2>
          {byEnclosure.length === 0 ? <p className="muted">Вольеров пока нет.</p> : (
            <BarList
              ariaLabel="Заполненность вольеров, ссылки на вольеры"
              items={byEnclosure.map((e) => ({
                key: e.id,
                label: e.name,
                hint: LABELS.habitat[e.biome],
                value: e.fill,
                percent: e.fill,
                display: `${e.fill}%`,
                tone: e.fill >= 90 ? 'full' : e.fill >= 60 ? 'busy' : 'free',
                to: `/enclosures/${e.id}`,
              }))}
            />
          )}
        </section>

        <section className="card" aria-labelledby="happiness-title">
          <h2 id="happiness-title">Счастье жильцов</h2>
          <BarList
            ariaLabel="Жильцы по уровню счастья, фильтр таблицы"
            items={byHappiness.map((b) => ({
              key: b.key,
              label: b.label,
              hint: b.hint,
              value: b.count,
              percent: stats.residents > 0 ? (b.count / stats.residents) * 100 : 0,
              tone: BUCKET_TONE[b.key],
              selected: filter === b.key,
              onClick: () => setFilter(b.key),
            }))}
          />
          <p className="field-hint">Нажмите, чтобы отфильтровать таблицу жильцов ниже.</p>
        </section>
      </div>

      <section className="card" aria-labelledby="residents-table-title">
        <div className="section-head">
          <h2 id="residents-table-title">
            Жильцы{filter && `: ${HAPPINESS_BUCKETS.find((b) => b.key === filter).label.toLowerCase()}`} ({tableRows.length})
          </h2>
          {filter && <button type="button" className="link-button" onClick={() => setFilter(null)}>Показать всех</button>}
        </div>
        {tableRows.length === 0 ? (
          <p className="muted">{filter ? 'В этой группе никого нет.' : 'Пока никто не живёт.'}</p>
        ) : (
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">Жилец</th>
                  <th scope="col">Вольер</th>
                  <th scope="col">Мифология</th>
                  <th scope="col">Корм</th>
                  <th scope="col" className="col-happiness">Счастье</th>
                </tr>
              </thead>
              <tbody>
                {tableRows.map((r) => (
                  <tr key={r.id}>
                    <th scope="row"><Link to={`/creatures/${r.creatureId}`}>{r.nickname || r.creature.name}</Link></th>
                    <td><Link to={`/enclosures/${r.enclosureId}`}>{enclosureNames[r.enclosureId] ?? '—'}</Link></td>
                    <td>{LABELS.mythology[r.creature.mythology]}</td>
                    <td>{r.creature.feedCost}</td>
                    <td><HappinessBar value={r.happiness} label={`Счастье: ${r.nickname || r.creature.name}`} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
