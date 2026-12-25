import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { Icon } from './icons';
import { T } from './kit';
import { color } from './theme';

/** Someone's yes to how their data is used, with the page that explains it. It starts empty, because Apple asks for a clear choice. */
export function DataTick({ on, onChange }: { on: boolean; onChange: (on: boolean) => void }) {
  const toggle = () => onChange(!on);
  return (
    <View style={styles.row}>
      <Pressable testID="data-tick" accessibilityRole="checkbox" accessibilityState={{ checked: on }} aria-checked={on} accessibilityLabel="I accept how my data is used, including by AI" onPress={toggle} hitSlop={10} style={[styles.box, on && { backgroundColor: color.green, borderColor: color.green }]}>
        {on && <Icon name="check" size={18} tint={color.white} weight={3} />}
      </Pressable>
      <T as="small" onPress={toggle} style={{ flex: 1 }}>
        I accept{' '}
        <T as="small" bold accessibilityRole="link" onPress={() => router.push('/data-use')} style={{ textDecorationLine: 'underline' }}>
          how my data is used
        </T>
        {', including by\u00a0AI.'}
      </T>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44 },
  box: { width: 26, height: 26, borderRadius: 8, borderWidth: 2, borderColor: color.mute, backgroundColor: color.paper, alignItems: 'center', justifyContent: 'center' },
});
