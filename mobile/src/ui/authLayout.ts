/** How much of a sign-in screen the horizon takes. It sinks while someone types, so the form and its button stay above the keyboard. */
export function sceneHeight({ height, top, tall, typing }: { height: number; top: number; tall: boolean; typing: boolean }) {
  return top + (typing ? 76 : Math.round(height * (tall ? 0.34 : 0.22)));
}
