import { techniques } from '../../lib/breathing';
import { breathHill, sunOnHill, tripSeconds } from '../breathHill';
import { moods } from '../theme';
import { BREATH, breathLevel, follow, glowLevel, MOTES, mouthPath, moteAt } from '../motion';

describe('breathing while a meditation is made', () => {
  test('fills on the way in, empties on the way out, and starts again without a jump', () => {
    expect(breathLevel(0)).toBeCloseTo(0);
    expect(breathLevel(BREATH.in)).toBeCloseTo(1);
    expect(breathLevel(BREATH.in + BREATH.out / 2)).toBeCloseTo(0.5);
    expect(breathLevel(BREATH.in + BREATH.out)).toBeCloseTo(0);
  });

  const sun = { x: 200, y: 280 };
  const at = (i: number, t: number) => moteAt(i, t, { sun, ground: 412, spread: 120 });
  const length = BREATH.in + BREATH.out;

  test('lights come up from behind the hill and end inside the sun', () => {
    for (let i = 0; i < MOTES; i++) {
      const path = Array.from({ length: 400 }, (_, n) => at(i, (n / 400) * length)).sort((a, b) => a.along - b.along);
      expect(path[0].y).toBeGreaterThan(412 + 34);
      expect(Math.hypot(path.at(-1)!.x - sun.x, path.at(-1)!.y - sun.y)).toBeLessThan(20);
    }
  });

  test('lights are back where they began when the breath starts again, and never all in step', () => {
    for (let i = 0; i < MOTES; i++) expect(at(i, length).y).toBeCloseTo(at(i, 0).y);
    expect(new Set(Array.from({ length: MOTES }, (_, i) => at(i, 0).along.toFixed(3))).size).toBe(MOTES);
  });
});

describe('the glow', () => {
  test('is a moment behind the sun, without a jump when the breath starts again', () => {
    expect(glowLevel(2)).toBeLessThan(breathLevel(2));
    expect(glowLevel(7)).toBeGreaterThan(breathLevel(7));
    expect(glowLevel(9.999)).toBeCloseTo(glowLevel(0), 2);
  });

  test('catches up at the same pace however often the screen draws', () => {
    const run = (fps: number) => Array.from({ length: fps }).reduce<number>((g) => follow(g, 1, 1 / fps), 0);
    expect(run(120)).toBeCloseTo(run(30), 5);
    expect(run(60)).toBeGreaterThan(0.8);
  });
});

test('every mood has a mouth, and they change from one to the next without a jump', () => {
  const numbers = (mood: number) => mouthPath(mood).match(/-?[\d.]+/g)!.map(Number);
  expect(new Set(moods.map((m) => mouthPath(m.value))).size).toBe(moods.length);
  for (let m = 1; m < 5; m += 0.01) numbers(m).forEach((n, i) => expect(Math.abs(n - numbers(m + 0.01)[i])).toBeLessThan(1));
  // The sun can swing past the last mood. The mouth can't.
  expect(mouthPath(5.4)).toBe(mouthPath(5));
  expect(mouthPath(0.6)).toBe(mouthPath(1));
});

describe('the sun crossing an exercise', () => {
  const o = { width: 400, inset: 30, top: 60, base: 126, floor: 200 };
  const box = techniques.find((t) => t.name === 'Box Breathing')!;
  const wait = (tripSeconds(box) - 16) / 2;
  const at = (seconds: number) => sunOnHill(box, wait + seconds, o, 30);

  test('climbs for the in breath, stays up for the hold and comes down for the out breath', () => {
    const k = (400 - 60) / 16;
    expect(at(0)).toEqual({ x: 30, y: 126 });
    expect(at(4)).toEqual({ x: 30 + 4 * k, y: 60 });
    expect(at(6)).toEqual({ x: 30 + 6 * k, y: 60 });
    expect(at(12).x).toBeCloseTo(30 + 12 * k);
    expect(at(12).y).toBeCloseTo(126);
    expect(at(14).y).toBe(126);
  });

  test('is hidden behind the hill when it moves back to the start', () => {
    expect(sunOnHill(box, 0, o, 30).y).toBeGreaterThanOrEqual(126 + 30);
    expect(sunOnHill(box, tripSeconds(box), o, 30).y).toBeGreaterThanOrEqual(126 + 30);
  });

  test('reaches the top where the drawing has its peak', () => {
    for (const t of techniques) {
      const trip = (tripSeconds(t) - (t.in + t.hold + t.out + t.rest)) / 2;
      expect(sunOnHill(t, trip + t.in + t.hold / 2, o, 30)).toEqual({ x: expect.closeTo(breathHill(t, o).peak), y: 60 });
    }
  });
});
