import { breathingStats } from '../stats';

const now = new Date(2026, 11, 24, 12);
let n = 0;
const s = (y: number, m: number, d: number, o = {}) => ({
  id: String(n++), startedAt: new Date(y, m - 1, d, 9).getTime(), techniqueName: 'Box Breathing',
  completedCycles: 10, seconds: 160, completed: true, ...o,
});

test('no sessions gives zeros and no favourite', () => {
  expect(breathingStats([], now)).toMatchObject({
    sessions: 0, seconds: 0, breaths: 0, currentStreak: 0, longestStreak: 0, week: 0, month: 0, favourite: null,
  });
});

test('only completed sessions count', () => {
  expect(breathingStats([s(2026, 12, 24), s(2026, 12, 24, { completed: false })], now).sessions).toBe(1);
});

test('two sessions on one day are one streak day', () => {
  expect(breathingStats([s(2026, 12, 24), s(2026, 12, 24), s(2026, 12, 23)], now).currentStreak).toBe(2);
});

test('the streak survives until the end of the day after the last session', () => {
  expect(breathingStats([s(2026, 12, 23), s(2026, 12, 22)], now).currentStreak).toBe(2);
  expect(breathingStats([s(2026, 12, 22), s(2026, 12, 21)], now).currentStreak).toBe(0);
});

test('longest streak finds the best past run', () => {
  const r = breathingStats([s(2026, 12, 24), s(2026, 11, 3), s(2026, 11, 2), s(2026, 11, 1)], now);
  expect(r).toMatchObject({ longestStreak: 3, currentStreak: 1 });
});

test('week starts on Monday and month on the first', () => {
  const r = breathingStats([s(2026, 12, 21), s(2026, 12, 20), s(2026, 11, 30)], now);
  expect(r).toMatchObject({ week: 1, month: 2 });
});

test('favourite is the most practised technique', () => {
  const r = breathingStats([s(2026, 12, 1), s(2026, 12, 2, { techniqueName: 'Equal Breathing' }), s(2026, 12, 3, { techniqueName: 'Equal Breathing' })], now);
  expect(r.favourite).toBe('Equal Breathing');
});

test('achievements unlock from totals and the longest streak', () => {
  const names = (list: any[]) => breathingStats(list, now).achievements.filter((a) => a.earned).map((a) => a.title);
  expect(names([s(2026, 12, 24, { completedCycles: 8 })])).toEqual(['First Breath']);
  expect(names(Array.from({ length: 7 }, (_, i) => s(2026, 11, 1 + i)))).toEqual(['First Breath', 'Week Warrior']);
  expect(names(Array.from({ length: 100 }, () => s(2026, 11, 1, { seconds: 360 })))).toEqual(['First Breath', 'Centurion', 'Breath Millennial', 'Time Master']);
});
