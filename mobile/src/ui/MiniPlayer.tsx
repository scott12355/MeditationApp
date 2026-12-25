import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';

import { minutesLabel } from '../lib/format';
import { useAudio, usePlayback } from '../state/audio';
import { useData } from '../state/data';
import { Icon } from './icons';
import { RoundButton, T } from './kit';
import { Stamp } from './scene';
import { color } from './theme';
import { useLayout } from './useLayout';

/** Stays above the tab bar while a meditation is loaded, over the page or the middle column. */
export function MiniPlayer({ over }: { over: 'page' | 'column' }) {
  const { track, toggle, loading } = useAudio();
  const { checkIns } = useData();
  const { playing, left, duration } = usePlayback();
  const { insets, page, column } = useLayout();
  if (!track) return null;
  return (
    <Animated.View entering={FadeInDown.duration(350)} exiting={FadeOutDown.duration(220)} style={[styles.bar, { bottom: insets.bottom + 10, left: over === 'page' ? page.left + page.paddingLeft : column.paddingLeft, width: over === 'page' ? page.content : column.content }]}>
      <Pressable accessibilityRole="button" accessibilityLabel={`${track.title}. Open player`} onPress={() => router.push('/player')} style={styles.open}>
        <Stamp mood={checkIns.get(track.day)?.mood ?? 4} size={44} />
        <View style={{ flex: 1 }}>
          <T as="small" bold numberOfLines={1}>
            {track.title}
          </T>
          <T as="tiny" tint={color.mute}>
            {loading ? 'Getting it ready' : duration ? `${minutesLabel(left)} left` : ' '}
          </T>
        </View>
      </Pressable>
      <RoundButton label={playing ? 'Pause' : 'Play'} onPress={toggle}>
        <Icon name={playing ? 'pause' : 'play'} size={24} />
      </RoundButton>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: 'absolute', height: 62, paddingHorizontal: 8, borderRadius: 31, flexDirection: 'row', alignItems: 'center',
    backgroundColor: 'rgba(253,252,244,0.97)', boxShadow: '0 6px 22px rgba(62,58,30,0.18)',
  },
  open: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 },
});
