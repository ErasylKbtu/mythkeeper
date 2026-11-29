import { useEffect, useState } from 'react';
import { useDebounce } from '../../hooks/useDebounce.js';

const DEBOUNCE_MS = 400;

/**
 * Search input with debounce.
 *
 * `value` is the search in the URL, `onCommit` writes a new one. Typing only updates local
 * state; the URL (and so the request) changes once typing pauses, or at once on Enter.
 * If the URL changes from outside (back button, reset), the input shows the new value.
 */
export default function SearchBar({ value, onCommit }) {
  const [text, setText] = useState(value);
  const [shownValue, setShownValue] = useState(value);
  const debounced = useDebounce(text, DEBOUNCE_MS);

  // The URL changed: show it (React's "adjust state while rendering" pattern).
  // Skip it when it is just our own commit, so a space the user is typing isn't trimmed away.
  if (value !== shownValue) {
    setShownValue(value);
    if (value !== text.trim()) setText(value);
  }

  useEffect(() => {
    // Only commit once the debounce has caught up with what is typed; otherwise a stale
    // debounced value could overwrite a search that just came from the URL.
    if (debounced !== text) return;
    const next = debounced.trim();
    if (next !== value) onCommit(next);
  }, [debounced, text, value, onCommit]);

  const handleSubmit = (event) => {
    event.preventDefault();
    const next = text.trim();
    if (next !== value) onCommit(next);
  };

  return (
    <form className="search-bar" role="search" onSubmit={handleSubmit}>
      <label htmlFor="creature-search" className="visually-hidden">Поиск по бестиарию</label>
      <input
        id="creature-search"
        type="search"
        placeholder="Самрук, дракон, медные когти…"
        value={text}
        maxLength={100}
        autoComplete="off"
        onChange={(event) => setText(event.target.value)}
      />
      {text && (
        <button type="button" className="search-clear" aria-label="Очистить поиск" onClick={() => setText('')}>
          ×
        </button>
      )}
    </form>
  );
}
