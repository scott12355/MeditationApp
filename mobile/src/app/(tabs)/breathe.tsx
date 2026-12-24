import { router, useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';

import { techniques } from '@/lib/breathing';
import { breathingStats } from '@/lib/stats';
import { useApp } from '@/state/app';
import { useAudio } from '@/state/audio';
import { useData } from '@/state/data';
import { breathHill } from '@/ui/breathHill';
import { Icon } from '@/ui/icons';
import { Button, T } from '@/ui/kit';
import { MINI_PLAYER_SPACE } from '@/ui/MiniPlayer';
import { TabScreen } from '@/ui/TabScreen';
import { color } from '@/ui/theme';

const STEPS = [['in', 'In'], ['hold', 'Hold'], ['out', 'Out'], ['rest', 'Hold']] as const;

export default function Breathe() {
  return (
    <TabScreen>
      <Exercises />
    </TabScreen>
  );
}

function Exercises() {
  const { premium } = useApp();
  const { breathing } = useData();
  const { track } = useAudio();
  const [chosen, setChosen] = useState(techniques[0]);
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const { currentStreak } = useMemo(() => breathingStats(breathing), [breathing]);

  const locked = chosen.premium && !premium;
  const { path, peak } = breathHill(chosen, { width, inset: 30, top: 62, base: 128, floor: 290 });

  return (
    <View style={{ flex: 1 }}>
      {focused && <StatusBar style="light" />}
      <View style={[styles.panel, { paddingTop: insets.top + 6 }]}>
        <View style={styles.top}>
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
        <View accessible accessibilityLabel={`${chosen.name}. ${STEPS.filter(([k]) => chosen[k]).map(([k, w]) => `${w} for ${chosen[k]}`).join(', ')}. ${chosen.cycles} breaths.`} style={{ height: 218 }}>
          <Svg width={width} height={290} style={{ position: 'absolute' }}>
            <Circle cx={peak} cy={58} r={30} fill={color.sun} />
            <Path d={path} fill={color.nightHill} />
          </Svg>
          <View style={styles.counts}>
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
          </View>
        </View>
        <View style={{ backgroundColor: color.nightHill, paddingHorizontal: 20, paddingBottom: 18 }}>
          <Button
            kind="sun"
            label={locked ? 'Unlock with Lucen+' : `Start ${chosen.name}`}
            onPress={() => (locked ? router.push('/plans') : router.push({ pathname: '/breathing/[id]', params: { id: chosen.id } }))}
          />
        </View>
      </View>
      <ScrollView contentInsetAdjustmentBehavior="never" contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 6, paddingBottom: insets.bottom + 12 + (track ? MINI_PLAYER_SPACE : 0) }}>
        {techniques.map((t, i) => {
          const on = t.id === chosen.id;
          return (
            <Pressable key={t.id} accessibilityRole="radio" accessibilityState={{ checked: on }} onPress={() => setChosen(t)} style={[styles.row, i > 0 && styles.rule]}>
              <Svg width={58} height={30}>
                <Path d={breathHill(t, { width: 58, inset: 2, top: 3, base: 27, floor: 30 }).path} fill={on ? color.night : '#8FA9B8'} />
              </Svg>
              <View style={{ flex: 1 }}>
                <T bold={on}>{t.name}</T>
                <T as="small" tint={color.mute}>
                  {t.summary}
                </T>
              </View>
              {t.premium && !premium ? (
                <T as="small" bold tint={color.green}>
                  Lucen+
                </T>
              ) : on ? (
                <Icon name="check" size={20} tint={color.green} />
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
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20 },
  streak: { flexDirection: 'row', alignItems: 'center', gap: 4, height: 44 },
  counts: { position: 'absolute', left: 30, right: 30, top: 134, flexDirection: 'row' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 64, paddingVertical: 8 },
  rule: { borderTopWidth: 1, borderTopColor: color.rule },
});
