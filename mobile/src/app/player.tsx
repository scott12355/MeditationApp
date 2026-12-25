import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, PanResponder, Pressable, StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedProps, useAnimatedStyle, useSharedValue, withDelay, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { longDay } from '@/lib/dates';
import { clock } from '@/lib/format';
import { useAudio, usePlayback } from '@/state/audio';
import { useData } from '@/state/data';
import { Icon, SkipIcon } from '@/ui/icons';
import { Button, RoundButton, T } from '@/ui/kit';
import { Figure, Glow, Hill } from '@/ui/scene';
import { color, moodOf } from '@/ui/theme';
import { useBreath } from '@/ui/useClock';
import { useLayout } from '@/ui/useLayout';

const AnimatedPath = Animated.createAnimatedComponent(Path);
const SUN = 46;
const GLIDE = Easing.inOut(Easing.cubic);

/** The sun crosses the sky as the meditation plays: rising, overhead at halfway, then setting. */
export default function Player() {
  // Measures itself, because iOS stops measuring the screens behind a full-screen one when iPhone Duo opens or turns.
  return (
    <SafeAreaProvider>
      <Sitting />
    </SafeAreaProvider>
  );
}

function Sitting() {
  const { track, loading, problem, toggle, skip } = useAudio();
  const { checkIns } = useData();
  const { playing, progress, position, duration } = usePlayback();
  const { width, height, insets, wide, roomy, figure: big, sky, page } = useLayout();
  const { centre } = sky;
  const breath = useBreath(playing);
  const [dragging, setDragging] = useState<number | null>(null);

  const mood = moodOf(checkIns.get(track?.day ?? '')?.mood) ?? moodOf(4)!;
  // Below the horizon there is always room for the controls, however short the screen.
  // With room to spare it sits halfway, where iPhone Duo folds when it stands half open.
  const ground = wide ? height * 0.74 : roomy ? height / 2 : Math.min(height * 0.576, height - insets.bottom - 302);
  const horizon = ground + 34;
  const rx = Math.min(roomy ? 230 : 160, sky.content / 2 - 15, centre - 54);
  const ry = Math.min(roomy ? 520 : 330, horizon - insets.top - 60);
  const figure = big ? Math.min(big, Math.floor((ry - 60) / 1.05)) : 196;
  const shown = dragging ?? progress;
  const { along, up } = useSunAlong(dragging, progress, duration);
  const left = centre - rx;
  const arc = `M${left} ${horizon}A${rx} ${ry} 0 0 1`;

  const sun = useAnimatedStyle(() => {
    const angle = Math.PI * (1 - along.value);
    const under = horizon + SUN * 1.7;
    const y = under + (horizon - ry * Math.sin(angle) - under) * up.value;
    return { transform: [{ translateX: centre + rx * Math.cos(angle) - SUN }, { translateY: y - SUN }] };
  });
  const trail = useAnimatedProps(() => {
    const angle = Math.PI * (1 - Math.max(0.0001, along.value));
    return { d: `${arc} ${centre + rx * Math.cos(angle)} ${horizon - ry * Math.sin(angle)}`, strokeOpacity: along.value > 0.002 ? up.value : 0 };
  });

  // Beside the figure, the controls sit on the sky instead of the land.
  const on = wide ? color.ink : color.white;

  return (
    <View style={{ flex: 1, backgroundColor: color.land }}>
      <View style={{ position: 'absolute', width, height: horizon + 40, backgroundColor: mood.sky }} />
      <Svg style={{ position: 'absolute' }} width={width} height={horizon + 40}>
        <Path d={`${arc} ${centre + rx} ${horizon}`} fill="none" stroke={color.white} strokeWidth={4} strokeLinecap="round" strokeDasharray="0.1 11" />
        <AnimatedPath animatedProps={trail} d={`${arc} ${left} ${horizon}`} strokeOpacity={0} fill="none" stroke={color.sun} strokeWidth={5} strokeLinecap="round" />
      </Svg>
      <Animated.View style={[styles.sunPlace, sun]}>
        <Glow size={SUN * 2} level={breath.glow} />
        <View style={styles.sun} />
      </Animated.View>
      <Hill top={ground} width={width} height={height - ground} fill={color.land} />
      <Figure width={figure} mood={mood.value} breath={breath.level} style={{ position: 'absolute', left: centre - figure / 2, top: ground - figure * 0.867 }} />
      <RoundButton label="Close player" onPress={() => router.back()} style={[styles.close, { left: insets.left + 20, top: insets.top + 6 }]}>
        <Icon name="down" />
      </RoundButton>

      <View
        style={[
          { position: 'absolute', left: page.left + page.paddingLeft, width: page.content },
          wide ? { top: insets.top, bottom: insets.bottom, justifyContent: 'center', gap: 36 } : { top: ground + 58, bottom: insets.bottom + 14, justifyContent: 'space-between', maxHeight: 340 },
        ]}
      >
        {problem && !track ? (
          <View style={{ gap: 20, paddingTop: 20 }}>
            <T tint={on} center>
              {problem}
            </T>
            <Button kind="soft" label="Close" onPress={() => router.back()} />
          </View>
        ) : (
          <>
            <Scrubber tint={on} progress={shown} position={(dragging ?? 0) * duration || position} duration={duration} dragging={dragging !== null} onDrag={setDragging} />
            <View>
              <T as="heading" tint={on} center style={{ fontSize: 26, lineHeight: 32 }}>
                {track?.title ?? ''}
              </T>
              <T as="small" tint={on} center>
                {track ? longDay(track.day) : ''}
              </T>
            </View>
            <View style={styles.controls}>
              <Pressable accessibilityRole="button" accessibilityLabel="Back 15 seconds" hitSlop={8} onPress={() => skip(-15)}>
                <SkipIcon tint={on} />
              </Pressable>
              <Pressable accessibilityRole="button" accessibilityLabel={playing ? 'Pause' : 'Play'} disabled={loading} onPress={toggle} style={({ pressed }) => [styles.play, pressed && { opacity: 0.8 }]}>
                {loading ? <ActivityIndicator color={color.land} /> : <Icon name={playing ? 'pause' : 'play'} size={34} tint={color.land} />}
              </Pressable>
              <Pressable accessibilityRole="button" accessibilityLabel="Forward 15 seconds" hitSlop={8} onPress={() => skip(15)}>
                <SkipIcon forward tint={on} />
              </Pressable>
            </View>
          </>
        )}
      </View>
    </View>
  );
}

