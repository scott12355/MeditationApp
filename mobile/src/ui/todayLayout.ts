/** What a tab leaves free at the bottom while the mini player is showing. */
export const MINI_PLAYER_SPACE = 78;

/** Today's scene takes what the check-in and the mini player leave. While someone writes it is only a strip of sky, so the note and its button stay above the keyboard. */
export function todaySceneHeight({ height, top, typing, playing }: { height: number; top: number; typing: boolean; playing: boolean }) {
  if (typing) return top + 104;
  return Math.max(330, Math.min(470, height - 424 - (playing ? MINI_PLAYER_SPACE : 0)));
}
