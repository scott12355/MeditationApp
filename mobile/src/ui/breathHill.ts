import type { Technique } from '../lib/breathing';

/** The technique drawn as a hill: up for the in breath, flat for holds, down for the out breath. */
export function breathHill(t: Technique, o: { width: number; inset: number; top: number; base: number; floor: number }) {
  const k = (o.width - o.inset * 2) / (t.in + t.hold + t.out + t.rest);
  const full = o.inset + t.in * k;
  const falling = full + t.hold * k;
  const empty = falling + t.out * k;
  const slope = (x1: number, y1: number, x2: number, y2: number) => `C${(x1 + x2) / 2} ${y1} ${(x1 + x2) / 2} ${y2} ${x2} ${y2}`;
  return {
    path: `M0 ${o.base}H${o.inset}${slope(o.inset, o.base, full, o.top)}H${falling}${slope(falling, o.top, empty, o.base)}H${o.width}V${o.floor}H0Z`,
    peak: (full + falling) / 2,
  };
}
