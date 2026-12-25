import { useAudioPlayer } from 'expo-audio';
import * as Crypto from 'expo-crypto';
import * as Haptics from 'expo-haptics';
import { useKeepAwake } from 'expo-keep-awake';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { AppState, Pressable, StyleSheet, View } from 'react-native';
import Animated, { Easing, FadeIn, interpolateColor, useAnimatedStyle, useFrameCallback, useReducedMotion, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { breathAt, lungsAt, phaseLabel, techniques, totalSeconds } from '@/lib/breathing';
import { minutesLabel } from '@/lib/format';
import { sounds } from '@/lib/sounds';
import { breathingStats } from '@/lib/stats';
import { analytics } from '@/platform/analytics';
import { useApp } from '@/state/app';
import { useAudio } from '@/state/audio';
import { useData } from '@/state/data';
import { Icon, NoteIcon } from '@/ui/icons';
import { Button, RoundButton, T } from '@/ui/kit';
import { follow } from '@/ui/motion';
import { Figure, Glow, Hill, Sky, Stars } from '@/ui/scene';
import { SoundPicker } from '@/ui/SoundPicker';
import { color } from '@/ui/theme';
import { useLayout } from '@/ui/useLayout';

/** The sun is drawn for a figure this wide, and grows with it. */
const FIGURE = 208;
const SUN = 230;

/** Pale, because the sun's own colour turns brown on a night sky. */
const LIGHT = '#FFE2B0';
/** How long the sun takes to join the exercise from wherever it was, in seconds. */
const JOIN = 1.4;

/** The sun rises with the in breath, waits, and sets with the out breath. Stars come out while it is down. */
export default function BreathingSession() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { premium } = useApp();
  const technique = techniques.find((t) => t.id === Number(id) && (!t.premium || premium)) ?? techniques[0];
  const [round, setRound] = useState(0);
  // Measures itself, because iOS stops measuring the screens behind a full-screen one when iPhone Duo opens or turns.
  return (
    <SafeAreaProvider>
      <Session key={round} technique={technique} onAgain={() => setRound(round + 1)} />
    </SafeAreaProvider>
  );
}

