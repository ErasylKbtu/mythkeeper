/**
 * Temporary block for pages that are built in later stages.
 * Lists what the page will contain so the plan is visible in the running app.
 */
export default function PagePlaceholder({ stage, items }) {
  return (
    <div className="card placeholder">
      <p className="placeholder-stage">Будет готово на этапе {stage}</p>
      <ul>
        {items.map((item) => <li key={item}>{item}</li>)}
      </ul>
    </div>
  );
}
