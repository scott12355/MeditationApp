import { addDays, dayKey, weekOf } from './dates';

export type PractisedSession = {
  startedAt: number;
  techniqueName: string;
  completedCycles: number;
  seconds: number;
  completed: boolean;
};

export const WEEK_GOAL = 7;

export function breathingStats(all: PractisedSession[], now = new Date()) {
  const done = all.filter((s) => s.completed);
  const today = dayKey(now);
  const days = new Set(done.map((s) => dayKey(new Date(s.startedAt))));

  let longestStreak = 0;
  for (const day of days) {
    if (days.has(addDays(day, -1))) continue;
    let run = 1;
    while (days.has(addDays(day, run))) run++;
    longestStreak = Math.max(longestStreak, run);
  }

  let currentStreak = 0;
  let cursor = days.has(today) ? today : addDays(today, -1);
  while (days.has(cursor)) {
    currentStreak++;
    cursor = addDays(cursor, -1);
  }

  const monday = weekOf(today)[0];
  const onDay = (s: PractisedSession) => dayKey(new Date(s.startedAt));
  const counts = new Map<string, number>();
  for (const s of done) counts.set(s.techniqueName, (counts.get(s.techniqueName) ?? 0) + 1);

  const sessions = done.length;
  const seconds = done.reduce((n, s) => n + s.seconds, 0);
  const breaths = done.reduce((n, s) => n + s.completedCycles, 0);

  return {
    sessions,
    seconds,
    breaths,
    currentStreak,
    longestStreak,
    practisedToday: days.has(today),
    week: done.filter((s) => onDay(s) >= monday && onDay(s) <= today).length,
    month: done.filter((s) => onDay(s).slice(0, 7) === today.slice(0, 7)).length,
    favourite: [...counts].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null,
    achievements: [
      { title: 'First Breath', detail: 'Finish your first session', earned: sessions >= 1 },
      { title: 'Week Warrior', detail: 'Practise 7 days in a row', earned: longestStreak >= 7 },
      { title: 'Centurion', detail: 'Finish 100 sessions', earned: sessions >= 100 },
      { title: 'Breath Millennial', detail: 'Take 1,000 guided breaths', earned: breaths >= 1000 },
      { title: 'Time Master', detail: 'Breathe for 10 hours in total', earned: seconds >= 36000 },
    ],
  };
}
