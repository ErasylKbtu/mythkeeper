export default function EmptyState({ title, message, children }) {
  return (
    <div className="state-box" role="status">
      <p className="state-title">{title}</p>
      {message && <p className="muted">{message}</p>}
      {children && <div className="state-actions">{children}</div>}
    </div>
  );
}
