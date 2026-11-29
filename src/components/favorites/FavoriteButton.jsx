import { useFavorites } from '../../hooks/useFavorites.js';

/** Heart toggle. `creature` needs id, name, mythology and rarity (a list summary is enough). */
export default function FavoriteButton({ creature, withLabel = false }) {
  const { isFavorite, toggle } = useFavorites();
  const active = isFavorite(creature.id);
  const label = active ? `Убрать ${creature.name} из избранного` : `Добавить ${creature.name} в избранное`;

  return (
    <button
      type="button"
      className={`favorite-button ${active ? 'favorite-active' : ''} ${withLabel ? 'favorite-with-label' : ''}`}
      aria-pressed={active}
      aria-label={withLabel ? undefined : label}
      title={label}
      onClick={(event) => {
        event.preventDefault(); // the button may sit next to a card link
        toggle(creature);
      }}
    >
      <span aria-hidden="true">{active ? '♥' : '♡'}</span>
      {withLabel && <span>{active ? 'В избранном' : 'В избранное'}</span>}
    </button>
  );
}
