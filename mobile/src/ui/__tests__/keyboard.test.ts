import { isUp, scrollToClear } from '../useTyping';

test('stays at the top when the button already shows above the keyboard', () => {
  expect(scrollToClear({ button: 470, keyboard: 540 })).toBe(0);
});

test('scrolls just enough to lift a covered button clear of the keyboard', () => {
  expect(scrollToClear({ button: 416, keyboard: 390 })).toBe(38);
});

test('a keyboard is up only while it covers a real part of the screen', () => {
  expect(isUp({ keyboard: 810, screen: 1210 })).toBe(true);
  expect(isUp({ keyboard: 390, screen: 678 })).toBe(true);
  // Put away on an iPad: gone, or down to the bar iPadOS leaves for a keyboard someone has plugged in.
  expect(isUp({ keyboard: 1210, screen: 1210 })).toBe(false);
  expect(isUp({ keyboard: 1141, screen: 1210 })).toBe(false);
});