/**
 * Where the sun is on its way across, 0 to 1, and how far it is `up` from behind the hill. It rises when the player opens
 * and travels to wherever the recording is. A skip glides. At the end it sets, and comes up again on the other side.
 */
function useSunAlong(dragging: number | null, progress: number, duration: number) {
  const along = useSharedValue(0);
  const up = useSharedValue(0);
  const last = useRef<number | null>(null);
  /** Until when it is on its way somewhere, and small steps have to wait. */
  const busy = useRef(0);
  useEffect(() => {
    up.value = withTiming(1, { duration: 1100, easing: Easing.out(Easing.cubic) });
  }, [up]);
  useEffect(() => {
    if (dragging !== null) {
      along.value = last.current = dragging;
      return;
    }
    if (!duration) return;
    const before = last.current;
    last.current = progress;
    const glide = (ms: number) => {
      busy.current = Date.now() + ms;
      along.value = withTiming(progress, { duration: ms, easing: GLIDE });
    };
    if (before === null) glide(1300);
    else if (before > 0.96 && progress < 0.02) {
      up.value = withSequence(withTiming(0, { duration: 900, easing: Easing.in(Easing.quad) }), withDelay(150, withTiming(1, { duration: 1100, easing: Easing.out(Easing.cubic) })));
      along.value = withDelay(1000, withTiming(progress, { duration: 0 }));
      busy.current = Date.now() + 1050;
    } else if (Math.abs(progress - before) * duration > 2) glide(600);
    // The steps between are too small to see, so they cost one drawing each and not sixty a second.
    else if (Date.now() > busy.current) along.value = progress;
  }, [along, up, dragging, progress, duration]);
  return { along, up };
}

function Scrubber({ tint, progress, position, duration, dragging, onDrag }: { dragging: boolean; tint: string; progress: number; position: number; duration: number; onDrag: (p: number | null) => void }) {
  const { seek, skip } = useAudio();
  const [width, setWidth] = useState(1);
  const held = useSharedValue(0);
  useEffect(() => {
    held.value = withSpring(dragging ? 1 : 0, { mass: 1, stiffness: 300, damping: 18 });
  }, [held, dragging]);
  const grip = useAnimatedStyle(() => ({ transform: [{ scale: 1 + 0.35 * held.value }] }));
  const last = useRef(0);
  const from = useRef(0);
  const clearing = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(clearing.current), []);

  const at = (x: number) => Math.max(0, Math.min(1, x / width));
  const pan = PanResponder.create({
    onStartShouldSetPanResponder: () => duration > 0,
    onMoveShouldSetPanResponder: () => duration > 0,
    onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: (e) => {
      clearTimeout(clearing.current);
      from.current = e.nativeEvent.locationX;
      onDrag((last.current = at(from.current)));
    },
    onPanResponderMove: (_e, g) => onDrag((last.current = at(from.current + g.dx))),
    onPanResponderRelease: () => {
      seek(last.current * duration);
      // Hold the thumb where it was dropped until the player catches up.
      clearing.current = setTimeout(() => onDrag(null), 600);
    },
  });

  return (
    <View>
      <View
        {...pan.panHandlers}
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel="Playback position"
        accessibilityValue={{ text: `${clock(position)} of ${clock(duration)}` }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(e) => skip(e.nativeEvent.actionName === 'increment' ? 15 : -15)}
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        style={styles.scrub}
      >
        <View pointerEvents="none" style={[styles.rail, tint === color.ink && { backgroundColor: 'rgba(31,59,82,0.25)' }]} />
        <View pointerEvents="none" style={[styles.rail, { position: 'absolute', width: `${progress * 100}%`, backgroundColor: color.sun }]} />
        <Animated.View pointerEvents="none" style={[styles.thumb, { left: progress * (width - 24) }, grip]} />
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <T as="small" tint={tint} style={styles.time}>
          {clock(position)}
        </T>
        <T as="small" tint={tint} style={styles.time}>
          {duration ? clock(duration) : ''}
        </T>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  sunPlace: { position: 'absolute', left: 0, top: 0, width: SUN * 2, height: SUN * 2 },
  sun: { width: SUN * 2, height: SUN * 2, borderRadius: SUN, backgroundColor: color.sun },
  close: { position: 'absolute', backgroundColor: 'rgba(253,252,244,0.75)' },
  controls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 34 },
  play: { width: 80, height: 80, borderRadius: 40, backgroundColor: color.paper, alignItems: 'center', justifyContent: 'center' },
  scrub: { height: 44, justifyContent: 'center' },
  rail: { height: 6, width: '100%', borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.35)' },
  thumb: { position: 'absolute', width: 24, height: 24, borderRadius: 12, backgroundColor: color.sun },
  time: { fontVariant: ['tabular-nums'] },
});
