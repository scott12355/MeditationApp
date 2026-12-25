import { breathAt, cyclesDone, lungsAt, phasesOf, techniques, totalSeconds } from '../breathing';

const byId = (id: number) => techniques.find((t) => t.id === id)!;

test('phases with no length are skipped', () => {
  expect(phasesOf(byId(3)).map((p) => p.kind)).toEqual(['in', 'out']);
  expect(phasesOf(byId(2)).map((p) => p.kind)).toEqual(['in', 'hold', 'out', 'rest']);
});

test('4-7-8 runs eight cycles of nineteen seconds', () => {
  expect(totalSeconds(byId(1))).toBe(152);
});

test('counts seconds down within a phase', () => {
  expect(breathAt(byId(1), 0)).toMatchObject({ cycle: 1, kind: 'in', count: 4, done: false });
  expect(breathAt(byId(1), 3.5)).toMatchObject({ kind: 'in', count: 1 });
  expect(breathAt(byId(1), 4)).toMatchObject({ kind: 'hold', count: 7 });
  expect(breathAt(byId(1), 19)).toMatchObject({ cycle: 2, kind: 'in', count: 4 });
});

test('lungs fill on the in breath, stay full on the hold and empty on the out breath', () => {
  const t = byId(2);
  expect(lungsAt(t, 0)).toBeCloseTo(0);
  expect(lungsAt(t, 2)).toBeGreaterThan(0.3);
  expect(lungsAt(t, 5)).toBe(1);
  expect(lungsAt(t, 10)).toBeLessThan(0.7);
  expect(lungsAt(t, 14)).toBe(0);
  expect(lungsAt(t, 16 + 5)).toBe(1);
});

test('the sun never jumps, whatever the exercise', () => {
  for (const t of techniques) {
    for (let s = 0; s < totalSeconds(t); s += 0.05) expect(Math.abs(lungsAt(t, s + 0.05) - lungsAt(t, s))).toBeLessThan(0.03);
  }
});

test('is done once every cycle has finished', () => {
  expect(breathAt(byId(1), 151.9).done).toBe(false);
  expect(breathAt(byId(1), 152)).toMatchObject({ done: true, cycle: 8 });
});

test('only full cycles count when stopped early', () => {
  expect(cyclesDone(byId(1), 37.9)).toBe(1);
  expect(cyclesDone(byId(1), 38)).toBe(2);
  expect(cyclesDone(byId(1), 9999)).toBe(8);
});

test('the first two techniques are free', () => {
  expect(techniques.filter((t) => !t.premium).map((t) => t.id)).toEqual([1, 2]);
});
