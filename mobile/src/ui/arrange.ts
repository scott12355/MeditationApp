/** The widest a line of writing or a button gets. */
const COLUMN = 520;
const GUTTER = 20;

type Side = { paddingLeft: number; paddingRight: number; content: number };

/** Centres a column between the insets, never closer to them than the gutter. */
function column(width: number, left: number, right: number): Side {
  const usable = width - left - right;
  const content = Math.min(COLUMN, usable - GUTTER * 2);
  const gutter = (usable - content) / 2;
  return { paddingLeft: left + gutter, paddingRight: right + gutter, content };
}

/**
 * Lucen has two parts: a sky, and a page below it. With room to spare sideways they sit side by side instead,
 * split exactly down the middle so iPhone Duo folds between them.
 * `left` and `right` are safe area insets. iPhone Duo puts its controls down one side, so they often differ.
 */
export function arrange({ width, height, left, right }: { width: number; height: number; left: number; right: number }) {
  const usable = width - left - right;
  const wide = width > height && usable >= 640;
  const half = width / 2;
  const sky = wide
    ? { width: half, centre: (left + half) / 2, ...column(half, left, 0) }
    : { width, centre: left + usable / 2, ...column(width, left, right) };
  const page = wide ? { left: half, width: half, ...column(half, 0, right) } : { left: 0, width, ...column(width, left, right) };
  const roomy = usable >= 600;
  /** The figure is what people come to sit with, so it grows with the sky around it. */
  const figure = wide ? Math.min(320, Math.round(half * 0.5)) : roomy ? Math.min(300, Math.round(usable * 0.36)) : null;
  return { wide, roomy, figure, sky, page, column: column(width, left, right) };
}
