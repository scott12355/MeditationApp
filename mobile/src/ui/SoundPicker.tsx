import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeOut, ReduceMotion, SlideInDown, SlideOutDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { sounds } from '@/lib/sounds';
import { useApp } from '@/state/app';
import { Icon } from '@/ui/icons';
import { Group, T } from '@/ui/kit';
import { color } from '@/ui/theme';

/** Slides up inside the breathing screen. As a system sheet above a full screen, it was missing from what iOS tells VoiceOver. */
export function SoundPicker({ onClose }: { onClose: () => void }) {
  const { sound, setSound, premium } = useApp();
  const { bottom } = useSafeAreaInsets();
  return (
    <View style={StyleSheet.absoluteFill} accessibilityViewIsModal onAccessibilityEscape={onClose}>
      <Animated.View entering={FadeIn.duration(200)} exiting={FadeOut.duration(200)} style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(10,24,36,0.4)' }]}>
        <Pressable accessibilityRole="button" accessibilityLabel="Close sounds" onPress={onClose} style={{ flex: 1 }} />
      </Animated.View>
      <Animated.View
        entering={SlideInDown.duration(300).reduceMotion(ReduceMotion.System)}
        exiting={SlideOutDown.duration(220).reduceMotion(ReduceMotion.System)}
        style={[styles.sheet, { paddingBottom: bottom + 20 }]}
      >
        <T as="heading">Background sound</T>
        <Group>
          {sounds.map((s, i) => {
            const locked = s.premium && !premium;
            return (
              <Pressable
                key={s.id}
                accessibilityRole="radio"
                accessibilityState={{ checked: sound === s.id }}
                onPress={() => {
                  if (!locked) setSound(s.id);
                  onClose();
                  if (locked) router.push('/plans');
                }}
                style={({ pressed }) => [styles.row, i > 0 && styles.rule, pressed && { opacity: 0.5 }]}
              >
                <T>{s.label}</T>
                {locked ? (
                  <T as="small" bold tint={color.green}>
                    Lucen+
                  </T>
                ) : sound === s.id ? (
                  <Icon name="check" size={20} tint={color.green} />
                ) : null}
              </Pressable>
            );
          })}
        </Group>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: 20, paddingTop: 26, gap: 14, borderTopLeftRadius: 34, borderTopRightRadius: 34, backgroundColor: color.cream },
  row: { minHeight: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  rule: { borderTopWidth: 1, borderTopColor: '#E4DFC4' },
});
