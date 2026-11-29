const coinsFormat = new Intl.NumberFormat('ru');
const signed = (value) => `${value > 0 ? '+' : value < 0 ? '−' : ''}${coinsFormat.format(Math.abs(value))}`;

/**
 * Balance change per day (one bar per journal day, oldest left).
 * Gains go up in blue, losses go down in orange: position and colour both carry the sign,
 * so it reads without colour too. Hover or focus a bar for details; a table view is below.
 *
 * @param days [{ day, net, income, expenses, penalties, escaped, fed }]
 */
export default function BalanceChart({ days }) {
  if (days.length === 0) {
    return <p className="muted">Проживите хотя бы один день — здесь появится график баланса.</p>;
  }

  const maxGain = Math.max(0, ...days.map((d) => d.net));
  const maxLoss = Math.max(0, ...days.map((d) => -d.net));
  const range = maxGain + maxLoss || 1;
  const zeroFromTop = (maxGain / range) * 100; // % of the plot height above the zero line
  const last = days[days.length - 1];

  return (
    <figure className="balance-chart">
      <div className="chart-legend" aria-hidden="true">
        <span><span className="swatch swatch-gain" />День в плюсе</span>
        <span><span className="swatch swatch-loss" />День в минусе</span>
      </div>

      <div className="chart-body">
        <div className="chart-axis" aria-hidden="true">
          <span>{signed(maxGain)}</span>
          <span>{maxLoss > 0 ? signed(-maxLoss) : '0'}</span>
        </div>

        <ol className="chart-plot" aria-label="Изменение баланса по дням">
          <span className="chart-zero" style={{ top: `${zeroFromTop}%` }} aria-hidden="true" />
          {days.map((d) => {
            const height = (Math.abs(d.net) / range) * 100;
            const style = d.net >= 0
              ? { bottom: `${100 - zeroFromTop}%`, height: `${height}%` }
              : { top: `${zeroFromTop}%`, height: `${height}%` };
            const description = `День ${d.day}: ${signed(d.net)} монет. Доход ${signed(d.income)}, расходы ${signed(-d.expenses)}`
              + `${d.penalties ? `, штрафы ${signed(-d.penalties)}` : ''}${d.escaped ? `, побегов: ${d.escaped}` : ''}${d.fed ? '' : ', голод'}.`;
            return (
              <li key={d.day} className="chart-col" tabIndex={0} aria-label={description}>
                <span className={`chart-bar ${d.net >= 0 ? 'chart-gain' : 'chart-loss'}`} style={style} />
                {d === last && (
                  <span className="chart-direct-label" style={d.net >= 0 ? { bottom: `calc(${100 - zeroFromTop + height}% + 4px)` } : { top: `calc(${zeroFromTop + height}% + 4px)` }}>
                    {signed(d.net)}
                  </span>
                )}
                <span className="chart-tooltip" role="tooltip">
                  <strong>День {d.day}: {signed(d.net)}</strong>
                  <span>Доход {signed(d.income)}</span>
                  <span>Расходы {signed(-d.expenses)}</span>
                  {d.penalties > 0 && <span>Штрафы {signed(-d.penalties)}</span>}
                  {d.escaped > 0 && <span>Побегов: {d.escaped}</span>}
                  {!d.fed && <span>Голодный день</span>}
                </span>
                <span className="chart-day" aria-hidden="true">{d.day}</span>
              </li>
            );
          })}
        </ol>
      </div>

      <details className="chart-table">
        <summary>Показать таблицей</summary>
        <table>
          <thead>
            <tr><th scope="col">День</th><th scope="col">Доход</th><th scope="col">Расходы</th><th scope="col">Штрафы</th><th scope="col">Итог</th></tr>
          </thead>
          <tbody>
            {days.map((d) => (
              <tr key={d.day}>
                <th scope="row">{d.day}</th>
                <td>{signed(d.income)}</td>
                <td>{signed(-d.expenses)}</td>
                <td>{d.penalties ? signed(-d.penalties) : '—'}</td>
                <td>{signed(d.net)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
