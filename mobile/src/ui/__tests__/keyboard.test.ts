import { scrollToClear } from '../useTyping';

test('stays at the top when the button already shows above the keyboard', () => {
  expect(scrollToClear({ button: 470, keyboard: 540 })).toBe(0);
});

test('scrolls just enough to lift a covered button clear of the keyboard', () => {
  expect(scrollToClear({ button: 416, keyboard: 390 })).toBe(38);
});
