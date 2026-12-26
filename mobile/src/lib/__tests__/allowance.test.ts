import { goes } from '../allowance';

const today = '2026-12-24'; // a Thursday
const left = (freeLeft: number, nextFreeDay: string | null = null) => ({ freeLeft, nextFreeDay });

test('Lucen+ can always make one, and is told nothing about free ones', () => {
  expect(goes({ premium: true, allowance: left(0, '2026-12-30'), today })).toEqual({ open: true, line: null });
});
test('counts the free ones down', () => {
  expect(goes({ premium: false, allowance: left(5), today })).toEqual({ open: true, line: '5 free meditations left' });
  expect(goes({ premium: false, allowance: left(1), today })).toEqual({ open: true, line: 'This is your last free one' });
});
test('after that, says when the next is due', () => {
  const next = (day: string) => goes({ premium: false, allowance: left(0, day), today });
  expect(next('2026-12-24')).toEqual({ open: true, line: 'Your free meditation this week' });
  expect(next('2026-11-01')).toEqual({ open: true, line: 'Your free meditation this week' });
  expect(next('2026-12-25')).toEqual({ open: false, line: 'Your next free meditation is tomorrow' });
  expect(next('2026-12-28')).toEqual({ open: false, line: 'Your next free meditation is on Monday' });
});
test('a week away is not mistaken for today', () => {
  expect(goes({ premium: false, allowance: left(0, '2026-12-31'), today }).line).toBe('Your next free meditation is on Thursday 31 December');
});
test('leaves it to the backend until the phone has heard how many are left', () => {
  expect(goes({ premium: false, allowance: null, today })).toEqual({ open: true, line: null });
});
