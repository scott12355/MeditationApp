import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { minutesLabel } from '../lib/format';
import { useAudio, usePlayback } from '../state/audio';
import { useData } from '../state/data';
import { Icon } from './icons';
import { RoundButton, T } from './kit';
import { Stamp } from './scene';
import { color } from './theme';

export const MINI_PLAYER_SPACE = 78;

/** Stays above the tab bar while a meditation is loaded. */
export function MiniPlayer() {
  const { track, toggle, loading } = useAudio();
  const { checkIns } = useData();
  const { playing, left, duration } = usePlayback();
  const { bottom } = useSafeAreaInsets();
  if (!track) return null;
  return (
    <View style={[styles.bar, { bottom: bottom + 10 }]}>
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
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: 'absolute', left: 20, right: 20, height: 62, paddingHorizontal: 8, borderRadius: 31, flexDirection: 'row', alignItems: 'center',
    backgroundColor: 'rgba(253,252,244,0.97)', boxShadow: '0 6px 22px rgba(62,58,30,0.18)',
  },
  open: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 },
});
