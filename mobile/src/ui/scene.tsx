import { useEffect, type PropsWithChildren } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { Easing, useAnimatedProps, useAnimatedStyle, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';

import { FIGURE_BODY, FIGURE_LINES } from './artwork';
import { mouthPath } from './motion';
import { color, moodOf } from './theme';

const AnimatedPath = Animated.createAnimatedComponent(Path);

/** The figure's canvas, and where it is cut: through the solid line of the collar, so the join can't show, and at the lap. */
const CANVAS = { width: 567, height: 562 };
const NECK = 193;
const LAP = 360;
/** How much longer the chest gets on a full breath. The head and shoulders ride up on it. */
const CHEST = 0.075;

/** The mouth moves from one mood to the next instead of swapping. */
function Mouth({ mood }: { mood: number }) {
  const at = useSharedValue(mood);
  useEffect(() => {
    at.value = withTiming(mood, { duration: 450, easing: Easing.inOut(Easing.quad) });
  }, [at, mood]);
  const shape = useAnimatedProps(() => ({ d: mouthPath(at.value) }));
  return <AnimatedPath d={mouthPath(mood)} animatedProps={shape} fill={color.line} stroke={color.line} strokeWidth={13} strokeLinecap="round" strokeLinejoin="round" />;
}

/** A band of the drawing, `from` and `to` in points down from the top. */
function Band({ width, from, to, head, children }: PropsWithChildren<{ width: number; from: number; to: number; head?: boolean }>) {
  const k = CANVAS.width / width;
  return (
    <Svg width={width} height={to - from} viewBox={`0 ${from * k} ${CANVAS.width} ${(to - from) * k}`}>
      {/* The head's skin stops short of the cut. Otherwise a hair of it shows along the edge. */}
      {head ? <Circle cx={284} cy={100} r={88} fill={color.skin} /> : <Path d={FIGURE_BODY} fill={color.skin} />}
      <Path d={FIGURE_LINES} fill={color.line} fillRule="evenodd" />
      {children}
    </Svg>
  );
}

/**
 * `breath` is how full its lungs are, 0 to 1. The chest lengthens, the head and shoulders lift, and the legs stay put.
 * It is drawn in three bands so that only their positions change from frame to frame, and nothing is redrawn.
 */
export function Figure({ width, mood = 4, breath, style }: { width: number; mood?: number; breath?: SharedValue<number>; style?: StyleProp<ViewStyle> }) {
  const height = (width * CANVAS.height) / CANVAS.width;
  const neck = Math.round((NECK * width) / CANVAS.width);
  const lap = Math.round((LAP * width) / CANVAS.width);
  const chest = useAnimatedStyle(() => ({ transform: [{ scaleY: 1 + CHEST * (breath?.value ?? 0) }] }));
  const head = useAnimatedStyle(() => ({ transform: [{ translateY: -(lap - neck) * CHEST * (breath?.value ?? 0) }] }));
  return (
    <View style={[{ width, height }, style]} accessible accessibilityRole="image" accessibilityLabel="Lucen’s meditating figure">
      {breath ? (
        <>
          {/* Each band runs a point under the next, so no gap can show between them. */}
          <Animated.View style={[styles.band, { top: neck, transformOrigin: `50% ${lap - neck}px` }, chest]}>
            <Band width={width} from={neck} to={lap + 1} />
          </Animated.View>
          <View style={[styles.band, { top: lap }]}>
            <Band width={width} from={lap} to={height} />
          </View>
          <Animated.View style={[styles.band, { top: 0 }, head]}>
            <Band head width={width} from={0} to={neck + 1}>
              <Mouth mood={mood} />
            </Band>
          </Animated.View>
        </>
      ) : (
        <Band width={width} from={0} to={height}>
          <Mouth mood={mood} />
        </Band>
      )}
    </View>
  );
}

/** How far each band of light reaches past the sun, and how strong it is. Flat, like everything else in the scene. */
const GLOW = [
  { reach: 0.62, strength: 0.13 },
  { reach: 0.28, strength: 0.22 },
];

/** Two flat bands of light around the sun. They swell with `level`, 0 to 1, and are gone at 0. Put it inside whatever moves the sun. */
export function Glow({ size, level, tint = color.sun }: { size: number; level: SharedValue<number>; tint?: string }) {
  return GLOW.map((band) => <GlowBand key={band.reach} size={size} level={level} tint={tint} {...band} />);
}

function GlowBand({ size, level, tint, reach, strength }: { size: number; level: SharedValue<number>; tint: string; reach: number; strength: number }) {
  const band = useAnimatedStyle(() => ({ opacity: strength * Math.min(1, level.value * 3), transform: [{ scale: 1 + reach * level.value }] }));
  return <Animated.View pointerEvents="none" style={[{ position: 'absolute', width: size, height: size, borderRadius: size / 2, backgroundColor: tint }, band]} />;
}

/** Places in a sky, across and down from 0 to 1, with a size. The groups go out one after another as the sun comes up. */
const STARS = [
  [[0.08, 0.3, 1.6], [0.31, 0.08, 1.2], [0.9, 0.22, 1.9], [0.71, 0.45, 1.1], [0.17, 0.66, 1.3]],
  [[0.2, 0.17, 2], [0.62, 0.05, 1.3], [0.82, 0.58, 1.6], [0.05, 0.52, 1.1], [0.44, 0.26, 1.2]],
  [[0.12, 0.05, 1.2], [0.78, 0.12, 1.4], [0.94, 0.42, 1.2], [0.27, 0.42, 1.7], [0.55, 0.16, 1.7]],
];

/** Stars that come out as the sun goes down. `level` is how high it is, 0 to 1. */
export function Stars({ level, style, width, height }: { level: SharedValue<number>; width: number; height: number; style?: StyleProp<ViewStyle> }) {
  return (
    <View pointerEvents="none" style={[{ position: 'absolute', width, height }, style]}>
      {STARS.map((group, i) => (
        <StarGroup key={i} group={group} until={0.35 + i * 0.22} level={level} width={width} height={height} />
      ))}
    </View>
  );
}

function StarGroup({ group, until, level, width, height }: { group: number[][]; until: number; level: SharedValue<number>; width: number; height: number }) {
  const shine = useAnimatedStyle(() => ({ opacity: 0.85 * Math.max(0, Math.min(1, (until - level.value) / 0.3)) }));
  return (
    <Animated.View style={[StyleSheet.absoluteFill, shine]}>
      <Svg width={width} height={height}>
        {group.map(([x, y, r]) => (
          <Circle key={x} cx={x * width} cy={y * height} r={r} fill={color.paper} />
        ))}
      </Svg>
    </Animated.View>
  );
}

/** The sky down to where the hill has begun all the way across. What sets behind the hill is cut off here, so it can't come out underneath. */
export function Sky({ ground, children }: PropsWithChildren<{ ground: number }>) {
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, height: ground + 40, overflow: 'hidden' }}>
      {children}
    </View>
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

const styles = StyleSheet.create({ stamp: { overflow: 'hidden' }, band: { position: 'absolute', left: 0 } });
