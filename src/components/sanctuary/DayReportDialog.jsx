import { Link } from 'react-router';
import Modal from '../ui/Modal.jsx';

const coinsFormat = new Intl.NumberFormat('ru');
const signed = (value) => `${value > 0 ? '+' : value < 0 ? '−' : ''}${coinsFormat.format(Math.abs(value))}`;

/** What happened during the day that was just lived. `report` is the simulateDay result. */
export default function DayReportDialog({ report, onClose }) {
  const balance = report ? report.coinsAfter - report.coinsBefore : 0;

  return (
    <Modal
      open={Boolean(report)}
      title={report ? `День ${report.day} прожит` : ''}
      onClose={onClose}
      className="day-report"
      footer={(
        <>
          <Link to="/dashboard" className="btn btn-ghost" onClick={onClose}>Дашборд</Link>
          <button type="button" className="btn btn-primary" onClick={onClose}>Дальше</button>
        </>
      )}
    >
      {report && (
        <>
          <dl className="report-money">
            <div><dt>Доход от посетителей</dt><dd className="delta-up">{signed(report.income)}</dd></div>
            <div><dt>{report.fed ? 'Корм и содержание' : 'Только содержание'}</dt><dd className="delta-down">{signed(-report.expenses)}</dd></div>
            {report.penalties > 0 && <div><dt>Штрафы за побеги</dt><dd className="delta-down">{signed(-report.penalties)}</dd></div>}
            <div className="report-total">
              <dt>Баланс</dt>
              <dd>
                {coinsFormat.format(report.coinsBefore)} → <strong>{coinsFormat.format(report.coinsAfter)}</strong>
                {' '}<span className={balance >= 0 ? 'delta-up' : 'delta-down'}>({signed(balance)})</span>
              </dd>
            </div>
          </dl>

          {report.residentUpdates.length > 0 ? (
            <>
              <h3>Жильцы</h3>
              <ul className="report-residents">
                {report.residentUpdates.map((update) => (
                  <li key={update.id} className={update.status === 'escaped' ? 'report-escaped' : ''}>
                    <span>{report.residentNames[update.id]}</span>
                    <span>
                      {update.happinessBefore}% → {update.happiness}%{' '}
                      <span className={update.change >= 0 ? 'delta-up' : 'delta-down'}>
                        ({update.change >= 0 ? '+' : '−'}{Math.abs(update.change)})
                      </span>
                      {update.status === 'escaped' && <strong> сбежал(а)</strong>}
                    </span>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="muted">В заповеднике пока никто не живёт — платим только за содержание вольеров.</p>
          )}

          {report.events.length > 0 && (
            <>
              <h3>События</h3>
              <ul className="report-events">
                {report.events.map((event, index) => (
                  <li key={`${event.type}-${index}`} className={`event-${event.type}`}>{event.text}</li>
                ))}
              </ul>
            </>
          )}
        </>
      )}
    </Modal>
  );
}
