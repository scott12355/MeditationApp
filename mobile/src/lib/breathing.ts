export type PhaseKind = 'in' | 'hold' | 'out' | 'rest';

export type Technique = {
  id: number;
  name: string;
  summary: string;
  instructions: string;
  benefits: string;
  in: number;
  hold: number;
  out: number;
  rest: number;
  cycles: number;
  premium: boolean;
};

/** Ids and names match what the old app and the backend already store. */
export const techniques: Technique[] = [
  {
    id: 1, name: '4-7-8 Technique', summary: 'Settle down before sleep', in: 4, hold: 7, out: 8, rest: 0, cycles: 8, premium: false,
    instructions: 'Inhale quietly through your nose for 4 counts, hold for 7, then exhale through your mouth for 8.',
    benefits: 'Helps reduce anxiety, promotes sleep and calms the nervous system.',
  },
  {
    id: 2, name: 'Box Breathing', summary: 'Steady your focus', in: 4, hold: 4, out: 4, rest: 4, cycles: 10, premium: false,
    instructions: 'Also known as square breathing. Inhale for 4, hold for 4, exhale for 4, hold for 4.',
    benefits: 'Improves focus and reduces stress. Used by Navy SEALs for stress management.',
  },
  {
    id: 3, name: 'Equal Breathing', summary: 'Even breaths, in and out', in: 5, hold: 0, out: 5, rest: 0, cycles: 15, premium: true,
    instructions: 'Breathe in and out for equal counts of 5.',
    benefits: 'Balances the nervous system and improves concentration.',
  },
  {
    id: 4, name: 'Relaxing Breath', summary: 'Longer out breaths for quick calm', in: 4, hold: 0, out: 6, rest: 0, cycles: 12, premium: true,
    instructions: 'Inhale for 4, then let the exhale run longer, for 6.',
    benefits: 'Quick stress relief, and better preparation for sleep.',
  },
  {
    id: 5, name: 'Energizing Breath', summary: 'A lift for the morning', in: 6, hold: 2, out: 4, rest: 0, cycles: 8, premium: true,
    instructions: 'Take a long inhale for 6, hold for 2, then exhale for 4.',
    benefits: 'Increases energy, improves alertness and lifts your mood.',
  },
];

export const phaseLabel: Record<PhaseKind, string> = { in: 'Breathe in', hold: 'Hold', out: 'Breathe out', rest: 'Hold' };

export const phasesOf = (t: Technique) =>
  (['in', 'hold', 'out', 'rest'] as const).map((kind) => ({ kind, seconds: t[kind] })).filter((p) => p.seconds > 0);

type Lengths = Pick<Technique, PhaseKind>;

const cycleSeconds = (t: Technique) => t.in + t.hold + t.out + t.rest;
export const totalSeconds = (t: Technique) => cycleSeconds(t) * t.cycles;

export const cyclesDone = (t: Technique, elapsed: number) => Math.min(t.cycles, Math.floor(elapsed / cycleSeconds(t)));

/** How full the lungs are, 0 to 1, after `elapsed` seconds. Runs on the UI thread, so the sun keeps time when the app is busy. */
export function lungsAt(t: Lengths, elapsed: number) {
  'worklet';
  const into = elapsed % (t.in + t.hold + t.out + t.rest);
  if (into < t.in) return 0.5 - Math.cos((Math.PI * into) / t.in) / 2;
  const out = into - t.in - t.hold;
  if (out < 0) return 1;
  return out < t.out ? 0.5 + Math.cos((Math.PI * out) / t.out) / 2 : 0;
}

/** Where a session is after `elapsed` seconds. */
export function breathAt(t: Technique, elapsed: number) {
  if (elapsed >= totalSeconds(t)) return { cycle: t.cycles, kind: phasesOf(t).at(-1)!.kind, count: 0, done: true };
  const cycle = Math.floor(elapsed / cycleSeconds(t)) + 1;
  let into = elapsed - (cycle - 1) * cycleSeconds(t);
  const phases = phasesOf(t);
  let i = 0;
  while (into >= phases[i].seconds) into -= phases[i++].seconds;
  const { kind, seconds } = phases[i];
  return { cycle, kind, count: Math.ceil(seconds - into), done: false };
}
