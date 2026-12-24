import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { sounds } from '@/lib/sounds';
import { useApp } from '@/state/app';
import { Icon } from '@/ui/icons';
import { Group, T } from '@/ui/kit';
import { color } from '@/ui/theme';

export default function Sound() {
  const { sound, setSound, premium } = useApp();
  const { bottom } = useSafeAreaInsets();
  return (
    <View style={{ padding: 20, paddingTop: 30, gap: 14, paddingBottom: bottom + 20, backgroundColor: color.cream }}>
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
                router.back();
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
    </View>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  rule: { borderTopWidth: 1, borderTopColor: '#E4DFC4' },
});
