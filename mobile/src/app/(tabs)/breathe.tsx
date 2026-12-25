import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { Easing, FadeIn, useAnimatedProps, useAnimatedStyle, useDerivedValue, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { techniques, type Technique } from '@/lib/breathing';
import { breathingStats } from '@/lib/stats';
import { useApp } from '@/state/app';
import { useAudio } from '@/state/audio';
import { useData } from '@/state/data';
import { breathHill, sunOnHill, tripSeconds } from '@/ui/breathHill';
import { Icon } from '@/ui/icons';
import { Button, T } from '@/ui/kit';
import { MINI_PLAYER_SPACE } from '@/ui/todayLayout';
import { TabScreen } from '@/ui/TabScreen';
import { color } from '@/ui/theme';
import { useClock } from '@/ui/useClock';
import { sides, useLayout } from '@/ui/useLayout';

const AnimatedPath = Animated.createAnimatedComponent(Path);
const lengths = (t: Technique) => [t.in, t.hold, t.out, t.rest];
const CHANGE = { duration: 520, easing: Easing.inOut(Easing.cubic) };
const STEPS = [['in', 'In'], ['hold', 'Hold'], ['out', 'Out'], ['rest', 'Hold']] as const;

export default function Breathe() {
  return (
    <TabScreen statusBar="light">
      <Exercises />
    </TabScreen>
  );
}

function Exercises() {
  const { premium } = useApp();
  const { breathing } = useData();
  const { track } = useAudio();
  const [chosen, setChosen] = useState(techniques[0]);
  const { width, height, insets, wide, roomy, sky, page } = useLayout();
  const { currentStreak } = useMemo(() => breathingStats(breathing), [breathing]);

  const locked = chosen.premium && !premium;
  // The hill gets taller with a whole half to fill, or a big screen above the list.
  const box = wide ? height - insets.top - 50 - 72 - Math.max(insets.bottom, 24) : roomy ? Math.round(height * 0.35) : 218;
  const rise = roomy ? Math.min(240, Math.round(box * 0.42)) : 66;
  const base = box - (roomy ? 110 : 90);
  const inset = Math.max(30, sky.paddingLeft, sky.paddingRight);
  const drawn = { width: sky.width, inset, top: base - rise, base, floor: box + 72 };
  const { path, peak } = breathHill(chosen, drawn);
  const horizon = insets.top + 50 + base;

  // The sun follows the hill in time with the exercise, so it can be tried before it starts.
  const still = useReducedMotion();
  const radius = roomy ? 44 : 30;
  const clock = useClock(true, tripSeconds(chosen), chosen.id);
  const hill = { width: sky.width, inset, top: base - rise - 4, base };
  // Choosing another exercise reshapes the hill, while the sun slips behind it to the new start.
  const shape = useSharedValue(lengths(chosen));
  const from = useSharedValue({ x: 0, y: 0 });
  const joined = useSharedValue(1);
  const land = useAnimatedProps(() => {
    const [a, b, c, d] = shape.value;
    return { d: breathHill({ in: a, hold: b, out: c, rest: d }, drawn).path };
  });
  const place = useDerivedValue(() => {
    const { x, y } = still ? { x: peak, y: hill.top } : sunOnHill(chosen, clock.value, hill, radius);
    const p = joined.value;
    return { x: from.value.x + (x - from.value.x) * p, y: from.value.y + (y - from.value.y) * p };
  });
  const sun = useAnimatedStyle(() => ({ transform: [{ translateX: place.value.x - radius }, { translateY: place.value.y - radius }] }));
  const [changed, setChanged] = useState(false);
  const choose = (t: Technique) => {
    if (t.id === chosen.id) return;
    from.value = place.value;
    joined.value = 0;
    joined.value = withTiming(1, CHANGE);
    shape.value = withTiming(lengths(t), CHANGE);
    setChanged(true);
    setChosen(t);
  };

  return (
    <View style={{ flex: 1, flexDirection: wide ? 'row' : 'column', backgroundColor: wide ? color.night : color.cream }}>
      {wide && <View style={{ position: 'absolute', left: 0, width, top: horizon, bottom: 0, backgroundColor: color.nightHill }} />}
      <View style={[styles.panel, { paddingTop: insets.top + 6 }, wide && { width: sky.width, backgroundColor: 'transparent' }]}>
        <View style={[styles.top, sides(sky)]}>
          <T as="title" tint={color.white}>
            Breathe
          </T>
          <Pressable accessibilityRole="button" onPress={() => router.push('/stats')} style={({ pressed }) => [styles.streak, pressed && { opacity: 0.6 }]}>
            <T as="small" tint={color.white} maxFontSizeMultiplier={1.2}>
              {currentStreak > 1 ? `${currentStreak} days in a row` : 'Your practice'}
            </T>
            <Icon name="forward" size={16} tint={color.white} />
          </Pressable>
        </View>
        <View accessible accessibilityLabel={`${chosen.name}. ${STEPS.filter(([k]) => chosen[k]).map(([k, w]) => `${w} for ${chosen[k]}`).join(', ')}. ${chosen.cycles} breaths.`} style={{ height: box }}>
          <Animated.View style={[styles.sun, { width: radius * 2, height: radius * 2, borderRadius: radius }, sun]} />
          <Svg width={sky.width} height={box + 72} style={{ position: 'absolute' }}>
            <AnimatedPath d={path} animatedProps={land} fill={color.nightHill} />
          </Svg>
          <Animated.View key={chosen.id} entering={changed ? FadeIn.delay(180).duration(340) : undefined} style={[styles.counts, { left: inset, right: inset, top: base + 6 }]}>
            {STEPS.filter(([k]) => chosen[k]).map(([k, word]) => (
              <View key={k} style={{ flex: chosen[k], alignItems: 'center' }}>
                <T as="heading" tint={color.white} accessibilityRole="text" maxFontSizeMultiplier={1.1}>
                  {chosen[k]}
                </T>
                <T as="tiny" tint={color.white} maxFontSizeMultiplier={1.1}>
                  {word}
                </T>
              </View>
            ))}
          </Animated.View>
        </View>
        <View style={[{ backgroundColor: color.nightHill, paddingBottom: 18 }, sides(sky), wide && { flexGrow: 1 }]}>
          <Button
            kind="sun"
            label={locked ? 'Unlock with Lucen+' : `Start ${chosen.name}`}
            onPress={() => (locked ? router.push('/plans') : router.push({ pathname: '/breathing/[id]', params: { id: chosen.id } }))}
          />
        </View>
      </View>
      <ScrollView
        contentInsetAdjustmentBehavior="never"
        style={{ flex: 1 }}
        contentContainerStyle={[sides(page), { paddingTop: wide ? insets.top + 6 : 6, paddingBottom: Math.max(wide ? height - horizon + 8 : 0, insets.bottom + 12 + (track ? MINI_PLAYER_SPACE : 0)) }, wide && { flexGrow: 1, justifyContent: 'center' }]}
      >
        {techniques.map((t, i) => {
          const on = t.id === chosen.id;
          return (
            <Pressable key={t.id} accessibilityRole="radio" accessibilityState={{ checked: on }} onPress={() => choose(t)} style={[styles.row, i > 0 && styles.rule, wide && { borderTopColor: 'rgba(255,255,255,0.16)' }]}>
              <Svg width={58} height={30}>
                <Path d={breathHill(t, { width: 58, inset: 2, top: 3, base: 27, floor: 30 }).path} fill={wide ? (on ? color.sun : color.nightHill) : on ? color.night : '#8FA9B8'} />
              </Svg>
              <View style={{ flex: 1 }}>
                <T bold={on} tint={wide ? color.white : color.ink}>
                  {t.name}
                </T>
                <T as="small" tint={wide ? '#D5E0E8' : color.mute}>
                  {t.summary}
                </T>
              </View>
              {t.premium && !premium ? (
                <T as="small" bold tint={wide ? color.sun : color.green}>
                  Lucen+
                </T>
              ) : on ? (
                <Icon name="check" size={20} tint={wide ? color.sun : color.green} />
              ) : null}
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { backgroundColor: color.night, overflow: 'hidden' },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  streak: { flexDirection: 'row', alignItems: 'center', gap: 4, height: 44 },
  sun: { position: 'absolute', left: 0, top: 0, backgroundColor: color.sun },
  counts: { position: 'absolute', flexDirection: 'row' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 64, paddingVertical: 8 },
  rule: { borderTopWidth: 1, borderTopColor: color.rule },
});
