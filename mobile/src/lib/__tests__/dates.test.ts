import { addDays, dayFromKey, dayKey, monthGrid, weekOf } from '../dates';

test('day key uses the local calendar day, not UTC', () => {
  expect(dayKey(new Date(2026, 5, 3, 0, 5))).toBe('2026-06-03');
  expect(dayKey(new Date(2026, 11, 31, 23, 59))).toBe('2026-12-31');
});

test('a day key reads back as that local day', () => {
  const d = dayFromKey('2026-03-29');
  expect([d.getFullYear(), d.getMonth(), d.getDate()]).toEqual([2026, 2, 29]);
});

test('adding days crosses months and clock changes', () => {
  expect(addDays('2026-03-28', 2)).toBe('2026-03-30');
  expect(addDays('2026-01-01', -1)).toBe('2025-12-31');
});

test('the week starts on Monday, including when today is Sunday', () => {
  expect(weekOf('2026-12-27')).toEqual([
    '2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24', '2026-12-25', '2026-12-26', '2026-12-27',
  ]);
  expect(weekOf('2026-12-21')[0]).toBe('2026-12-21');
});

test('month grid pads to full Monday-first weeks', () => {
  const g = monthGrid(2026, 11); // December 2026 starts on a Tuesday
  expect(g[0]).toBeNull();
  expect(g[1]).toBe('2026-12-01');
  expect(g.length % 7).toBe(0);
  expect(g.filter(Boolean)).toHaveLength(31);
});
