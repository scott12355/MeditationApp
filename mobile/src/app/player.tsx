import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, PanResponder, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';

import { longDay } from '@/lib/dates';
import { clock } from '@/lib/format';
import { useAudio, usePlayback } from '@/state/audio';
import { useData } from '@/state/data';
import { Icon, SkipIcon } from '@/ui/icons';
import { Button, RoundButton, T } from '@/ui/kit';
import { Figure, Hill } from '@/ui/scene';
import { color, moodOf } from '@/ui/theme';

/** The sun crosses the sky as the meditation plays: rising, overhead at halfway, then setting. */
export default function Player() {
  const { track, loading, problem, toggle, skip } = useAudio();
  const { checkIns } = useData();
  const { playing, progress, position, duration } = usePlayback();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [dragging, setDragging] = useState<number | null>(null);

  const mood = moodOf(checkIns.get(track?.day ?? '')?.mood) ?? moodOf(4)!;
  const ground = height * 0.576;
  const horizon = ground + 34;
  const rx = Math.min(160, width / 2 - 35);
  const ry = Math.min(330, horizon - insets.top - 60);
  const shown = dragging ?? progress;
  const angle = Math.PI * (1 - shown);
  const x = width / 2 + rx * Math.cos(angle);
  const y = horizon - ry * Math.sin(angle);
  const left = width / 2 - rx;
  const arc = `M${left} ${horizon}A${rx} ${ry} 0 0 1`;

  return (
    <View style={{ flex: 1, backgroundColor: color.land }}>
      <View style={[StyleSheet.absoluteFill, { height: horizon + 40, backgroundColor: mood.sky }]} />
      <Svg style={{ position: 'absolute' }} width={width} height={horizon + 40}>
        <Path d={`${arc} ${width - left} ${horizon}`} fill="none" stroke={color.white} strokeWidth={4} strokeLinecap="round" strokeDasharray="0.1 11" />
        {shown > 0.002 && <Path d={`${arc} ${x} ${y}`} fill="none" stroke={color.sun} strokeWidth={5} strokeLinecap="round" />}
        <Circle cx={x} cy={y} r={46} fill={color.sun} />
      </Svg>
      <Hill top={ground} height={height - ground} fill={color.land} />
      <Figure width={196} mood={mood.value} style={{ position: 'absolute', left: width / 2 - 98, top: ground - 170 }} />
      <RoundButton label="Close player" onPress={() => router.back()} style={[styles.close, { top: insets.top + 6 }]}>
        <Icon name="down" />
      </RoundButton>

      <View style={{ position: 'absolute', left: 20, right: 20, top: ground + 58, bottom: insets.bottom + 14, justifyContent: 'space-between' }}>
        {problem && !track ? (
          <View style={{ gap: 20, paddingTop: 20 }}>
            <T tint={color.white} center>
              {problem}
            </T>
            <Button kind="soft" label="Close" onPress={() => router.back()} />
          </View>
        ) : (
          <>
            <Scrubber progress={shown} position={(dragging ?? 0) * duration || position} duration={duration} onDrag={setDragging} />
            <View>
              <T as="heading" tint={color.white} center style={{ fontSize: 26, lineHeight: 32 }}>
                {track?.title ?? ''}
              </T>
              <T as="small" tint={color.white} center>
                {track ? longDay(track.day) : ''}
              </T>
            </View>
            <View style={styles.controls}>
              <Pressable accessibilityRole="button" accessibilityLabel="Back 15 seconds" hitSlop={8} onPress={() => skip(-15)}>
                <SkipIcon />
              </Pressable>
              <Pressable accessibilityRole="button" accessibilityLabel={playing ? 'Pause' : 'Play'} disabled={loading} onPress={toggle} style={({ pressed }) => [styles.play, pressed && { opacity: 0.8 }]}>
                {loading ? <ActivityIndicator color={color.land} /> : <Icon name={playing ? 'pause' : 'play'} size={34} tint={color.land} />}
              </Pressable>
              <Pressable accessibilityRole="button" accessibilityLabel="Forward 15 seconds" hitSlop={8} onPress={() => skip(15)}>
                <SkipIcon forward />
              </Pressable>
            </View>
          </>
        )}
      </View>
    </View>
  );
}

function Scrubber({ progress, position, duration, onDrag }: { progress: number; position: number; duration: number; onDrag: (p: number | null) => void }) {
  const { seek, skip } = useAudio();
  const [width, setWidth] = useState(1);
  const last = useRef(0);
  const clearing = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(clearing.current), []);

  const at = (x: number) => Math.max(0, Math.min(1, x / width));
  const pan = PanResponder.create({
    onStartShouldSetPanResponder: () => duration > 0,
    onMoveShouldSetPanResponder: () => duration > 0,
    onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: (e) => {
      clearTimeout(clearing.current);
      onDrag((last.current = at(e.nativeEvent.locationX)));
    },
    onPanResponderMove: (_e, g) => onDrag((last.current = at(g.moveX - 20))),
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
        <View pointerEvents="none" style={styles.rail} />
        <View pointerEvents="none" style={[styles.rail, { position: 'absolute', width: `${progress * 100}%`, backgroundColor: color.sun }]} />
        <View pointerEvents="none" style={[styles.thumb, { left: progress * (width - 24) }]} />
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <T as="small" tint={color.white} style={styles.time}>
          {clock(position)}
        </T>
        <T as="small" tint={color.white} style={styles.time}>
          {duration ? clock(duration) : ''}
        </T>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  close: { position: 'absolute', left: 20, backgroundColor: 'rgba(253,252,244,0.75)' },
  controls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 34 },
  play: { width: 80, height: 80, borderRadius: 40, backgroundColor: color.paper, alignItems: 'center', justifyContent: 'center' },
  scrub: { height: 44, justifyContent: 'center' },
  rail: { height: 6, width: '100%', borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.35)' },
  thumb: { position: 'absolute', width: 24, height: 24, borderRadius: 12, backgroundColor: color.sun },
  time: { fontVariant: ['tabular-nums'] },
});
