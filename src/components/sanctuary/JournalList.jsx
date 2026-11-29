const coinsFormat = new Intl.NumberFormat('ru');
const signed = (value) => `${value > 0 ? '+' : value < 0 ? '−' : ''}${coinsFormat.format(Math.abs(value))}`;

/** Day journal, newest first. Each day expands to show its events. */
export default function JournalList({ journal, limit }) {
  if (journal.length === 0) {
    return <p className="muted">Журнал пуст. Нажмите «Прожить день», и здесь появится первая запись.</p>;
  }

  const shown = limit ? journal.slice(0, limit) : journal;
  return (
    <ul className="journal-list">
      {shown.map((entry) => {
        const balance = entry.coinsAfter - entry.coinsBefore;
        return (
          <li key={entry.day} className="journal-entry">
            <details>
              <summary>
                <span className="journal-day">День {entry.day}</span>
                <span className={balance >= 0 ? 'delta-up' : 'delta-down'}>{signed(balance)}</span>
                <span className="muted">
                  {entry.residentCount} жильц. · счастье {entry.avgHappiness ?? '—'}%
                  {entry.escapedCount > 0 && <strong className="delta-down"> · побегов: {entry.escapedCount}</strong>}
                  {!entry.fed && <strong className="delta-down"> · голод</strong>}
                </span>
              </summary>
              <dl className="journal-money">
                <div><dt>Доход</dt><dd>{signed(entry.income)}</dd></div>
                <div><dt>Расходы</dt><dd>{signed(-entry.expenses)}</dd></div>
                {entry.penalties > 0 && <div><dt>Штрафы</dt><dd>{signed(-entry.penalties)}</dd></div>}
                <div><dt>Баланс</dt><dd>{coinsFormat.format(entry.coinsBefore)} → {coinsFormat.format(entry.coinsAfter)}</dd></div>
              </dl>
              {entry.events?.length > 0 && (
                <ul className="report-events">
                  {entry.events.map((event, index) => (
                    <li key={`${event.type}-${index}`} className={`event-${event.type}`}>{event.text}</li>
                  ))}
                </ul>
              )}
            </details>
          </li>
        );
      })}
    </ul>
  );
}
