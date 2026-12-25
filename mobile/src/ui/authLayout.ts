type Screen = { height: number; top: number; tall: boolean; typing: boolean; words?: number };

/**
 * How much of a sign-in screen the horizon takes. It sinks while someone types, so the form and its button stay above the keyboard.
 * `words` is the room the text and buttons need below it. Given that, the scene takes the rest, up to about half the screen.
 */
export function sceneHeight({ height, top, tall, typing, words }: Screen) {
  if (typing) return top + 76;
  const usual = top + Math.round(height * (tall ? 0.34 : 0.22));
  return words === undefined ? usual : Math.max(usual, Math.min(top + Math.round(height * 0.52), height - words));
}

/** From the bottom of the scene up to where the figure sits. */
export const GROUND = 58;
/** The figure's size, small enough that the sun behind it isn't cut off at the top. */
export const sceneFigure = ({ scene, top, most }: { scene: number; top: number; most: number }) => Math.min(most, Math.floor((scene - GROUND - top) / 0.98));
