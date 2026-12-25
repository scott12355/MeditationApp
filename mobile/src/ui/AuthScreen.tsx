import { router } from 'expo-router';
import { useRef, type ComponentRef, type PropsWithChildren } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { GROUND, sceneFigure, sceneHeight } from './authLayout';
import { Icon } from './icons';
import { onCream, onSky, RoundButton, T, Tints } from './kit';
import { openApp } from './opening';
import { Figure, Hill } from './scene';
import { color, moods, type Mood } from './theme';
import { sides, useLayout } from './useLayout';
import { useTyping } from './useTyping';

/** The same horizon as Today, a little shorter to leave room for a form. `words` lets it fill what they leave instead. */
export function AuthScreen({ title, message, mood = 4, tall, words, back = true, children }: PropsWithChildren<{ title: string; message?: string; mood?: Mood; tall?: boolean; words?: number; back?: boolean }>) {
  const { width, height, insets, wide, figure: big, sky, page } = useLayout();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const form = useRef<ComponentRef<typeof View>>(null);
  const typing = useTyping(tall ? scroll : undefined, wide ? form : undefined);
  const small = typing && !wide;
  const scene = wide ? height : sceneHeight({ height, top: insets.top, tall: !!tall, typing, words: words && words + insets.bottom });
  const figure = wide ? big! : small ? 62 : tall ? sceneFigure({ scene, top: insets.top, most: big ?? (words ? 250 : 190) }) : 124;
  const ground = wide ? Math.round(height * 0.72) : scene - (small ? 26 : GROUND);

  const above = (
    <View style={{ position: wide ? 'absolute' : 'relative', width, height: scene, overflow: 'hidden', backgroundColor: moods[mood - 1].sky }}>
      <View style={{ position: 'absolute', left: sky.centre - figure / 2, top: ground - figure * 0.98, width: figure, height: figure, borderRadius: figure, backgroundColor: color.sun }} />
      <Hill top={ground} width={width} height={Math.max(80, scene - ground)} />
      <Figure width={figure} mood={mood} style={{ position: 'absolute', left: sky.centre - figure / 2, top: wide ? ground - figure * 0.8 : scene - figure * 1.1 }} />
      {back && router.canGoBack() && (
        <RoundButton label="Back" onPress={() => router.back()} style={[styles.back, { left: insets.left + 20, top: insets.top + 6 }]}>
          <Icon name="back" />
        </RoundButton>
      )}
    </View>
  );

  return (
    <View onLayout={openApp} style={{ flex: 1 }}>
      {wide ? above : null}
      <ScrollView
        ref={scroll}
        style={{ flex: 1, marginLeft: page.left, backgroundColor: wide ? 'transparent' : color.cream }}
        contentContainerStyle={{ flexGrow: 1, justifyContent: wide ? 'center' : undefined }}
        bounces={false}
        automaticallyAdjustKeyboardInsets
        contentInsetAdjustmentBehavior="never"
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
      >
        {wide ? null : above}
        <View style={{ flexGrow: wide ? 0 : 1, backgroundColor: wide ? 'transparent' : color.cream, ...sides(page), paddingTop: 20 + (wide ? insets.top : 0), paddingBottom: Math.max(wide ? height - ground : 0, insets.bottom + 4, 20) }}>
          <View ref={form} collapsable={false} style={{ flexGrow: wide ? 0 : 1, gap: 16 }}>
            <View style={{ gap: 6 }}>
              <T as="title">{title}</T>
              {message ? <T>{message}</T> : null}
            </View>
            <Tints value={wide ? onSky : onCream}>{children}</Tints>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({ back: { position: 'absolute', backgroundColor: 'rgba(253,252,244,0.75)' } });
