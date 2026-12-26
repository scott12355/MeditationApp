import * as Haptics from 'expo-haptics';
import { router, useIsFocused } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useEffect, useRef, useState, type ComponentRef, type PropsWithChildren } from 'react';
import { AppState, Keyboard, Linking, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import Animated, { Easing, FadeIn, interpolateColor, useAnimatedStyle, useDerivedValue, useReducedMotion, useSharedValue, withDelay, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';

import type { CheckIn } from '@/api/lucen';
import { config } from '@/config';
import { addDays, dayFromKey, longDay } from '@/lib/dates';
import { creationBlock } from '@/lib/today';
import { useApp } from '@/state/app';
import { useAudio } from '@/state/audio';
import { useData } from '@/state/data';
import { DataTick } from '@/ui/DataTick';
import { Icon } from '@/ui/icons';
import { MOTES, moteAt } from '@/ui/motion';
import { Button, noOutline, onCream, onSky, Problem, T, TextButton, Tints } from '@/ui/kit';
import { Figure, Glow, Hill, Stamp } from '@/ui/scene';
import { TabScreen } from '@/ui/TabScreen';
import { color, moods } from '@/ui/theme';
import { FIGURE, MINI_PLAYER_SPACE, SUN, sunCentre, todayScene } from '@/ui/todayLayout';
import { useBreath } from '@/ui/useClock';
import { sides, useLayout } from '@/ui/useLayout';
import { useTyping } from '@/ui/useTyping';

const NOTE_DELAY = 1000;
/** How far the sun's centre sits above the horizon, by mood. */
const SUN_ABOVE = [-50, -4, 44, 100, 140];
/** How far it sinks and climbs with the breath while a meditation is being made. */
const BREATH_ABOVE = [6, 140];

export default function Today() {
  const { today } = useData();
  return (
    <TabScreen>
      <Day key={today} />
    </TabScreen>
  );
}

function Day() {
  const { today, checkIns, current, downloaded, online, free } = useData();
  const { aiAllowed } = useApp();
  const [editing, setEditing] = useState(false);
  const saved = checkIns.get(today);
  const { width, height, insets, wide, figure, sky, page } = useLayout();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const form = useRef<ComponentRef<typeof View>>(null);
  const typing = useTyping(scroll, form);
  const { track } = useAudio();

  const making = current && !downloaded && current.status !== 'FAILED';
  const ready = current?.status === 'COMPLETED' && downloaded;
  const mode = editing || !(making || ready) ? 'check-in' : making ? 'making' : 'ready';
  // The box stays until someone agrees, then a tick can still be undone while they are here.
  const [unsure, setUnsure] = useState(!aiAllowed);
  if (!aiAllowed && !unsure) setUnsure(true);
  const checkingIn = mode === 'check-in' && !editing;
  const asking = unsure && checkingIn && free.open;
  const scene = todayScene({ height, top: insets.top, bottom: insets.bottom, typing, playing: !!track, wide, figure, asking, counting: checkingIn && !!free.line, supporting: mode === 'check-in' && saved?.mood === 1 });
  const title = { 'check-in': 'How are you feeling?', making: 'Making your meditation', ready: 'Your meditation is ready' }[mode];
  // What changes while someone watches fades in. A meditation that arrives then gets its moment too.
  const [seen, setSeen] = useState({ mode, moved: false, arrivals: 0 });
  if (seen.mode !== mode) setSeen({ mode, moved: true, arrivals: seen.arrivals + (seen.mode === 'making' && mode === 'ready' ? 1 : 0) });
  const fade = seen.moved ? FadeIn.duration(400) : undefined;
  // Until a mood is picked the sun waits in the middle.
  const mood = saved?.mood ?? 3;

  const heading = (
    <Animated.View key={mode} entering={fade} style={{ gap: 3 }}>
      <T as="small">{longDay(today)}</T>
      <T as="title" numberOfLines={1} adjustsFontSizeToFit style={mode === 'check-in' ? undefined : { fontSize: 30 }}>
        {title}
      </T>
    </Animated.View>
  );
  const above = (
    <View style={wide ? StyleSheet.absoluteFill : undefined}>
      <Sky mood={mood} making={mode === 'making'} gathering={mode === 'making' && online} arrivals={seen.arrivals} {...scene} top={insets.top} width={width} centre={sky.centre} />
      {!wide && <View style={[styles.header, { top: insets.top + 6, width: sky.width }, sides(sky)]}>{heading}</View>}
    </View>
  );

  // The panel keeps its place in both arrangements, so a half-written note survives opening an iPhone Duo.
  return (
    <View style={{ flex: 1 }}>
      {wide ? above : null}
      <ScrollView
        ref={scroll}
        style={{ flex: 1, marginLeft: page.left, backgroundColor: wide ? 'transparent' : color.cream }}
        contentContainerStyle={{ flexGrow: 1, justifyContent: wide ? 'center' : undefined }}
        bounces={false}
        automaticallyAdjustKeyboardInsets
        contentInsetAdjustmentBehavior="never"
        keyboardDismissMode="interactive"
        keyboardShouldPersistTaps="handled"
      >
        {wide ? null : above}
        <View style={[styles.panel, sides(page), wide ? { paddingTop: insets.top + 18 } : { flexGrow: 1, backgroundColor: color.cream }, { paddingBottom: Math.max(wide ? height - scene.ground : 0, insets.bottom + 16 + (track ? MINI_PLAYER_SPACE : 0)) }]}>
          {/* Beside the scene, the question sits with its answers. */}
          {wide ? <View style={styles.beside}>{heading}</View> : null}
          <Tints value={wide ? onSky : onCream}>
            <View ref={form} collapsable={false}>
              {mode === 'check-in' ? (
                <CheckInForm saved={saved} asking={asking} onDone={editing ? () => setEditing(false) : undefined} />
              ) : (
                <Animated.View key={mode} entering={fade}>
                  {mode === 'making' ? <Making onEdit={() => setEditing(true)} /> : <Ready onEdit={() => setEditing(true)} />}
                </Animated.View>
              )}
            </View>
          </Tints>
        </View>
      </ScrollView>
    </View>
  );
}

type SkyProps = {
  mood: number; making: boolean; gathering: boolean; arrivals: number;
  top: number; width: number; centre: number; height: number; ground: number; figure: number; bare: boolean;
};

/**
 * The day's mood as a sky. While a meditation is made the sun breathes, with small lights gathering in it, and the
 * figure breathes along. When the recording arrives, the last lights rush in, the sun gives that light back in two
 * rings and goes to its place.
 */
function Sky({ mood, making, gathering, arrivals, top, width, centre, height, ground, figure, bare }: SkyProps) {
  const scale = figure / FIGURE;
  const still = useReducedMotion();
  const focused = useIsFocused();
  const at = useSharedValue(mood);
  useEffect(() => {
    // Heavy enough to swing a little past its place before it settles.
    at.value = still ? mood : withSpring(mood, { mass: 1, stiffness: 70, damping: 11 });
  }, [at, mood, still]);

  const { seconds, amount, level, glow } = useBreath(making);
  /** How strongly the lights show, and how far the last of them have been taken in. */
  const lights = useSharedValue(0);
  const taken = useSharedValue(0);
  const arriving = !making && arrivals > 0;
  useEffect(() => {
    if (gathering) taken.value = 0;
    if (!arriving) lights.value = withTiming(gathering ? 1 : 0, { duration: gathering ? 1200 : 500 });
  }, [arriving, gathering, lights, taken]);

  const ring = useSharedValue(1);
  useEffect(() => {
    if (!arrivals || !focused) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    if (still) return;
    taken.value = withTiming(1, { duration: GATHER, easing: Easing.in(Easing.cubic) });
    ring.value = 0;
    ring.value = withDelay(GATHER - 100, withTiming(1, { duration: 2600, easing: Easing.out(Easing.quad) }));
    // Once for each arrival, and only for someone looking at it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [arrivals]);

  const sunY = useDerivedValue(() => {
    const i = Math.max(0, Math.min(3, Math.floor(at.value - 1)));
    const above = SUN_ABOVE[i] + (SUN_ABOVE[i + 1] - SUN_ABOVE[i]) * (at.value - 1 - i);
    const place = sunCentre(above, { ground, figure, top });
    const low = sunCentre(BREATH_ABOVE[0], { ground, figure, top });
    const high = sunCentre(BREATH_ABOVE[1], { ground, figure, top });
    return place * (1 - amount.value) + low * amount.value + (high - low) * level.value;
  });
  const sky = useAnimatedStyle(() => ({ backgroundColor: interpolateColor(Math.min(5, at.value + level.value * 0.6), [1, 2, 3, 4, 5], moods.map((m) => m.sky)) }));
  const sun = useAnimatedStyle(() => ({ transform: [{ translateY: sunY.value - SUN / 2 }, { scale: scale * (1 + 0.12 * Math.sin(Math.PI * Math.min(1, ring.value * 2))) }] }));

  return (
    <Animated.View style={[{ height, overflow: 'hidden' }, sky]}>
      {!bare && (
        <>
          <Ring ring={ring} wait={0} sunY={sunY} centre={centre} scale={scale} />
          <Ring ring={ring} wait={0.22} sunY={sunY} centre={centre} scale={scale} />
          {(making || arriving) && !still && (
            <View pointerEvents="none" style={StyleSheet.absoluteFill}>
              {Array.from({ length: MOTES }, (_, i) => (
                <Mote key={i} order={i} seconds={seconds} lights={lights} taken={taken} sunY={sunY} centre={centre} ground={ground} scale={scale} />
              ))}
            </View>
          )}
          <Animated.View style={[styles.sunPlace, { left: centre - SUN / 2 }, sun]}>
            <Glow size={SUN} level={glow} />
            <View style={styles.sun} />
          </Animated.View>
        </>
      )}
      <Hill top={ground} width={width} height={Math.max(80, height - ground)} />
      {!bare && <Figure width={figure} mood={mood} breath={level} style={{ position: 'absolute', left: centre - figure / 2, top: ground - figure * 0.893 }} />}
    </Animated.View>
  );
}

/** How long the last lights take to reach the sun once the recording is here. */
const GATHER = 700;

/** Light spreading from the sun and fading as it goes. `wait` holds it back, as a part of the whole. */
function Ring({ ring, wait, sunY, centre, scale }: { ring: SharedValue<number>; wait: number; sunY: SharedValue<number>; centre: number; scale: number }) {
  const spread = useAnimatedStyle(() => {
    const along = Math.max(0, (ring.value - wait) / (1 - wait));
    return { opacity: along > 0 ? 0.42 * (1 - along) : 0, transform: [{ translateY: sunY.value - SUN / 2 }, { scale: scale * (1 + 1.9 * along) }] };
  });
  return <Animated.View pointerEvents="none" style={[styles.sunPlace, styles.sun, { left: centre - SUN / 2 }, spread]} />;
}

const MOTE = 16;
const LIGHTS = [color.sun, '#FFC47A', '#FFE2B0'];

function Mote({ order, seconds, lights, taken, sunY, centre, ground, scale }: { order: number; seconds: SharedValue<number>; lights: SharedValue<number>; taken: SharedValue<number>; sunY: SharedValue<number>; centre: number; ground: number; scale: number }) {
  const largest = scale * [1, 0.75, 0.6][order % 3];
  const place = useAnimatedStyle(() => {
    const { x, y, size } = moteAt(order, seconds.value, { sun: { x: centre, y: sunY.value }, ground, spread: 175 * scale });
    const pull = taken.value;
    return {
      opacity: pull < 1 ? lights.value : 0,
      transform: [{ translateX: x + (centre - x) * pull - MOTE / 2 }, { translateY: y + (sunY.value - y) * pull - MOTE / 2 }, { scale: largest * size }],
    };
  });
  return <Animated.View style={[styles.mote, { backgroundColor: LIGHTS[order % 3] }, place]} />;
}

function CheckInForm({ saved, asking, onDone }: { saved?: CheckIn; asking: boolean; onDone?: () => void }) {
  const { today, online, current, trouble, free, saveCheckIn, create } = useData();
  const { aiAllowed, setAiAllowed } = useApp();
  const { wide } = useLayout();
  const [notes, setNotes] = useState(saved?.notes ?? '');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const mood = saved?.mood ?? null;
  const input = useRef<ComponentRef<typeof TextInput>>(null);

  // What is typed saves itself after a pause, and at once when leaving.
  const typed = useRef<{ notes: string; mood: number | null } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const flush = useRef(() => {});
  flush.current = () => {
    clearTimeout(timer.current);
    if (typed.current) saveCheckIn({ day: today, ...typed.current });
    typed.current = null;
  };
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => s !== 'active' && flush.current());
    return () => {
      sub.remove();
      flush.current();
    };
  }, []);

  // A copy from the server can arrive after the screen opens. Take it unless someone has started typing.
  const [seen, setSeen] = useState(saved?.notes ?? '');
  if (saved && saved.notes !== seen) {
    setSeen(saved.notes);
    if (notes === seen) setNotes(saved.notes);
  }

  const write = (text: string) => {
    setNotes(text);
    setProblem(null);
    typed.current = { notes: text, mood };
    clearTimeout(timer.current);
    timer.current = setTimeout(() => flush.current(), NOTE_DELAY);
  };
  const pick = (value: number) => {
    if (value !== mood) Haptics.selectionAsync().catch(() => {});
    clearTimeout(timer.current);
    typed.current = null;
    saveCheckIn({ day: today, notes, mood: value });
  };

  const make = async () => {
    flush.current();
    const block = creationBlock({ online, open: free.open, notes, aiAllowed, session: current });
    if (block === 'plus') return router.push('/plans');
    if (block === 'notes') {
      setProblem('Write a line or two about your day first. Your meditation is made from it.');
      return input.current?.focus();
    }
    if (block === 'offline') return setProblem('Connect to the internet to make your meditation. Your check-in is saved.');
    if (block === 'permission') return setProblem('Tick the box first.');
    if (block) return;
    Keyboard.dismiss();
    setBusy(true);
    try {
      await create({ day: today, notes, mood });
    } catch (e: any) {
      setProblem(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={{ gap: 14 }}>
      <View accessibilityRole="radiogroup" accessibilityLabel="Mood" style={styles.moods}>
        {moods.map((m) => (
          <Pressable
            key={m.value}
            accessibilityRole="radio"
            accessibilityState={{ checked: mood === m.value }}
            accessibilityLabel={m.label}
            onPress={() => pick(m.value)}
            style={styles.mood}
          >
            <Choice on={mood === m.value}>
              <Stamp mood={m.value} size={46} outlined={wide} />
            </Choice>
            <T as="tiny" bold={mood === m.value} maxFontSizeMultiplier={1.2} numberOfLines={1}>
              {m.label}
            </T>
          </Pressable>
        ))}
      </View>
      {mood === 1 ? <Support /> : null}
      <View style={{ gap: 8 }}>
        <T as="label">What’s been happening?</T>
        <TextInput
          ref={input}
          accessibilityLabel="What’s been happening?"
          value={notes}
          onChangeText={write}
          onBlur={() => flush.current()}
          multiline
          maxFontSizeMultiplier={1.6}
          placeholder="Your day, your thoughts, anything on your mind"
          placeholderTextColor="#6B7060"
          style={[styles.note, noOutline]}
        />
      </View>
      {current?.status === 'FAILED' && !problem ? <Problem>Your meditation couldn’t be made this time. Your check-in is saved, so you can try again.</Problem> : null}
      {asking ? <DataTick on={aiAllowed} onChange={(on) => (setProblem(null), setAiAllowed(on).catch(() => setProblem('Your answer couldn’t be saved. Try again.')))} /> : null}
      <Problem>{problem ?? trouble}</Problem>
      {onDone ? (
        <Button label="Done" onPress={() => (flush.current(), onDone())} />
      ) : (
        <>
          <Button label={!free.open ? 'See Lucen+' : current?.status === 'FAILED' ? 'Try again' : 'Create my meditation'} busy={busy} onPress={make} />
          {free.line ? (
            <T as="small" center tint={wide ? color.ink : color.mute}>
              {free.line}
            </T>
          ) : null}
        </>
      )}
    </View>
  );
}

/** On a very low day, a way to reach a person. It holds nothing up, and nobody is told that it was tapped. */
function Support() {
  return (
    <Pressable accessibilityRole="link" onPress={() => WebBrowser.openBrowserAsync(config.supportUrl).catch(() => Linking.openURL(config.supportUrl))} style={styles.support}>
      <T as="small">
        If today feels like too much,{' '}
        <T as="small" bold style={{ textDecorationLine: 'underline' }}>
          you can talk to someone
        </T>
        .
      </T>
    </Pressable>
  );
}

/** The ring around a mood. The one that's picked swells a little and settles. */
function Choice({ on, children }: PropsWithChildren<{ on: boolean }>) {
  const picked = useSharedValue(on ? 1 : 0);
  useEffect(() => {
    picked.value = withSpring(on ? 1 : 0, { mass: 1, stiffness: 260, damping: 14 });
  }, [picked, on]);
  const swell = useAnimatedStyle(() => ({ transform: [{ scale: 1 + 0.07 * picked.value }] }));
  return <Animated.View style={[styles.ring, on && { borderColor: color.ink }, swell]}>{children}</Animated.View>;
}

function Making({ onEdit }: { onEdit: () => void }) {
  const still = useReducedMotion();
  const { current, online, trouble } = useData();
  const downloading = current?.status === 'COMPLETED';
  return (
    <View style={{ gap: 6 }}>
      <T>
        {!online
          ? 'You’re offline. Your meditation will arrive once you’re connected again.'
          : downloading
            ? `It’s finished. Saving it to your ${Platform.OS === 'ios' && Platform.isPad ? 'iPad' : 'phone'} now.`
            : 'It’s being made from today’s check-in, which takes a few minutes. You can leave the app.'}
      </T>
      {still ? null : <T>Breathe in as the sun rises, out as it sinks.</T>}
      <Problem>{trouble}</Problem>
      <View style={styles.between}>
        <TextButton label="Try a breathing exercise" onPress={() => router.navigate('/breathe')} />
        <TextButton label="View check-in" onPress={onEdit} />
      </View>
      <Week />
    </View>
  );
}

function Ready({ onEdit }: { onEdit: () => void }) {
  const { current } = useData();
  const { wide } = useLayout();
  const { play, problem, loading } = useAudio();
  return (
    <View style={{ gap: 6 }}>
      <Button
        label="Play"
        busy={loading}
        icon={<Icon name="play" size={18} tint={color.white} />}
        onPress={() => {
          play(current!);
          router.push('/player');
        }}
      />
      <Problem>{problem}</Problem>
      <View style={styles.between}>
        <T as="small" tint={wide ? color.ink : color.mute} style={{ flexShrink: 1 }}>
          Made from today’s check-in
        </T>
        <TextButton label="Edit check-in" onPress={onEdit} />
      </View>
      <Week />
    </View>
  );
}

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const WEEK_SUN_Y = [74, 62, 47, 31, 16];

/** The last seven days as suns over one hill. */
function Week() {
  const { today, checkIns } = useData();
  const { wide, page } = useLayout();
  // Under the sky the hill runs off both edges of the page. Beside it, the week is a card.
  const edge = wide ? 18 : page.paddingLeft;
  const width = wide ? page.content : page.width;
  const days = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6));
  const moodFor = (d: string) => moods.find((m) => m.value === checkIns.get(d)?.mood);
  const step = (wide ? page.content - edge * 2 : page.content) / 7;
  const name = (d: string) => (d === today ? 'Today' : DAY_NAMES[dayFromKey(d).getDay()]);
  return (
    <View style={[{ gap: 6 }, wide && styles.card]}>
      <T as="label">Your week</T>
      <View accessible accessibilityLabel={`Your week. ${days.map((d) => `${name(d)}, ${moodFor(d)?.label.toLowerCase() ?? 'no check-in'}`).join('. ')}`}>
        <Svg width={width} height={92} style={{ marginLeft: -edge }}>
          {days.map((d, i) => {
            const m = moodFor(d);
            return m ? <Circle key={d} cx={edge + step * (i + 0.5)} cy={WEEK_SUN_Y[m.value - 1]} r={16} fill={color.sun} /> : null;
          })}
          <Path d={`M0 68Q${width / 2} 52 ${width} 68V92H0Z`} fill={color.hill} />
        </Svg>
        <View style={{ flexDirection: 'row', paddingTop: 6 }}>
          {days.map((d) => (
            <T key={d} as="tiny" center bold={d === today} tint={d === today ? color.ink : color.mute} maxFontSizeMultiplier={1.1} style={{ width: step }}>
              {name(d)}
            </T>
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { position: 'absolute', left: 0 },
  beside: { paddingBottom: 18 },
  mote: { position: 'absolute', left: 0, top: 0, width: MOTE, height: MOTE, borderRadius: MOTE / 2 },
  sunPlace: { position: 'absolute', top: 0, width: SUN, height: SUN },
  sun: { width: SUN, height: SUN, borderRadius: SUN / 2, backgroundColor: color.sun },
  panel: { paddingTop: 18 },
  card: { borderRadius: 26, overflow: 'hidden', backgroundColor: color.cream, padding: 18, paddingBottom: 14 },
  moods: { flexDirection: 'row', justifyContent: 'space-between', marginHorizontal: -6 },
  mood: { width: 68, alignItems: 'center', gap: 6 },
  ring: { padding: 3, borderRadius: 30, borderWidth: 2.5, borderColor: 'transparent' },
  note: { minHeight: 84, maxHeight: 180, borderRadius: 18, paddingHorizontal: 16, paddingTop: 13, paddingBottom: 13, backgroundColor: color.paper, color: color.ink, fontSize: 17, lineHeight: 24, textAlignVertical: 'top' },
  support: { minHeight: 44, justifyContent: 'center' },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
});