function Session({ technique, onAgain }: { technique: (typeof techniques)[number]; onAgain: () => void }) {
  const { sound } = useApp();
  const { addBreathing, breathing } = useData();
  const meditation = useAudio();
  const { width, height, insets, wide, roomy, figure: big, sky: space, page } = useLayout();
  const still = useReducedMotion();
  useKeepAwake();

  const [stage, setStage] = useState<'ready' | 'running' | 'paused' | 'done'>('ready');
  const [picking, setPicking] = useState(false);
  const [breath, setBreath] = useState(() => breathAt(technique, 0));
  const level = useSharedValue(0.35);
  const glow = useSharedValue(0.35);
  /** When the exercise would have begun with no pauses, when it was last started, and where the sun was then. No `base` means it isn't running. */
  const clock = useSharedValue({ base: 0, joined: 0, from: 0.35 });
  const sunrise = useFrameCallback(({ timeSincePreviousFrame }) => {
    const { base, joined, from } = clock.value;
    if (!base) return;
    const now = Date.now();
    const x = Math.min(1, (now - joined) / 1000 / JOIN);
    level.value = from + (lungsAt(technique, (now - base) / 1000) - from) * x * x * (3 - 2 * x);
    // The light keeps moving a little through the holds, so a long one doesn't look stuck.
    glow.value = follow(glow.value, level.value * (1 + 0.07 * Math.sin((now - base) / 520)), (timeSincePreviousFrame ?? 16) / 1000);
  }, false);
  const elapsed = useRef(0);
  const startedAt = useRef(0);

  const music = useAudioPlayer(sounds.find((s) => s.id === sound)?.file ?? null);
  useEffect(() => {
    music.loop = true;
    music.volume = 0.6;
    if (stage === 'running') music.play();
    else music.pause();
  }, [music, stage]);

  useEffect(() => {
    if (stage !== 'running') return;
    const base = Date.now() - elapsed.current * 1000;
    let frame = 0;
    let shown = '';
    if (!still) {
      clock.value = { base, joined: Date.now(), from: level.value };
      sunrise.setActive(true);
    }
    const tick = () => {
      elapsed.current = (Date.now() - base) / 1000;
      const now = breathAt(technique, elapsed.current);
      if (now.done) {
        const endedAt = Date.now();
        setStage('done');
        analytics.track('breathing_finished', { technique: technique.name });
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
        addBreathing({
          id: Crypto.randomUUID(), techniqueId: technique.id, techniqueName: technique.name, startedAt: startedAt.current, endedAt,
          completedCycles: technique.cycles, totalCycles: technique.cycles, seconds: totalSeconds(technique), completed: true, updatedAt: endedAt,
        });
        return;
      }
      const key = `${now.cycle}${now.kind}`;
      if (key !== shown) {
        Haptics.impactAsync(now.kind === 'in' ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Light).catch(() => {});
        shown = key;
      }
      setBreath((old) => (old.cycle === now.cycle && old.kind === now.kind && old.count === now.count ? old : now));
      frame = requestAnimationFrame(tick);
    };
    tick();
    return () => {
      cancelAnimationFrame(frame);
      sunrise.setActive(false);
      // A frame already on its way must not undo what comes next.
      clock.value = { base: 0, joined: 0, from: 0 };
    };
    // addBreathing changes identity as data loads, and must not restart the clock.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage, technique, still]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => s !== 'active' && setStage((x) => (x === 'running' ? 'paused' : x)));
    return () => sub.remove();
  }, []);

  const start = () => {
    if (stage === 'ready') {
      startedAt.current = Date.now();
      analytics.track('breathing_started', { technique: technique.name });
      if (meditation.track) meditation.close();
    }
    setStage('running');
  };

  // Leaves room below the horizon for the instructions and buttons, unless they sit beside it.
  const ground = wide ? height * 0.74 : roomy ? height / 2 : Math.min(height * 0.664, height - insets.bottom - 310);
  const figure = big ?? FIGURE;
  const scale = figure / FIGURE;
  const low = ground + (SUN / 2 - 34) * scale;
  const high = Math.max(insets.top + 60 + (SUN / 2) * scale, height * 0.3);
  const sun = useAnimatedStyle(() => ({ transform: [{ translateY: low + (high - low) * level.value - SUN / 2 }, { scale }] }));
  const sky = useAnimatedStyle(() => ({ backgroundColor: interpolateColor(level.value, [0, 0.5, 1], ['#1D3850', '#335D7E', '#4A7795']) }));
  const light = useAnimatedStyle(() => ({ opacity: level.value }));
  useEffect(() => {
    if (stage !== 'done') return;
    // One last sunrise, with the light spreading past where it has been and settling.
    const rise = { duration: 2200, easing: Easing.inOut(Easing.cubic) };
    level.value = withTiming(0.8, rise);
    glow.value = withSequence(withTiming(1.7, rise), withTiming(1, { duration: 1600, easing: Easing.inOut(Easing.quad) }));
  }, [stage, level, glow]);

  const streak = useMemo(() => breathingStats(breathing).currentStreak, [breathing]);

  const quiet = wide ? color.white : '#D5E0E8';

  return (
    <Animated.View style={[{ flex: 1 }, sky]}>
      <Stars level={level} width={space.width} height={ground - insets.top - 60} style={{ left: space.centre - space.width / 2, top: insets.top + 60 }} />
      <Sky ground={ground}>
        <Animated.View style={[styles.sunPlace, { left: space.centre - SUN / 2 }, sun]}>
          <Glow size={SUN} level={glow} tint={LIGHT} />
          <View style={styles.sun} />
        </Animated.View>
      </Sky>
      <Hill top={ground} width={width} height={height - ground} fill={color.nightGround} />
      {/* The land catches the light. */}
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, light]}>
        <Hill top={ground} width={width} height={height - ground} fill="#214562" />
      </Animated.View>
      <Figure width={figure} breath={level} style={{ position: 'absolute', left: space.centre - figure / 2, top: ground - figure * 0.885 }} />

      <View style={[styles.top, { left: insets.left + 20, right: insets.right + 20, top: insets.top + 6 }]}>
        <RoundButton label="End session" onPress={() => router.back()} style={styles.pill}>
          <Icon name="close" tint={color.white} />
        </RoundButton>
        {stage !== 'done' && (
          <Pressable accessibilityRole="button" accessibilityLabel={`Background sound: ${sounds.find((s) => s.id === sound)!.label}`} onPress={() => setPicking(true)} style={({ pressed }) => [styles.pill, styles.music, pressed && { opacity: 0.6 }]}>
            <NoteIcon />
            <T as="small" bold tint={color.white} maxFontSizeMultiplier={1.2}>
              {sounds.find((s) => s.id === sound)!.label}
            </T>
          </Pressable>
        )}
      </View>

      <View
        style={[
          { position: 'absolute', left: page.left + page.paddingLeft, width: page.content, alignItems: 'center' },
          wide ? { top: insets.top + 56, bottom: height - ground, justifyContent: 'center', gap: 48 } : { top: ground + 40, bottom: insets.bottom + 14, justifyContent: 'space-between', maxHeight: 340 },
        ]}
      >
        {stage === 'ready' ? (
          <View style={{ gap: 6 }}>
            <T as="heading" tint={color.white} center style={{ fontSize: 28, lineHeight: 34 }}>
              {technique.name}
            </T>
            <T as="small" tint={quiet} center>
              {technique.instructions}
            </T>
            <T as="small" tint={quiet} center>
              {technique.benefits}
            </T>
          </View>
        ) : stage === 'done' ? (
          <View style={{ gap: 6 }}>
            <T as="title" tint={color.white} center>
              Well done
            </T>
            <T tint={quiet} center>
              {technique.cycles} breaths in {minutesLabel(totalSeconds(technique))}.{streak > 1 ? ` That’s ${streak} days in a row.` : ''}
            </T>
          </View>
        ) : (
          <View accessible accessibilityLiveRegion="polite" accessibilityLabel={stage === 'paused' ? 'Paused' : phaseLabel[breath.kind]}>
            <Animated.View key={stage === 'paused' ? 'paused' : breath.kind} entering={FadeIn.duration(350)}>
              <T as="title" tint={color.white} center maxFontSizeMultiplier={1.1} style={{ fontSize: 40, lineHeight: 46 }}>
                {stage === 'paused' ? 'Paused' : phaseLabel[breath.kind]}
              </T>
            </Animated.View>
            <T as="title" tint={color.white} center maxFontSizeMultiplier={1.1} style={{ fontVariant: ['tabular-nums'] }}>
              {breath.count}
            </T>
          </View>
        )}
        <View style={{ alignItems: 'center', gap: 12 }}>
          {stage === 'done' ? (
            <>
              <Button kind="sun" label="Finish" onPress={() => router.back()} style={{ width: 200 }} />
              <Pressable accessibilityRole="button" onPress={onAgain} style={{ height: 44, justifyContent: 'center' }}>
                <T as="small" bold tint={color.white}>
                  Go again
                </T>
              </Pressable>
            </>
          ) : (
            <>
              <T as="small" tint={quiet} center>
                {stage === 'ready' ? `${technique.cycles} breaths, about ${minutesLabel(totalSeconds(technique))}` : `Breath ${breath.cycle} of ${technique.cycles}`}
              </T>
              <Button
                kind="sun"
                label={{ ready: 'Start', running: 'Pause', paused: 'Carry on' }[stage]}
                onPress={() => (stage === 'running' ? setStage('paused') : start())}
                style={{ width: 200 }}
              />
            </>
          )}
        </View>
      </View>
      {picking && <SoundPicker onClose={() => setPicking(false)} />}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  sunPlace: { position: 'absolute', top: 0, width: SUN, height: SUN },
  sun: { width: SUN, height: SUN, borderRadius: SUN / 2, backgroundColor: color.sun },
  top: { position: 'absolute', flexDirection: 'row', justifyContent: 'space-between' },
  pill: { backgroundColor: 'rgba(255,255,255,0.16)' },
  music: { height: 44, borderRadius: 22, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 8 },
});
