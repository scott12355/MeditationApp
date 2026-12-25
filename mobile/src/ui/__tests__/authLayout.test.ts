import { sceneFigure, sceneHeight } from '../authLayout';

// Padding, title, gap, two fields, gap, button.
const SIGN_IN_FORM = 20 + 34 + 16 + 109 + 16 + 54;
// The keyboard with its password bar.
const phones = [
  { name: 'iPhone SE', height: 667, top: 20, keyboard: 304 },
  { name: 'iPhone 16e', height: 844, top: 47, keyboard: 346 },
  { name: 'iPhone 17 Pro Max', height: 956, top: 62, keyboard: 346 },
];

test.each(phones)('the Sign in button stays above the keyboard on $name', ({ height, top, keyboard }) => {
  expect(sceneHeight({ height, top, tall: true, typing: true }) + SIGN_IN_FORM).toBeLessThanOrEqual(height - keyboard);
});

test('the scene keeps room for the Back button while typing', () => {
  expect(sceneHeight({ height: 667, top: 20, tall: false, typing: true })).toBeGreaterThanOrEqual(20 + 6 + 44 + 6);
});

test('the scene is taller when nobody is typing', () => {
  expect(sceneHeight({ height: 844, top: 47, tall: true, typing: false })).toBe(334);
});

test('on Welcome the scene takes what the words and button leave', () => {
  const words = 330;
  expect(sceneHeight({ height: 874, top: 62, tall: true, typing: false, words })).toBe(516);
  expect(sceneHeight({ height: 678, top: 20, tall: true, typing: false, words })).toBe(348);
  expect(sceneHeight({ height: 667, top: 20, tall: true, typing: false, words: 500 })).toBe(247);
});

test('the sun behind the figure stays on screen', () => {
  expect(sceneFigure({ scene: 250, top: 20, most: 190 })).toBe(175);
  expect(sceneFigure({ scene: 334, top: 47, most: 190 })).toBe(190);
});
