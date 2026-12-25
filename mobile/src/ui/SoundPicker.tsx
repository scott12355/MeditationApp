import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeOut, ReduceMotion, SlideInDown, SlideOutDown } from 'react-native-reanimated';

import { sounds } from '@/lib/sounds';
import { useApp } from '@/state/app';
import { Icon } from '@/ui/icons';
import { Group, T } from '@/ui/kit';
import { color } from '@/ui/theme';
import { sides, useLayout } from '@/ui/useLayout';

/** Slides up inside the breathing screen. As a system sheet above a full screen, it was missing from what iOS tells VoiceOver. */
export function SoundPicker({ onClose }: { onClose: () => void }) {
  const { sound, setSound, premium } = useApp();
  const { insets, page } = useLayout();
  return (
    <View style={StyleSheet.absoluteFill} accessibilityViewIsModal onAccessibilityEscape={onClose}>
      <Animated.View entering={FadeIn.duration(200)} exiting={FadeOut.duration(200)} style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(10,24,36,0.4)' }]}>
        <Pressable accessibilityRole="button" accessibilityLabel="Close sounds" onPress={onClose} style={{ flex: 1 }} />
      </Animated.View>
      <Animated.View
        entering={SlideInDown.duration(300).reduceMotion(ReduceMotion.System)}
        exiting={SlideOutDown.duration(220).reduceMotion(ReduceMotion.System)}
        style={[styles.sheet, { left: page.left, ...sides(page), paddingBottom: insets.bottom + 20 }]}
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
  sheet: { position: 'absolute', right: 0, bottom: 0, paddingTop: 26, gap: 14, borderTopLeftRadius: 34, borderTopRightRadius: 34, backgroundColor: color.cream },
  row: { minHeight: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  rule: { borderTopWidth: 1, borderTopColor: '#E4DFC4' },
});
