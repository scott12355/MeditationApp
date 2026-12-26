import { addDays, dayFromKey, longDay } from './dates';

/** Free meditations as the backend counts them. `nextFreeDay` is set once the first few are used, and can be in the past. */
export type Allowance = { freeLeft: number; nextFreeDay: string | null };

/** Whether someone can make a meditation as things stand, and what to tell them about their free ones. */
export function goes({ premium, allowance, today }: { premium: boolean; allowance: Allowance | null; today: string }): { open: boolean; line: string | null } {
  // Until the phone has heard how many are left, the backend has the say.
  if (premium || !allowance) return { open: true, line: null };
  const { freeLeft, nextFreeDay } = allowance;
  if (freeLeft > 1) return { open: true, line: `${freeLeft} free meditations left` };
  if (freeLeft === 1) return { open: true, line: 'This is your last free one' };
  if (!nextFreeDay || nextFreeDay <= today) return { open: true, line: 'Your free meditation this week' };
  if (nextFreeDay === addDays(today, 1)) return { open: false, line: 'Your next free meditation is tomorrow' };
  // A week from today has today's name, so it needs its date.
  const day = nextFreeDay < addDays(today, 7) ? dayFromKey(nextFreeDay).toLocaleDateString('en-GB', { weekday: 'long' }) : longDay(nextFreeDay);
  return { open: false, line: `Your next free meditation is on ${day}` };
}
