import { MINI_PLAYER_SPACE, todaySceneHeight } from '../todayLayout';

// Moods, note, button and the tab bar below them.
const CHECK_IN = 424;
const phones = [
  { name: 'iPhone 16e', height: 844, top: 47 },
  { name: 'iPhone 17 Pro', height: 874, top: 62 },
];

test.each(phones)('the create button clears the mini player on $name', ({ height, top }) => {
  const scene = todaySceneHeight({ height, top, typing: false, playing: true });
  expect(scene + CHECK_IN + MINI_PLAYER_SPACE).toBeLessThanOrEqual(height);
});

test('the scene keeps its full height when nothing is loaded', () => {
  expect(todaySceneHeight({ height: 874, top: 62, typing: false, playing: false })).toBe(450);
});
