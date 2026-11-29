import { COMFORT } from '../../domain/constants.js';
import HappinessBar from '../enclosures/HappinessBar.jsx';

/** Result of checkCompatibility: blocking problems, warnings and the predicted comfort with its reasons. */
export default function CompatibilityReport({ report }) {
  return (
    <div className="compat" aria-live="polite">
      {report.errors.length > 0 ? (
        <ul className="compat-list compat-errors" aria-label="Почему нельзя заселить">
          {report.errors.map((problem) => <li key={problem.code}>{problem.message}</li>)}
        </ul>
      ) : (
        <p className="compat-ok">Можно заселять.</p>
      )}

      {report.warnings.length > 0 && (
        <ul className="compat-list compat-warnings" aria-label="Предупреждения">
          {report.warnings.map((warning) => <li key={warning.code}>{warning.message}</li>)}
        </ul>
      )}

      <div className="compat-comfort">
        <span>Прогноз комфорта</span>
        <HappinessBar value={report.predictedComfort} label="Прогноз комфорта" />
      </div>
      <details className="compat-factors">
        <summary>Из чего складывается</summary>
        <ul>
          <li><span>База</span><span>{COMFORT.base}</span></li>
          {report.comfortFactors.map((factor) => (
            <li key={factor.label}>
              <span>{factor.label}</span>
              <span className={factor.delta > 0 ? 'delta-up' : 'delta-down'}>{factor.delta > 0 ? '+' : ''}{factor.delta}</span>
            </li>
          ))}
        </ul>
      </details>
    </div>
  );
}
