import { Pressable, StyleSheet, View } from 'react-native';

import { config } from '@/config';
import { Icon } from './icons';
import { T } from './kit';
import { color } from './theme';

/** Someone's yes to their moods and notes going to the AI. It starts empty and names the company, because Apple asks for a clear choice. */
export function AiTick({ on, onChange }: { on: boolean; onChange: (on: boolean) => void }) {
  const words = `${config.writer.name}’s AI can use my moods and notes to write my meditations.`;
  return (
    <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: on }} aria-checked={on} accessibilityLabel={words} onPress={() => onChange(!on)} style={({ pressed }) => [styles.row, pressed && { opacity: 0.6 }]}>
      <View style={[styles.box, on && { backgroundColor: color.green, borderColor: color.green }]}>{on && <Icon name="check" size={18} tint={color.white} weight={3} />}</View>
      <T as="small" style={{ flex: 1 }}>
        {words}
      </T>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44 },
  box: { width: 26, height: 26, borderRadius: 8, borderWidth: 2, borderColor: color.mute, backgroundColor: color.paper, alignItems: 'center', justifyContent: 'center' },
});
