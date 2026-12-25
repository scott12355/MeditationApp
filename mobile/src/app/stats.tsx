import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';

import { longDay, dayKey, weekOf } from '@/lib/dates';
import { minutesLabel, spokenDuration } from '@/lib/format';
import { breathingStats, WEEK_GOAL } from '@/lib/stats';
import { useData } from '@/state/data';
import { Icon } from '@/ui/icons';
import { Button, Group, T } from '@/ui/kit';
import { color } from '@/ui/theme';
import { sides, useLayout } from '@/ui/useLayout';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/** How far a day's sun has risen, by minutes breathed. Five minutes is as high as it goes. */
const lift = (seconds: number) => Math.min(1, seconds / 300);

/** One day's sun, coming up from behind the hill when the screen opens. */
function DaySun({ order, x, y, from, size }: { order: number; x: number; y: number; from: number; size: number }) {
  const still = useReducedMotion();
  const up = useSharedValue(still ? 1 : 0);
  useEffect(() => {
    up.value = withDelay(250 + order * 110, withTiming(1, { duration: 1100, easing: Easing.out(Easing.cubic) }));
  }, [up, order]);
  const place = useAnimatedStyle(() => ({ transform: [{ translateY: from + (y - from) * up.value - size }] }));
  return <Animated.View style={[{ position: 'absolute', left: x - size, top: 0, width: size * 2, height: size * 2, borderRadius: size, backgroundColor: color.sun }, place]} />;
}

