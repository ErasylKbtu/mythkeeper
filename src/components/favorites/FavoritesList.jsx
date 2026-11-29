import { useState } from 'react';
import { Link } from 'react-router';
import { LABELS } from '../../../shared/creatureSchema.js';
import { useFavorites } from '../../hooks/useFavorites.js';
import RarityBadge from '../creatures/RarityBadge.jsx';
import EmptyState from '../ui/EmptyState.jsx';

const NOTE_MAX = 200;

function FavoriteItem({ item, onRemove, onSaveNote }) {
  const [editing, setEditing] = useState(false);
  const [note, setNote] = useState(item.note);

  const save = (event) => {
    event.preventDefault();
    onSaveNote(item.creatureId, note);
    setEditing(false);
  };

  return (
    <li className="favorite-item">
      <div className="favorite-head">
        <div>
          <Link to={`/creatures/${item.creatureId}`} className="resident-name">{item.name}</Link>
          <span className="muted"> · {LABELS.mythology[item.mythology]}</span>
        </div>
        <RarityBadge rarity={item.rarity} />
      </div>

      {editing ? (
        <form className="favorite-note-form" onSubmit={save}>
          <label htmlFor={`note-${item.creatureId}`} className="visually-hidden">Заметка о {item.name}</label>
          <textarea
            id={`note-${item.creatureId}`}
            rows={2}
            maxLength={NOTE_MAX}
            value={note}
            placeholder="Например: заселить в горный вольер"
            onChange={(event) => setNote(event.target.value)}
          />
          <div className="favorite-actions">
            <span className="muted">{note.length} / {NOTE_MAX}</span>
            <button type="button" className="link-button" onClick={() => { setNote(item.note); setEditing(false); }}>Отмена</button>
            <button type="submit" className="btn btn-primary btn-small">Сохранить</button>
          </div>
        </form>
      ) : (
        <>
          {item.note && <p className="favorite-note">{item.note}</p>}
          <div className="favorite-actions">
            <button type="button" className="link-button" onClick={() => setEditing(true)}>
              {item.note ? 'Изменить заметку' : 'Добавить заметку'}
            </button>
            <button type="button" className="link-button link-danger" onClick={() => onRemove(item.creatureId)}>Убрать</button>
          </div>
        </>
      )}
    </li>
  );
}

/** Favorites with editable notes. `limit` shows only the newest N (with a link to all). */
export default function FavoritesList({ limit }) {
  const { items, isReady, error, remove, updateNote } = useFavorites();

  if (error) return <p className="form-alert" role="alert">Не удалось загрузить избранное. {error}</p>;
  if (!isReady) return <p className="muted">Загружаем избранное…</p>;

  if (items.length === 0) {
    return (
      <EmptyState title="Избранное пусто" message="Нажмите ♡ на карточке существа, чтобы сохранить его здесь.">
        <Link to="/creatures" className="btn btn-primary">Открыть бестиарий</Link>
      </EmptyState>
    );
  }

  const shown = limit ? items.slice(0, limit) : items;
  return (
    <>
      <ul className="favorite-list">
        {shown.map((item) => (
          <FavoriteItem key={item.creatureId} item={item} onRemove={remove} onSaveNote={updateNote} />
        ))}
      </ul>
      {limit && items.length > limit && (
        <p><Link to="/favorites">Всё избранное ({items.length}) →</Link></p>
      )}
    </>
  );
}
