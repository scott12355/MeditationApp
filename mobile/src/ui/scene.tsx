import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';

import { FIGURE_BODY, FIGURE_LINES } from './artwork';
import { color, moodOf } from './theme';

/** `breath` is how full its lungs are, 0 to 1. It grows a little from where it sits. */
export function Figure({ width, mood = 4, breath, style }: { width: number; mood?: number; breath?: SharedValue<number>; style?: StyleProp<ViewStyle> }) {
  const chest = useAnimatedStyle(() => ({ transform: [{ scaleX: 1 + 0.015 * (breath?.value ?? 0) }, { scaleY: 1 + 0.035 * (breath?.value ?? 0) }] }));
  const mouth = moodOf(mood)!.mouth;
  return (
    <Animated.View style={[styles.figure, style, chest]} accessible accessibilityRole="image" accessibilityLabel="Lucen’s meditating figure">
      <Svg width={width} height={(width * 562) / 567} viewBox="0 0 567 562">
        <Path d={FIGURE_BODY} fill={color.skin} />
        <Path d={FIGURE_LINES} fill={color.line} fillRule="evenodd" />
        <Path d={mouth} fill={mood === 5 ? color.line : 'none'} stroke={color.line} strokeWidth={13} strokeLinecap="round" strokeLinejoin="round" />
      </Svg>
    </Animated.View>
  );
}

/** A curved horizon across its sky. `bow` is how far the middle rises. */
export function Hill({ top, width, height, fill = color.hill, bow = 34 }: { top: number; width: number; height: number; fill?: string; bow?: number }) {
  return (
    <Svg style={{ position: 'absolute', left: 0, top }} width={Math.ceil(width)} height={height}>
      <Path d={`M0 ${bow}Q${width / 2} ${-bow} ${width} ${bow}V${height}H0Z`} fill={fill} />
    </Svg>
  );
}

/** A day in miniature: the sky, sun and hill for one mood. `outlined` keeps its edge where the sky behind it matches. */
export function Stamp({ mood, size, outlined }: { mood: number | null; size: number; outlined?: boolean }) {
  const m = moodOf(mood);
  return (
    <View style={[styles.stamp, { width: size, height: size, borderRadius: size / 2, backgroundColor: m?.sky ?? '#E3DEC2' }]}>
      {m && (
        <Svg width={size} height={size} viewBox="0 0 40 40">
          <Circle cx={20} cy={m.stampY} r={8.5} fill={color.sun} />
          <Path d="M0 29Q20 23.5 40 29V40H0Z" fill={color.hill} />
        </Svg>
      )}
      {outlined && <View style={[StyleSheet.absoluteFill, { borderRadius: size / 2, borderWidth: 1.5, borderColor: 'rgba(31,59,82,0.22)' }]} />}
    </View>
  );
}

const styles = StyleSheet.create({ stamp: { overflow: 'hidden' }, figure: { transformOrigin: '50% 88%' } });
