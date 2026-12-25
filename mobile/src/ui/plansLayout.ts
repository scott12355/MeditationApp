/** The widest iPhone is 440 points across and iPhone Duo is 466 when closed. A sheet leaves these bigger screens too little room, or wastes it. */
export const opensFullScreen = ({ width, height }: { width: number; height: number }) => Math.min(width, height) >= 460;

/** The Lucen+ scene is drawn for this height, and grows or shrinks with the sky it gets. */
const DRAWN = 236;
export const plusScale = (height: number) => Math.min(2, Math.max(0.45, height / DRAWN));

/** `words` is where the list above the figure ends. It leaves space for the sun behind its head. Without room for a figure worth seeing, there is none. */
export function besideFigure({ ground, words, most }: { ground: number; words: number; most: number }) {
  const room = ground - words - 24;
  return room < 80 ? 0 : Math.min(most, room);
}
