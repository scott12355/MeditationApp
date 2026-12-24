import Svg, { Circle, G, Path, Text } from 'react-native-svg';

import { color } from './theme';

const outlines = {
  forward: 'M9 5l7 7-7 7',
  back: 'M15 5l-7 7 7 7',
  down: 'M5 9l7 7 7-7',
  close: 'M6 6l12 12M18 6L6 18',
  check: 'M5 12.5l4.5 4.5L19 7.5',
};
const solids = {
  play: 'M6 3.5v17a1.2 1.2 0 0 0 1.8 1L21 13a1.2 1.2 0 0 0 0-2L7.8 2.5A1.2 1.2 0 0 0 6 3.5z',
  pause: 'M6 4h4v16H6zM14 4h4v16h-4z',
};

export function Icon({ name, size = 22, tint = color.ink, weight = 2.4 }: { name: keyof typeof outlines | keyof typeof solids; size?: number; tint?: string; weight?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {name in solids ? (
        <Path d={solids[name as keyof typeof solids]} fill={tint} />
      ) : (
        <Path d={outlines[name as keyof typeof outlines]} fill="none" stroke={tint} strokeWidth={weight} strokeLinecap="round" strokeLinejoin="round" />
      )}
    </Svg>
  );
}

export function NoteIcon({ size = 19, tint = color.white }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={tint} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M9 18V6l11-2v12" />
      <Circle cx={6.5} cy={18} r={2.5} />
      <Circle cx={17.5} cy={16} r={2.5} />
    </Svg>
  );
}

export function SkipIcon({ forward, tint = color.white }: { forward?: boolean; tint?: string }) {
  return (
    <Svg width={44} height={44} viewBox="0 0 44 44" fill="none" stroke={tint} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round">
      <G transform={forward ? 'translate(44 0) scale(-1 1)' : undefined}>
        <Path d="M10 13.5A15.5 15.5 0 1 0 22 7.5h-3" />
        <Path d="M23.5 2.5L18 7.5l5.5 5" />
      </G>
      <Text x={22} y={27.5} textAnchor="middle" fontSize={13} fontWeight="600" fill={tint} stroke="none">
        15
      </Text>
    </Svg>
  );
}

