import { router } from 'expo-router';
import { useRef, type ComponentRef, type PropsWithChildren } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { sceneHeight } from './authLayout';
import { Icon } from './icons';
import { RoundButton, T } from './kit';
import { Figure, Hill } from './scene';
import { color, moods, type Mood } from './theme';
import { useTyping } from './useTyping';

/** The same horizon as Today, a little shorter to leave room for a form. */
export function AuthScreen({ title, message, mood = 4, tall, back = true, children }: PropsWithChildren<{ title: string; message?: string; mood?: Mood; tall?: boolean; back?: boolean }>) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const typing = useTyping(tall ? scroll : undefined);
  const scene = sceneHeight({ height, top: insets.top, tall: !!tall, typing });
  const figure = typing ? 62 : tall ? 190 : 124;
  const ground = scene - (typing ? 26 : 58);

  return (
    <ScrollView
      ref={scroll}
      style={{ backgroundColor: color.cream }}
      contentContainerStyle={{ flexGrow: 1 }}
      bounces={false}
      automaticallyAdjustKeyboardInsets
      contentInsetAdjustmentBehavior="never"
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="interactive"
    >
      <View style={{ height: scene, overflow: 'hidden', backgroundColor: moods[mood - 1].sky }}>
        <View style={{ position: 'absolute', left: width / 2 - figure / 2, top: ground - figure * 0.98, width: figure, height: figure, borderRadius: figure, backgroundColor: color.sun }} />
        <Hill top={ground} height={80} />
        <Figure width={figure} mood={mood} style={{ position: 'absolute', left: width / 2 - figure / 2, top: scene - figure * 1.1 }} />
        {back && router.canGoBack() && (
          <RoundButton label="Back" onPress={() => router.back()} style={[styles.back, { top: insets.top + 6 }]}>
            <Icon name="back" />
          </RoundButton>
        )}
      </View>
      <View style={{ flexGrow: 1, backgroundColor: color.cream, padding: 20, paddingBottom: Math.max(insets.bottom, 16) + 4, gap: 16 }}>
        <View style={{ gap: 6 }}>
          <T as="title">{title}</T>
          {message ? <T>{message}</T> : null}
        </View>
        {children}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({ back: { position: 'absolute', left: 20, backgroundColor: 'rgba(253,252,244,0.75)' } });
