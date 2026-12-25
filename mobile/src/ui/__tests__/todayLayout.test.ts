import { FIGURE, MINI_PLAYER_SPACE, SUN, sunCentre, todayScene } from '../todayLayout';

// Moods, note and button, without what lies below them.
const CHECK_IN = 341;
const calm = { typing: false, playing: false, wide: false, figure: null };
const screens = [
  { name: 'iPhone 16e', height: 844, top: 47, bottom: 83 },
  { name: 'iPhone 17 Pro', height: 874, top: 62, bottom: 83 },
  { name: 'iPhone Duo closed', height: 678, top: 20, bottom: 34 },
  { name: 'iPhone Duo opened tall', height: 951, top: 62, bottom: 83, figure: 250 },
  { name: 'iPad mini upright', height: 1133, top: 80, bottom: 20, figure: 250 },
];

test.each(screens)('the create button clears the mini player on $name', ({ name: _, bottom, ...screen }) => {
  const scene = todayScene({ ...calm, ...screen, bottom, playing: true });
  expect(scene.height + CHECK_IN + MINI_PLAYER_SPACE + bottom).toBeLessThanOrEqual(screen.height + 15);
});

test.each(screens)('the figure stays clear of the title on $name', ({ name: _, ...screen }) => {
  for (const playing of [true, false]) {
    const { ground, figure } = todayScene({ ...calm, ...screen, playing });
    expect(ground - figure * 0.893).toBeGreaterThanOrEqual(screen.top + 75);
    expect(figure).toBeGreaterThanOrEqual(90);
  }
});

test.each(screens)('the highest sun stays below the title on $name', ({ name: _, ...screen }) => {
  for (const playing of [true, false]) {
    const scene = todayScene({ ...calm, ...screen, playing });
    const sun = sunCentre(140, { ...scene, top: screen.top });
    expect(sun - (SUN / 2) * (scene.figure / FIGURE)).toBeGreaterThanOrEqual(screen.top + 76);
  }
});

test('the tick box takes its room from the sky, not from the create button', () => {
  const phone = { ...calm, height: 874, top: 62, bottom: 83 };
  expect(todayScene({ ...phone, asking: true }).height).toBe(todayScene(phone).height - 58);
});

test('the free goes and the support line take theirs from the sky too', () => {
  const phone = { ...calm, height: 874, top: 62, bottom: 83 };
  expect(todayScene({ ...phone, counting: true }).height).toBe(todayScene(phone).height - 34);
  expect(todayScene({ ...phone, supporting: true }).height).toBe(todayScene(phone).height - 58);
});

test('an iPhone keeps the scene it had', () => {
  expect(todayScene({ ...calm, height: 874, top: 62, bottom: 83 })).toEqual({ height: 450, ground: 392, figure: 168, bare: false });
});

test('side by side, the sky fills its half whether or not someone is typing', () => {
  const wide = { ...calm, wide: true, figure: 250, height: 669, top: 24, bottom: 24 };
  expect(todayScene(wide).height).toBe(669);
  expect(todayScene({ ...wide, typing: true, playing: true })).toEqual(todayScene(wide));
});

test('a tall iPad keeps the figure above the keyboard, and a phone only keeps a strip of sky', () => {
  const typing = { ...calm, typing: true };
  const ipad = todayScene({ ...typing, height: 1210, top: 96, bottom: 20, figure: 300 });
  expect(ipad.bare).toBe(false);
  // Moods, note and button still end above a 400 point keyboard.
  expect(ipad.height + CHECK_IN).toBeLessThanOrEqual(1210 - 400 + 40);
  expect(todayScene({ ...typing, height: 874, top: 62, bottom: 83 })).toMatchObject({ height: 166, bare: true });
  expect(todayScene({ ...typing, height: 951, top: 62, bottom: 83, figure: 241 }).bare).toBe(true);
});
