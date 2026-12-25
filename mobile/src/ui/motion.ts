/** The slow breath behind anything that waits, in seconds. */
export const BREATH = { in: 4, out: 6 };
export const BREATH_SECONDS = BREATH.in + BREATH.out;

/** How full the lungs are, 0 to 1, at a moment in the breath. */
export function breathLevel(seconds: number) {
  'worklet';
  const x = seconds < BREATH.in ? seconds / BREATH.in : 1 - (seconds - BREATH.in) / BREATH.out;
  return 0.5 - Math.cos(Math.PI * x) / 2;
}

/** Each light's place to the side of the sun, -1 to 1, in the order they come up. */
const PLACES = [-0.6, 0.85, 0.3, -1, 0.6, -0.35, 1, -0.8, 0.45, -0.5];
export const MOTES = PLACES.length;
/** How many times a light makes the climb in one breath. A whole number, so the loop has no seam. */
const CLIMBS = 2;

/** Small lights that come up from behind the hill and drift into the sun. */
export function moteAt(i: number, seconds: number, { sun, ground, spread }: { sun: { x: number; y: number }; ground: number; spread: number }) {
  'worklet';
  const along = ((seconds / BREATH_SECONDS) * CLIMBS + i / MOTES) % 1;
  // They start below the lowest edge of the hill's curve, out of sight.
  const from = ground + 48;
  return { along, x: sun.x + PLACES[i] * spread * (1 - along * along), y: from + (sun.y - from) * along };
}
