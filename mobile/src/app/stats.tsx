import { useMemo } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';

import { longDay, dayKey, weekOf } from '@/lib/dates';
import { minutesLabel, spokenDuration } from '@/lib/format';
import { breathingStats, WEEK_GOAL } from '@/lib/stats';
import { useData } from '@/state/data';
import { Icon } from '@/ui/icons';
import { Group, Row, T } from '@/ui/kit';
import { color } from '@/ui/theme';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export default function Stats() {
  const { breathing, today } = useData();
  const { bottom } = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const s = useMemo(() => breathingStats(breathing), [breathing]);
  const done = breathing.filter((b) => b.completed);
  const practised = new Set(done.map((b) => dayKey(new Date(b.startedAt))));
  const week = weekOf(today);
  const w = width - 40;
  const step = w / 7;

  const line = !s.sessions
    ? 'Finish a breathing session and your streak starts here.'
    : s.currentStreak
      ? s.practisedToday
        ? 'You’ve practised today.'
        : 'Practise today to keep it going.'
      : 'A new streak starts with one session.';

  return (
    <ScrollView contentContainerStyle={{ padding: 20, paddingTop: 8, gap: 20, paddingBottom: bottom + 24 }}>
      <View style={styles.week}>
        <View style={{ padding: 20, paddingBottom: 0, gap: 4 }}>
          <T as="title" tint={color.white}>
            {s.currentStreak === 1 ? '1 day' : `${s.currentStreak} days`} in a row
          </T>
          <T as="small" tint="#D5E0E8">
            {line}
          </T>
        </View>
        <View accessible accessibilityLabel={`${s.week} sessions this week. The goal is ${WEEK_GOAL}.`}>
          <Svg width={w} height={104}>
            {week.map((d, i) => (
              <Circle key={d} cx={step * (i + 0.5)} cy={practised.has(d) ? 40 : 82} r={15} fill={practised.has(d) ? color.sun : '#5B86A6'} />
            ))}
            <Path d={`M0 74Q${w / 2} 56 ${w} 74V104H0Z`} fill={color.nightHill} />
          </Svg>
          <View style={styles.days}>
            {week.map((d, i) => (
              <T key={d} as="tiny" center bold={d === today} tint={color.white} maxFontSizeMultiplier={1.1} style={{ width: step }}>
                {DAYS[i]}
              </T>
            ))}
          </View>
        </View>
      </View>

      <Group>
        <Row first label="This week" value={`${s.week} of ${WEEK_GOAL} sessions`} />
        <Row label="This month" value={`${s.month} ${s.month === 1 ? 'session' : 'sessions'}`} />
        <Row label="Longest streak" value={s.longestStreak === 1 ? '1 day' : `${s.longestStreak} days`} />
        <Row label="All sessions" value={String(s.sessions)} />
        <Row label="Time breathing" value={spokenDuration(s.seconds)} />
        <Row label="Guided breaths" value={s.breaths.toLocaleString('en-GB')} />
        {s.favourite && <Row label="Favourite" value={s.favourite} />}
      </Group>

      <View style={{ gap: 10 }}>
        <T as="heading">Milestones</T>
        <Group>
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
      </View>

      {done.length > 0 && (
        <View style={{ gap: 10 }}>
          <T as="heading">Recent sessions</T>
          <Group>
            {done.slice(0, 10).map((b, i) => (
              <View key={b.id} style={[styles.recent, i > 0 && styles.rule]}>
                <T>{b.techniqueName}</T>
                <T as="small" tint={color.mute}>
                  {dayKey(new Date(b.startedAt)) === today ? 'Today' : longDay(dayKey(new Date(b.startedAt)))}, {minutesLabel(b.seconds)}
                </T>
              </View>
            ))}
          </Group>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  week: { borderRadius: 26, overflow: 'hidden', backgroundColor: color.night },
  days: { flexDirection: 'row', backgroundColor: color.nightHill, paddingBottom: 14 },
  milestone: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 11 },
  recent: { paddingVertical: 10 },
  rule: { borderTopWidth: 1, borderTopColor: '#E4DFC4' },
});
