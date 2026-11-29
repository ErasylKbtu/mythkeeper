/**
 * Seeded random numbers.
 *
 * The day simulation uses randomness (moods, escapes), but it must be reproducible:
 * the same sanctuary on the same day always gives the same result. That makes the
 * rules testable and lets the defense demo be repeated exactly.
 */

/** FNV-1a: turns any string into a 32-bit seed. */
export function hashString(text) {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

/** Mulberry32: a small, fast generator. Returns a function giving numbers in [0, 1). */
export function mulberry32(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createRng(seedText) {
  return mulberry32(hashString(seedText));
}
