import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { dayFromKey, longDay, monthGrid, MONTHS } from '@/lib/dates';
import { sessionForDay } from '@/lib/today';
import { useAudio } from '@/state/audio';
import { useData } from '@/state/data';
import { Icon } from '@/ui/icons';
import { Problem, RoundButton, T } from '@/ui/kit';
import { MINI_PLAYER_SPACE } from '@/ui/todayLayout';
import { Stamp } from '@/ui/scene';
import { TabScreen } from '@/ui/TabScreen';
import { color, moodOf } from '@/ui/theme';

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
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [day, setDay] = useState(today);
  const [month, setMonth] = useState(today.slice(0, 7));
  const [refreshing, setRefreshing] = useState(false);

  const [year, monthNumber] = month.split('-').map(Number);
  const move = (by: number) => {
    const d = new Date(year, monthNumber - 1 + by, 1);
    setMonth(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
  };
  const isNow = month === today.slice(0, 7);

  const entry = checkIns.get(day);
  const mood = moodOf(entry?.mood);
  const meditation = sessionForDay(meditations, day);
  const playable = meditation?.status === 'COMPLETED' ? meditation : null;
  // A whole number, or rounding can push Sunday onto the next line.
  const cell = Math.floor((width - 26) / 7);

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="never"
      contentContainerStyle={{ flexGrow: 1, paddingTop: insets.top + 6 }}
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
      <View style={styles.top}>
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

      <View style={[styles.grid, { paddingHorizontal: (width - cell * 7) / 2 }]}>
        {HEADS.map((h) => (
          <T key={h} as="tiny" center tint={color.mute} maxFontSizeMultiplier={1.1} style={{ width: cell, paddingBottom: 4 }}>
            {h}
          </T>
        ))}
        {monthGrid(year, monthNumber - 1).map((d, i) => {
          if (!d) return <View key={`pad${i}`} style={{ width: cell, height: 59 }} />;
          const m = checkIns.get(d);
          const made = sessionForDay(meditations, d)?.status === 'COMPLETED';
          const kept = !!m || made;
          const on = d === day;
          return (
            <Pressable
              key={d}
              accessibilityRole="button"
              accessibilityState={{ selected: on, disabled: d > today }}
              accessibilityLabel={`${longDay(d)}, ${moodOf(m?.mood)?.label.toLowerCase() ?? (kept ? 'entry with no mood' : 'no check-in')}`}
              disabled={d > today}
              onPress={() => setDay(d)}
              style={{ width: cell, height: 59, alignItems: 'center', gap: 1, opacity: d > today ? 0.45 : 1 }}
            >
              <View style={[styles.ring, on && { borderColor: color.ink }]}>
                <Stamp mood={m?.mood ?? null} size={32} />
                {kept && !m?.mood ? <View style={styles.dot} /> : null}
              </View>
              <T as="tiny" bold={on} tint={kept || on ? color.ink : '#6B7060'} maxFontSizeMultiplier={1.1} style={{ fontSize: 12, lineHeight: 15 }}>
                {dayFromKey(d).getDate()}
              </T>
            </Pressable>
          );
        })}
      </View>

      <View style={[styles.panel, { backgroundColor: mood?.sky ?? '#E3DEC2', paddingBottom: insets.bottom + 20 + (track ? MINI_PLAYER_SPACE : 0) }]}>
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
          ) : null}
        </View>
        <T selectable>{entry?.notes.trim() || (day === today ? 'Nothing written yet. Check in on the Today tab.' : 'No diary note for this day.')}</T>
        <Problem>{track ? null : problem}</Problem>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingLeft: 20, paddingRight: 13, minHeight: 44 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', paddingTop: 10, paddingBottom: 8 },
  ring: { padding: 2, borderRadius: 20, borderWidth: 2, borderColor: 'transparent', alignItems: 'center', justifyContent: 'center' },
  dot: { position: 'absolute', width: 8, height: 8, borderRadius: 4, backgroundColor: color.ink },
  panel: { flexGrow: 1, padding: 20, gap: 8 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48 },
  play: { height: 46, paddingLeft: 15, paddingRight: 18, borderRadius: 23, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: color.green },
});
