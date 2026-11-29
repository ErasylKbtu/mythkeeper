import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { useAuth } from '../../hooks/useAuth.js';
import { useCompatibility } from '../../hooks/useCompatibility.js';
import { useOnlineStatus } from '../../hooks/useOnlineStatus.js';
import { useSanctuary } from '../../hooks/useSanctuary.js';
import PageLoader from '../ui/PageLoader.jsx';
import CompatibilityReport from './CompatibilityReport.jsx';

const coinsFormat = new Intl.NumberFormat('ru');

/**
 * «Заселить» on a creature page — the custom business operation.
 * Guests are invited to sign in; signed-in users pick an enclosure and see a live
 * compatibility report before paying.
 */
export default function SettlePanel({ creature }) {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) return null;

  if (!isAuthenticated) {
    const redirect = encodeURIComponent(location.pathname);
    return (
      <section className="card settle-panel" aria-labelledby="settle-title">
        <h2 id="settle-title">Поселить у себя</h2>
        <p className="muted">Заведите заповедник, чтобы заселять существ в свои вольеры.</p>
        <div className="hero-actions">
          <Link to={`/signup?redirect=${redirect}`} className="btn btn-primary">Создать заповедник</Link>
          <Link to={`/login?redirect=${redirect}`} className="btn btn-ghost">Войти</Link>
        </div>
      </section>
    );
  }

  return <SettleForm creature={creature} />;
}

function SettleForm({ creature }) {
  const navigate = useNavigate();
  const { status, profile, settle } = useSanctuary();
  const { options, best } = useCompatibility(creature);
  const { isOnline } = useOnlineStatus();
  const [selectedId, setSelectedId] = useState(null);
  const [nickname, setNickname] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(null);

  if (status !== 'ready') {
    return <section className="card settle-panel"><PageLoader label="Загружаем заповедник…" /></section>;
  }

  const buildLink = `/enclosures/new?biome=${creature.habitats[0]}`;

  if (options.length === 0) {
    return (
      <section className="card settle-panel" aria-labelledby="settle-title">
        <h2 id="settle-title">Поселить у себя</h2>
        <p className="muted">В заповеднике пока нет вольеров.</p>
        <Link to={buildLink} className="btn btn-primary">Построить вольер для {creature.name}</Link>
      </section>
    );
  }

  const chosenId = options.some((o) => o.enclosure.id === selectedId) ? selectedId : (best ?? options[0].enclosure.id);
  const { enclosure, report } = options.find((o) => o.enclosure.id === chosenId);
  const canSubmit = report.canSettle && isOnline && !pending;

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!canSubmit) return;
    setPending(true);
    setError(null);
    try {
      await settle(creature, enclosure.id, nickname);
      navigate(`/enclosures/${enclosure.id}`);
    } catch (message) {
      setError(String(message));
      setPending(false);
    }
  };

  return (
    <section className="card settle-panel" aria-labelledby="settle-title">
      <h2 id="settle-title">Поселить у себя</h2>
      <form className="form settle-form" onSubmit={handleSubmit}>
        <div className="field">
          <label htmlFor="settle-enclosure">Вольер</label>
          <select
            id="settle-enclosure"
            value={chosenId}
            onChange={(event) => { setSelectedId(event.target.value); setError(null); }}
          >
            {options.map(({ enclosure: option, report: optionReport }) => (
              <option key={option.id} value={option.id}>
                {option.name} — {optionReport.canSettle ? `комфорт ${optionReport.predictedComfort}` : 'не подходит'}
              </option>
            ))}
          </select>
        </div>

        <CompatibilityReport report={report} />

        {!best && (
          <p className="muted">
            Ни один вольер не подходит. <Link to={buildLink}>Построить подходящий</Link>
          </p>
        )}

        <div className="field">
          <label htmlFor="settle-nickname">Кличка <span className="muted">(необязательно)</span></label>
          <input
            id="settle-nickname"
            maxLength={30}
            value={nickname}
            placeholder={creature.name}
            onChange={(event) => setNickname(event.target.value)}
          />
        </div>

        <p className="settle-price">
          Цена: <strong>{report.fee}</strong> монет · останется {coinsFormat.format(Math.max(0, (profile?.coins ?? 0) - report.fee))}
        </p>

        {error && <p className="form-alert" role="alert">{error}</p>}
        {!isOnline && <p className="form-info">Нужен интернет, чтобы заселить существо.</p>}

        <button type="submit" className="btn btn-primary btn-block" disabled={!canSubmit}>
          {pending ? 'Заселяем…' : `Заселить за ${report.fee} монет`}
        </button>
      </form>
    </section>
  );
}
