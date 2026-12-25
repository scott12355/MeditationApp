/** What a tab leaves free at the bottom while the mini player is showing. */
export const MINI_PLAYER_SPACE = 78;

/** The sun and the figure are drawn for a figure this wide, and grow together. */
export const FIGURE = 168;
export const SUN = 172;

/** Moods, note and button, with the space around them. */
const CHECK_IN = 341;
/** The tallest keyboard, on an iPad on its side or upright. */
const KEYBOARD = 400;
/** Sky under the clock for the date and title. */
const TITLE = 76;
/** How much of the figure shows above the horizon it sits on. */
const ABOVE_GROUND = 0.893;

type Screen = { height: number; top: number; bottom: number; typing: boolean; playing: boolean; wide: boolean; figure: number | null };

/**
 * Today's scene takes what the check-in and the mini player leave, or a whole half when they sit beside it.
 * While someone writes below it, it is only a strip of sky, so the note and its button stay above the keyboard.
 */
export function todayScene({ height, top, bottom, typing, playing, wide, figure: big }: Screen) {
  const left = height - CHECK_IN - bottom - (playing ? MINI_PLAYER_SPACE : 0);
  /** On a tall iPad there is room above the keyboard for more than a strip. */
  const spare = height - KEYBOARD - CHECK_IN;
  const bare = typing && !wide && spare < top + 220;
  const scene = wide ? height : bare ? top + 104 : typing ? Math.min(spare, Math.round(height * 0.62)) : Math.max(top + 220, Math.min(big ? Math.round(height * 0.62) : 470, left));
  const ground = scene - (wide ? Math.round(height * 0.24) : bare ? 24 : 58);
  const figure = Math.max(0, Math.min(big ?? FIGURE, Math.floor((ground - top - (wide ? 40 : TITLE)) / ABOVE_GROUND)));
  return { height: scene, ground, figure, bare };
}

/** `above` is how far a mood lifts the sun over the horizon in a full-size scene. In a short one it stops under the title. */
export function sunCentre(above: number, { ground, figure, top }: { ground: number; figure: number; top: number }) {
  'worklet';
  const scale = figure / FIGURE;
  return Math.max(ground - above * scale, top + TITLE + (SUN / 2) * scale);
}
