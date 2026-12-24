import { router, type Href } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { T } from '@/ui/kit';
import { color } from '@/ui/theme';

/** Stands in for Apple's tab bar in the browser preview. */
const items: Record<string, [string, string]> = {
  index: ['Today', 'M3 18.5h18M7 18.5a5 5 0 0 1 10 0M12 6.5v3M4.8 10.3l1.7 1.7M19.2 10.3l-1.7 1.7'],
  breathe: ['Breathe', 'M2.5 18c4 0 4.5-11 8-11h3c3.5 0 4 11 8 11'],
  history: ['History', 'M7.5 5h9a4 4 0 0 1 4 4v7.500a4 4 0 0 1-4 4h-9a4 4 0 0 1-4-4V9a4 4 0 0 1 4-4zM8 2.800v4M16 2.800v4M3.500 10.500h17'],
  settings: ['Settings', 'M4 7h9M19 7h1M4 17h1M11 17h9M18.6 7a2.6 2.6 0 1 1-5.200 0a2.600 2.600 0 0 1 5.200 0M10.600 17a2.600 2.600 0 1 1-5.200 0a2.600 2.600 0 0 1 5.200 0'],
};

export default function WebTabs() {
  const { bottom } = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{ headerShown: false }}
      tabBar={({ state }) => (
        <View style={{ flexDirection: 'row', backgroundColor: '#FDFCF4', borderTopWidth: 1, borderTopColor: color.rule, paddingBottom: Math.max(bottom, 8) }}>
          {state.routes.map((r, i) => {
            const on = state.index === i;
            const tint = on ? color.green : color.ink;
            const [label, path] = items[r.name];
            return (
              <Pressable key={r.key} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => router.navigate(r.name === 'index' ? '/' : (`/${r.name}` as Href))} style={{ flex: 1, alignItems: 'center', gap: 2, paddingTop: 8 }}>
                <Svg width={25} height={25} viewBox="0 0 24 24" fill="none" stroke={tint} strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round">
                  <Path d={path} />
                </Svg>
                <T as="tiny" bold tint={tint} style={{ fontSize: 11 }}>
                  {label}
                </T>
              </Pressable>
            );
          })}
        </View>
      )}
    >
      <Tabs.Screen name="index" />
      <Tabs.Screen name="breathe" />
      <Tabs.Screen name="history" />
      <Tabs.Screen name="settings" />
    </Tabs>
  );
}
