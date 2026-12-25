import { besideFigure, opensFullScreen, plusScale } from '../plansLayout';

test('iPhones keep the sheet, while iPhone Duo and iPad use the whole screen, open or closed', () => {
  expect(opensFullScreen({ width: 440, height: 956 })).toBe(false);
  expect(opensFullScreen({ width: 466, height: 678 })).toBe(true);
  expect(opensFullScreen({ width: 951, height: 669 })).toBe(true);
  expect(opensFullScreen({ width: 744, height: 1133 })).toBe(true);
});

test('the scene shrinks and grows with the sky it gets, within reason', () => {
  expect(plusScale(236)).toBe(1);
  expect(plusScale(118)).toBe(0.5);
  expect(plusScale(1000)).toBe(2);
});

test('beside the plans, the figure takes the room the words leave it', () => {
  expect(besideFigure({ ground: 620, words: 280, most: 303 })).toBe(303);
  expect(besideFigure({ ground: 480, words: 280, most: 238 })).toBe(176);
  expect(besideFigure({ ground: 480, words: 470, most: 238 })).toBe(0);
});
