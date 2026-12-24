import type { PropsWithChildren } from 'react';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { MiniPlayer } from './MiniPlayer';
import { color } from './theme';

/** Measures its own safe area, so the bottom inset includes the tab bar. */
export function TabScreen({ children }: PropsWithChildren) {
  return (
    <SafeAreaProvider>
      <View style={{ flex: 1, backgroundColor: color.cream }}>
        {children}
        <MiniPlayer />
      </View>
    </SafeAreaProvider>
  );
}
