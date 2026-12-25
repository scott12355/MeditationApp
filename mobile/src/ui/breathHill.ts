import type { Technique } from '../lib/breathing';

type Lengths = Pick<Technique, 'in' | 'hold' | 'out' | 'rest'>;
type Box = { width: number; inset: number; top: number; base: number };

/** Where the hill turns: the top of the climb, the start of the way down, and the bottom again. */
function corners(t: Lengths, o: Box) {
  'worklet';
  const k = (o.width - o.inset * 2) / (t.in + t.hold + t.out + t.rest);
  const full = o.inset + t.in * k;
  const falling = full + t.hold * k;
  return { full, falling, empty: falling + t.out * k };
}

/** The technique drawn as a hill: up for the in breath, flat for holds, down for the out breath. */
export function breathHill(t: Lengths, o: Box & { floor: number }) {
  'worklet';
  const { full, falling, empty } = corners(t, o);
  const slope = (x1: number, y1: number, x2: number, y2: number) => `C${(x1 + x2) / 2} ${y1} ${(x1 + x2) / 2} ${y2} ${x2} ${y2}`;
  return {
    path: `M0 ${o.base}H${o.inset}${slope(o.inset, o.base, full, o.top)}H${falling}${slope(falling, o.top, empty, o.base)}H${o.width}V${o.floor}H0Z`,
    peak: (full + falling) / 2,
  };
}

/** Time for the sun to come up at the start of the hill, and again to set at the end. */
const EDGE = 1;
export const tripSeconds = (t: Technique) => t.in + t.hold + t.out + t.rest + EDGE * 2;

/** The sun's centre as it follows the hill in time with the breath. It goes back to the start while it is out of sight. */
export function sunOnHill(t: Technique, seconds: number, o: Box, radius: number) {
  'worklet';
  const { full, falling, empty } = corners(t, o);
  const under = radius + 6;
  const past = seconds - EDGE;
  if (past < 0) return { x: o.inset, y: o.base + under * Math.min(1, -past / EDGE) };
  // The same curve as the drawn slope.
  const slope = (p: number, x1: number, y1: number, x2: number, y2: number) => {
    const q = 1 - p;
    const eased = p * p * (3 - 2 * p);
    return { x: q * q * q * x1 + 3 * q * p * ((x1 + x2) / 2) + p * p * p * x2, y: y1 + (y2 - y1) * eased };
  };
  if (past < t.in) return slope(past / t.in, o.inset, o.base, full, o.top);
  const held = past - t.in;
  if (held < t.hold) return { x: full + ((falling - full) * held) / t.hold, y: o.top };
  const out = held - t.hold;
  if (out < t.out) return slope(out / t.out, falling, o.top, empty, o.base);
  const rest = out - t.out;
  const end = o.width - o.inset;
  if (rest < t.rest) return { x: empty + ((end - empty) * rest) / t.rest, y: o.base };
  return { x: end, y: o.base + under * Math.min(1, (rest - t.rest) / EDGE) };
}
