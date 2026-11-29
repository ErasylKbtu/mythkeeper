/** Page numbers to show: first, last, current ±1, with "…" for gaps. */
function pageItems(page, totalPages) {
  const pages = new Set([1, totalPages, page - 1, page, page + 1]);
  const sorted = [...pages].filter((p) => p >= 1 && p <= totalPages).sort((a, b) => a - b);
  const items = [];
  sorted.forEach((p, index) => {
    if (index > 0 && p - sorted[index - 1] > 1) items.push(`gap-${p}`);
    items.push(p);
  });
  return items;
}

export default function Pagination({ page, totalPages, onChange }) {
  if (totalPages <= 1) return null;

  return (
    <nav className="pagination" aria-label="Страницы">
      <button type="button" className="btn btn-ghost" disabled={page <= 1} onClick={() => onChange(page - 1)}>
        ← Назад
      </button>
      <ol>
        {pageItems(page, totalPages).map((item) => (
          typeof item === 'number' ? (
            <li key={item}>
              <button
                type="button"
                className={`page-button ${item === page ? 'page-current' : ''}`}
                aria-current={item === page ? 'page' : undefined}
                aria-label={`Страница ${item}`}
                onClick={() => onChange(item)}
              >
                {item}
              </button>
            </li>
          ) : (
            <li key={item} className="page-gap" aria-hidden="true">…</li>
          )
        ))}
      </ol>
      <button type="button" className="btn btn-ghost" disabled={page >= totalPages} onClick={() => onChange(page + 1)}>
        Вперёд →
      </button>
    </nav>
  );
}
