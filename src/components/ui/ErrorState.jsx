export default function ErrorState({ title = 'Не удалось загрузить данные', message, onRetry }) {
  return (
    <div className="state-box state-error" role="alert">
      <p className="state-title">{title}</p>
      {message && <p className="muted">{message}</p>}
      {onRetry && (
        <button type="button" className="btn btn-primary" onClick={onRetry}>
          Попробовать снова
        </button>
      )}
    </div>
  );
}
