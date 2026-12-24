import { arrange } from '../arrange';

const none = { left: 0, right: 0 };

test('an iPhone stacks the sky over the page, edge to edge', () => {
  const a = arrange({ width: 402, height: 874, ...none });
  expect(a.wide).toBe(false);
  expect(a.sky).toMatchObject({ width: 402, centre: 201 });
  expect(a.page).toMatchObject({ left: 0, width: 402, paddingLeft: 20, paddingRight: 20, content: 362 });
});

test('iPhone Duo opened flat puts one half each side of the fold', () => {
  const a = arrange({ width: 951, height: 669, left: 0, right: 84 });
  expect(a.wide).toBe(true);
  expect(a.sky.width).toBe(475.5);
  expect(a.page).toMatchObject({ left: 475.5, width: 475.5 });
  expect(a.page.paddingRight).toBeGreaterThanOrEqual(84 + 20);
});

test('controls down the side of a closed iPhone Duo push everything over', () => {
  const a = arrange({ width: 466, height: 678, left: 0, right: 84 });
  expect(a.wide).toBe(false);
  expect(a.sky.width).toBe(466);
  expect(a.sky.centre).toBe(191);
  expect(a.page).toMatchObject({ paddingLeft: 20, paddingRight: 104, content: 342 });
});

test('on the left of a shared Duo screen the controls are on the left', () => {
  expect(arrange({ width: 475, height: 669, left: 84, right: 0 }).page).toMatchObject({ paddingLeft: 104, paddingRight: 20 });
});

test.each([
  { name: 'iPad upright', width: 834, height: 1210, wide: false },
  { name: 'iPad mini on its side', width: 1133, height: 744, wide: true },
  { name: 'iPhone Duo opened tall', width: 669, height: 951, wide: false },
  { name: 'a narrow window on iPad', width: 500, height: 480, wide: false },
])('$name', ({ width, height, wide }) => {
  const a = arrange({ width, height, ...none });
  expect(a.wide).toBe(wide);
  expect(a.page.content).toBeLessThanOrEqual(520);
  expect(a.page.paddingLeft + a.page.content + a.page.paddingRight).toBe(a.page.width);
  expect(a.column.paddingLeft + a.column.content + a.column.paddingRight).toBe(width);
});

test('the figure grows with the sky, and stays as it was on an iPhone', () => {
  const figure = (width: number, height: number) => arrange({ width, height, ...none }).figure;
  expect(figure(402, 874)).toBeNull();
  expect(figure(1210, 834)).toBeGreaterThan(figure(951, 669)!);
  expect(figure(951, 669)).toBeGreaterThan(200);
});
