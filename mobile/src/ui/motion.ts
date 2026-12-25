/** The slow breath behind anything that waits, in seconds. */
export const BREATH = { in: 4, out: 6 };
export const BREATH_SECONDS = BREATH.in + BREATH.out;

/** How full the lungs are, 0 to 1, at a moment in the breath. */
export function breathLevel(seconds: number) {
  'worklet';
  const x = seconds < BREATH.in ? seconds / BREATH.in : 1 - (seconds - BREATH.in) / BREATH.out;
  return 0.5 - Math.cos(Math.PI * x) / 2;
}

/** How long the glow takes to catch up with the sun, in seconds. It is what makes the light look soft and the sun heavy. */
const TRAIL = 0.55;

/** The same breath, a moment behind. */
export function glowLevel(seconds: number) {
  'worklet';
  return breathLevel((seconds - TRAIL + BREATH_SECONDS) % BREATH_SECONDS);
}

/** One frame of the glow following a level that has no clock of its own. */
export function follow(glow: number, level: number, frameSeconds: number) {
  'worklet';
  return level + (glow - level) * Math.exp(-frameSeconds / TRAIL);
}

/** Each light's place to the side of the sun, -1 to 1, in the order they come up. */
const PLACES = [-0.6, 0.85, 0.45, -1, 0.65, -0.42, 1, -0.8, 0.55, -0.92, 0.74, -0.5, 0.95, -0.7, 0.6, -0.86, 0.8, -0.55];
export const MOTES = PLACES.length;
/** The breath draws the lights in: they hurry in the middle of the in breath, and nearly hang still on the way out. */
const PULL = 0.8;

/** Small lights that come up from behind the hill and drift into the sun, once in each breath. */
export function moteAt(i: number, seconds: number, { sun, ground, spread }: { sun: { x: number; y: number }; ground: number; spread: number }) {
  'worklet';
  const turn = (2 * Math.PI) / BREATH_SECONDS;
  const middle = turn * (BREATH.in / 2);
  const drawn = seconds + (PULL / turn) * (Math.sin(turn * seconds - middle) + Math.sin(middle));
  const along = (drawn / BREATH_SECONDS + i / MOTES) % 1;
  // They start below the lowest edge of the hill's curve, out of sight.
  const from = ground + 48;
  const sway = Math.sin(along * Math.PI * 2 + i) * 0.08 * Math.sin(along * Math.PI);
  return {
    along,
    x: sun.x + (PLACES[i] * (1 - along * along * along) + sway) * spread,
    y: from + (sun.y - from) * along,
    // Largest on the way up, and small again as the sun takes them in.
    size: 0.45 + 0.55 * Math.sin(Math.PI * along),
  };
}

/** The mouth for each mood: its ends, their height, and how far the lower and upper lip bend. Only "Great" is open. */
const MOUTHS = [
  [256, 311, 150, 126, 126],
  [260, 307, 146, 132, 132],
  [260, 307, 141, 141, 141],
  [260, 307, 135, 156, 156],
  [255, 312, 131, 172, 131],
];

/** The mouth at a mood, or part way between two. */
export function mouthPath(mood: number) {
  'worklet';
  const at = Math.max(1, Math.min(5, mood)) - 1;
  const i = Math.min(3, Math.floor(at));
  const [left, right, y, lower, upper] = MOUTHS[i].map((n, k) => n + (MOUTHS[i + 1][k] - n) * (at - i));
  return `M${left} ${y}Q283.5 ${lower} ${right} ${y}Q283.5 ${upper} ${left} ${y}Z`;
}
