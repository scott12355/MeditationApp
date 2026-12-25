import { useFocusEffect, useNavigation } from 'expo-router';
import { useCallback, type PropsWithChildren } from 'react';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { MiniPlayer } from './MiniPlayer';
import { openApp } from './opening';
import { color } from './theme';

/** Measures its own safe area, so the bottom inset includes the tab bar. */
export function TabScreen({ children, statusBar = 'dark', player = 'page' }: PropsWithChildren<{ statusBar?: 'dark' | 'light'; player?: 'page' | 'column' }>) {
  const navigation = useNavigation();
  // The status bar belongs to the screen that holds the tabs.
  useFocusEffect(useCallback(() => navigation.getParent()?.setOptions({ statusBarStyle: statusBar } as object), [navigation, statusBar]));
  return (
    <SafeAreaProvider>
      <View onLayout={openApp} style={{ flex: 1, backgroundColor: color.cream }}>
        {children}
        <MiniPlayer over={player} />
      </View>
    </SafeAreaProvider>
  );
}
