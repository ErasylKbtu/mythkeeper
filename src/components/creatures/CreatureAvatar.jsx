/**
 * Placeholder portrait until illustrations are added: the first letter of the name
 * on the colour of the creature's main habitat. With `image` set, shows the picture.
 */
export default function CreatureAvatar({ creature, size = 'md' }) {
  const habitat = creature.habitats?.[0] ?? 'forest';

  if (creature.image) {
    return <img className={`avatar avatar-${size}`} src={creature.image} alt="" loading="lazy" />;
  }

  return (
    <span className={`avatar avatar-${size} habitat-${habitat}`} aria-hidden="true">
      {creature.name.charAt(0)}
    </span>
  );
}
