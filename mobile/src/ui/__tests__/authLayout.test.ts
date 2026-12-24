import { sceneHeight } from '../authLayout';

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