export default function Stats() {
  const { breathing, today } = useData();
  const { width, height, insets, wide, sky, page } = useLayout();
  const s = useMemo(() => breathingStats(breathing), [breathing]);
  const done = breathing.filter((b) => b.completed);
  const week = weekOf(today);
  const secondsOn = (day: string) => done.reduce((n, b) => (dayKey(new Date(b.startedAt)) === day ? n + b.seconds : n), 0);
  const step = sky.content / 7;

  const line = !s.sessions
    ? 'Finish a breathing session and your streak starts here.'
    : s.currentStreak
      ? s.practisedToday
        ? 'You’ve practised today.'
        : 'Practise today to keep it going.'
      : 'A new streak starts with one session.';

  const numbers = [
    [`${s.week} of ${WEEK_GOAL}`, 'This week'],
    [String(s.month), 'This month'],
    [String(s.sessions), 'All sessions'],
    [s.longestStreak === 1 ? '1 day' : `${s.longestStreak} days`, 'Longest streak'],
    [spokenDuration(s.seconds), 'Breathing'],
    [s.breaths.toLocaleString('en-GB'), 'Breaths'],
  ];

  // The header takes some of the window, so this screen measures what is left for the sky.
  const [room, setRoom] = useState(height - 100);
  const rise = wide ? Math.min(300, Math.max(130, room * 0.36)) : 130;
  const horizon = wide ? Math.round(room * 0.56) : rise;

  const night = (
    <View style={wide ? { width: sky.width, height: room } : { backgroundColor: color.nightHill }}>
      <View style={[{ paddingTop: 8, gap: 4 }, sides(sky), !wide && { backgroundColor: color.night }]}>
        <T as="title" tint={color.white}>
          {s.currentStreak ? `${s.currentStreak === 1 ? '1 day' : `${s.currentStreak} days`} in a row` : s.sessions ? 'No streak right now' : 'No streak yet'}
        </T>
        <T as="small" tint="#D5E0E8">
          {line}
        </T>
      </View>
      <View style={wide ? { position: 'absolute', left: 0, right: 0, top: horizon - rise } : { backgroundColor: color.night }}>
        <View style={{ height: rise + 1, overflow: 'hidden' }}>
          {week.map((d, i) => {
            const seconds = secondsOn(d);
            const size = wide ? 26 : 16;
            return seconds > 0 && <DaySun key={d} order={i} x={sky.paddingLeft + step * (i + 0.5)} y={rise - 20 - lift(seconds) * (rise - 40 - size)} from={rise + size} size={size} />;
          })}
          {!wide && (
            <Svg width={sky.width} height={rise + 1} style={{ position: 'absolute' }}>
              <Path d={`M0 ${rise - 8}Q${sky.width / 2} ${rise - 32} ${sky.width} ${rise - 8}V${rise + 1}H0Z`} fill={color.nightHill} />
            </Svg>
          )}
        </View>
      </View>
      <View style={[sides(sky), wide && { position: 'absolute', left: 0, right: 0, top: horizon + 6 }, { gap: 18, paddingBottom: 24 }]}>
        <View accessible accessibilityLabel={`${s.week} sessions this week. The goal is ${WEEK_GOAL}.`} style={{ flexDirection: 'row' }}>
          {week.map((d, i) => (
            <T key={d} as="tiny" center bold={d === today} tint={color.white} maxFontSizeMultiplier={1.1} style={{ width: step }}>
              {DAYS[i]}
            </T>
          ))}
        </View>
        {s.sessions ? (
          <>
            <View style={styles.numbers}>
              {numbers.map(([value, word]) => (
                <View key={word} accessible style={styles.number}>
                  <T as="heading" tint={color.white} accessibilityRole="text" numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.2}>
                    {value}
                  </T>
                  <T as="tiny" tint={color.white} maxFontSizeMultiplier={1.3}>
                    {word}
                  </T>
                </View>
              ))}
            </View>
            {s.favourite && (
              <T as="small" tint={color.white}>
                You come back to {s.favourite} most.
              </T>
            )}
          </>
        ) : (
          <Button kind="sun" label="Choose an exercise" onPress={() => router.back()} />
        )}
      </View>
    </View>
  );

  const rest = (
    <View style={{ ...sides(page), gap: 20, paddingTop: wide ? 8 : 20, paddingBottom: insets.bottom + 24, ...(!wide && { flexGrow: 1, backgroundColor: color.cream }) }}>
      <Group>
        <T as="heading" style={styles.heading}>
          Milestones
        </T>
        {s.achievements.map((a, i) => (
          <View key={a.title} accessible accessibilityLabel={`${a.title}. ${a.detail}. ${a.earned ? 'Reached' : 'Not reached yet'}`} style={[styles.milestone, i > 0 && styles.rule]}>
            <Svg width={38} height={26}>
              <Circle cx={19} cy={a.earned ? 12 : 27} r={9} fill={a.earned ? color.sun : '#CFCAB0'} />
              <Path d="M0 22Q19 15 38 22V26H0Z" fill={a.earned ? color.hill : '#C2BD9F'} />
            </Svg>
            <View style={{ flex: 1 }}>
              <T bold>{a.title}</T>
              <T as="small" tint={color.mute}>
                {a.detail}
              </T>
            </View>
            {a.earned && <Icon name="check" size={20} tint={color.green} />}
          </View>
        ))}
      </Group>

      {done.length > 0 && (
        <Group>
          <T as="heading" style={styles.heading}>
            Recent sessions
          </T>
          {done.slice(0, 10).map((b, i) => (
            <View key={b.id} style={[styles.recent, i > 0 && styles.rule]}>
              <T>{b.techniqueName}</T>
              <T as="small" tint={color.mute}>
                {dayKey(new Date(b.startedAt)) === today ? 'Today' : longDay(dayKey(new Date(b.startedAt)))}, {minutesLabel(b.seconds)}
              </T>
            </View>
          ))}
        </Group>
      )}
    </View>
  );

  // Side by side, the hill runs on under the lists, as it does in Breathe.
  return (
    <View onLayout={(e) => setRoom(e.nativeEvent.layout.height)} style={{ flex: 1, flexDirection: 'row', backgroundColor: color.night }}>
      {wide && <View style={{ position: 'absolute', left: 0, width, top: horizon, bottom: 0, backgroundColor: color.nightHill }} />}
      {wide && night}
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ flexGrow: 1 }} bounces={false}>
        {!wide && night}
        {rest}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  numbers: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 14 },
  number: { width: '33.33%', paddingRight: 8 },
  heading: { paddingTop: 16, paddingBottom: 6 },
  milestone: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 11 },
  recent: { paddingVertical: 10 },
  rule: { borderTopWidth: 1, borderTopColor: '#E4DFC4' },
});
