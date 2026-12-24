export const color = {
  ink: '#1F3B52',
  line: '#30587C',
  sun: '#F79F45',
  cream: '#EFEBD3',
  paper: '#FBF9EC',
  hill: '#7FA861',
  green: '#2C7A2A',
  land: '#2A6A35',
  mute: '#566052',
  rule: '#DAD4B5',
  skin: '#FFF6E4',
  white: '#FFFFFF',
  danger: '#B3261E',
  night: '#1F3B52',
  nightHill: '#3C6A8C',
  nightGround: '#16304A',
};

/** Rounded lettering close to the hand-drawn logo. Everything else uses the system font. */
export const display = { semibold: 'Quicksand_600SemiBold', bold: 'Quicksand_700Bold' };

export type Mood = 1 | 2 | 3 | 4 | 5;
export const moods = [
  { value: 1, label: 'Very low', sky: '#A9BFCB', stampY: 31, mouth: 'M256 150Q283.5 126 311 150' },
  { value: 2, label: 'Low', sky: '#C3D3D0', stampY: 25.5, mouth: 'M260 146Q283.5 132 307 146' },
  { value: 3, label: 'Okay', sky: '#DCE4CC', stampY: 20, mouth: 'M260 141L307 141' },
  { value: 4, label: 'Good', sky: '#FBDDA9', stampY: 14, mouth: 'M260 135Q283.5 156 307 135' },
  { value: 5, label: 'Great', sky: '#FFE08F', stampY: 9.5, mouth: 'M255 131Q283.5 172 312 131Z' },
] as const;

export const moodOf = (value: number | null | undefined) => moods.find((m) => m.value === value) ?? null;
