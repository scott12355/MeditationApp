import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeInLeft, FadeInRight, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';

import { dayFromKey, longDay, monthGrid, MONTHS } from '@/lib/dates';
import { sessionForDay } from '@/lib/today';
import { useAudio } from '@/state/audio';
import { useData } from '@/state/data';
import { Icon } from '@/ui/icons';
import { Problem, RoundButton, T } from '@/ui/kit';
import { MINI_PLAYER_SPACE } from '@/ui/todayLayout';
import { Hill, Sky, Stamp } from '@/ui/scene';
import { TabScreen } from '@/ui/TabScreen';
import { color, moodOf } from '@/ui/theme';
import { sides, useLayout } from '@/ui/useLayout';

const SUN = 190;
const HEADS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export default function History() {
  return (
    <TabScreen>
      <Calendar />
    </TabScreen>
  );
}

function Calendar() {
  const { today, checkIns, meditations, refresh } = useData();
  const { track, play, problem } = useAudio();
  const { height, insets, wide, roomy, sky, page } = useLayout();
  const [day, setDay] = useState(today);
  const [month, setMonth] = useState(today.slice(0, 7));
  const [panel, setPanel] = useState(0);
  /** Which way the months last moved. 0 until they do. */
  const [turned, setTurned] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  const [year, monthNumber] = month.split('-').map(Number);
  const move = (by: number) => {
    setTurned(by);
    const d = new Date(year, monthNumber - 1 + by, 1);
    setMonth(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
  };
  const isNow = month === today.slice(0, 7);

  const entry = checkIns.get(day);
  const mood = moodOf(entry?.mood);
  const meditation = sessionForDay(meditations, day);
  const playable = meditation?.status === 'COMPLETED' ? meditation : null;
  // A whole number, or rounding can push Sunday onto the next line.
  const cell = Math.floor((sky.content + 14) / 7);
  const big = cell >= 62;
  const cellHeight = big ? 72 : 59;

  // The day someone taps, full size: the same sky, sun and hill as its stamp.
  const ground = wide ? height * 0.74 : panel - insets.bottom - 110;
  // The sky changes to the day's, and the sun goes up or down to its place. With no mood it waits behind the hill.
  const air = mood?.sky ?? '#E3DEC2';
  const colour = useSharedValue<string>(air);
  const above = useSharedValue(mood ? 29 - mood.stampY : -14);
  const lit = useSharedValue(mood ? 1 : 0);
  useEffect(() => {
    colour.value = withTiming(air, { duration: 380 });
    above.value = withSpring(mood ? 29 - mood.stampY : -14, { mass: 1, stiffness: 80, damping: 13 });
    lit.value = withTiming(mood ? 1 : 0, { duration: 380 });
  }, [air, colour, above, lit, mood]);
  const airStyle = useAnimatedStyle(() => ({ backgroundColor: colour.value }));
  const sunStyle = useAnimatedStyle(() => ({ transform: [{ translateY: ground - above.value * 9 - SUN / 2 }] }));
  const green = useAnimatedStyle(() => ({ opacity: lit.value }));
  const scene = !wide && !(roomy && panel > 400) ? null : (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Sky ground={ground}>
        <Animated.View style={[styles.sun, { left: page.paddingLeft + page.content / 2 - SUN / 2 }, sunStyle]} />
      </Sky>
      <Hill top={ground} width={page.width} height={(wide ? height : panel) - ground} fill="#CBC6A6" />
      <Animated.View style={[StyleSheet.absoluteFill, green]}>
        <Hill top={ground} width={page.width} height={(wide ? height : panel) - ground} />
      </Animated.View>
    </View>
  );

  const [seen, setSeen] = useState({ day, moved: false });
  if (seen.day !== day) setSeen({ day, moved: true });
  const fade = seen.moved ? FadeIn.duration(280) : undefined;
  const slide = turned ? (turned > 0 ? FadeInRight : FadeInLeft).duration(260) : undefined;

  const below = (
    <Animated.View onLayout={(e) => setPanel(e.nativeEvent.layout.height)} style={[styles.panel, sides(page), wide ? { paddingTop: insets.top + 6 } : airStyle, { paddingBottom: insets.bottom + 20 + (track ? MINI_PLAYER_SPACE : 0) }]}>
      {wide ? null : scene}
      <Animated.View key={day} entering={fade} style={{ gap: 8 }}>
        <View style={styles.head}>
          <View style={{ flex: 1 }}>
            <T as="heading">{day === today ? 'Today' : longDay(day)}</T>
            {mood ? <T as="small">Feeling {mood.label.toLowerCase()}</T> : null}
          </View>
          {playable ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Play this day’s meditation"
              onPress={() => {
                play(playable);
                router.push('/player');
              }}
              style={({ pressed }) => [styles.play, pressed && { opacity: 0.8 }]}
            >
              <Icon name="play" size={15} tint={color.white} />
              <T as="small" bold tint={color.white} style={{ fontSize: 16 }}>
                Play
              </T>
            </Pressable>
          ) : day === today && !mood && !entry?.notes.trim() ? (
            <Pressable accessibilityRole="button" onPress={() => router.navigate('/')} style={({ pressed }) => [styles.play, pressed && { opacity: 0.8 }]}>
              <T as="small" bold tint={color.white} style={{ fontSize: 16 }}>
                Check in
              </T>
            </Pressable>
          ) : null}
        </View>
        <T selectable>{entry?.notes.trim() || (day === today ? 'Nothing written yet.' : 'No diary note for this day.')}</T>
      </Animated.View>
      <Problem>{track ? null : problem}</Problem>
    </Animated.View>
  );

  return (
    <View style={{ flex: 1, flexDirection: 'row' }}>
      <ScrollView
        style={wide ? { width: sky.width, flexGrow: 0 } : { flex: 1 }}
        contentInsetAdjustmentBehavior="never"
        contentContainerStyle={{ flexGrow: 1, paddingTop: insets.top + 6, paddingBottom: wide ? insets.bottom + 6 : 0 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            progressViewOffset={insets.top}
            onRefresh={async () => {
              setRefreshing(true);
              await refresh();
              setRefreshing(false);
            }}
          />
        }
      >
        <View style={[styles.top, { paddingLeft: sky.paddingLeft, paddingRight: sky.paddingRight - 7 }]}>
          <T as="title">{MONTHS[monthNumber - 1]}{year !== Number(today.slice(0, 4)) ? ` ${year}` : ''}</T>
          <View style={{ flexDirection: 'row' }}>
            <RoundButton label="Previous month" onPress={() => move(-1)}>
              <Icon name="back" />
            </RoundButton>
            <RoundButton label="Next month" disabled={isNow} onPress={() => move(1)} style={{ opacity: isNow ? 0.3 : 1 }}>
              <Icon name="forward" />
            </RoundButton>
          </View>
        </View>

        <Animated.View key={month} entering={slide} style={[styles.grid, { width: cell * 7, marginLeft: sky.paddingLeft + (sky.content - cell * 7) / 2 }]}>
          {HEADS.map((h) => (
            <T key={h} as="tiny" center tint={color.mute} maxFontSizeMultiplier={1.1} style={{ width: cell, paddingBottom: 4 }}>
              {h}
            </T>
          ))}
          {monthGrid(year, monthNumber - 1).map((d, i) => {
            if (!d) return <View key={`pad${i}`} style={{ width: cell, height: cellHeight }} />;
            const m = checkIns.get(d);
            const made = sessionForDay(meditations, d)?.status === 'COMPLETED';
            const kept = !!m?.mood || !!m?.notes.trim() || made;
            const on = d === day;
            return (
              <Pressable
                key={d}
                accessibilityRole="button"
                accessibilityState={{ selected: on, disabled: d > today }}
                accessibilityLabel={`${longDay(d)}, ${moodOf(m?.mood)?.label.toLowerCase() ?? (kept ? 'entry with no mood' : 'no check-in')}`}
                disabled={d > today}
                onPress={() => setDay(d)}
                style={{ width: cell, height: cellHeight, alignItems: 'center', gap: 1, opacity: d > today ? 0.45 : 1 }}
              >
                <View style={[styles.ring, on && { borderColor: color.ink }]}>
                  <Stamp mood={m?.mood ?? null} size={big ? 44 : 32} />
                  {kept && !m?.mood ? <View style={styles.dot} /> : null}
                </View>
                <T as="tiny" bold={on} tint={kept || on ? color.ink : '#6B7060'} maxFontSizeMultiplier={1.1} style={{ fontSize: 12, lineHeight: 15 }}>
                  {dayFromKey(d).getDate()}
                </T>
              </Pressable>
            );
          })}
        </Animated.View>

        {wide ? null : below}
      </ScrollView>
      {wide ? (
        <Animated.View style={[{ flex: 1 }, airStyle]}>
          {scene}
          <ScrollView contentInsetAdjustmentBehavior="never" contentContainerStyle={{ flexGrow: 1 }}>
            {below}
          </ScrollView>
        </Animated.View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', paddingTop: 10, paddingBottom: 8 },
  ring: { padding: 2, borderRadius: 26, borderWidth: 2, borderColor: 'transparent', alignItems: 'center', justifyContent: 'center' },
  dot: { position: 'absolute', width: 8, height: 8, borderRadius: 4, backgroundColor: color.ink },
  sun: { position: 'absolute', top: 0, width: SUN, height: SUN, borderRadius: SUN / 2, backgroundColor: color.sun },
  panel: { flexGrow: 1, paddingVertical: 20, gap: 8 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48 },
  play: { height: 46, paddingLeft: 15, paddingRight: 18, borderRadius: 23, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: color.green },
});
