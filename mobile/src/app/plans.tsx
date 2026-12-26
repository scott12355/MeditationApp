import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { config } from '@/config';
import { analytics } from '@/platform/analytics';
import { shop } from '@/platform/purchases';
import type { Plan } from '@/platform/shop';
import { useApp } from '@/state/app';
import { Icon } from '@/ui/icons';
import { Button, onSky, Problem, RoundButton, T, TextButton, Tints } from '@/ui/kit';
import { besideFigure, plusScale } from '@/ui/plansLayout';
import { PlusScene } from '@/ui/PlusScene';
import { Figure } from '@/ui/scene';
import { color } from '@/ui/theme';
import { sides, useLayout } from '@/ui/useLayout';

const INCLUDED = ['A meditation every day instead of one a week, written from your own check‑in', 'All five breathing exercises', 'Nature, rain and ocean sounds while you breathe'];
const NAMES = { year: 'Yearly', month: 'Monthly', other: 'Lucen+' };
const plural = (n: number, unit: string) => `${n} ${unit}${n === 1 ? '' : 's'}`;

function terms(p: Plan) {
  const every = p.period === 'other' ? '' : ` a ${p.period}`;
  return p.trial ? `Free for ${plural(p.trial.count, p.trial.unit)}, then ${p.price}${every}. Renews until you cancel.` : `${p.price}${every}. Renews until you cancel.`;
}

export default function Plans() {
  return (
    <SafeAreaProvider>
      <Offer />
    </SafeAreaProvider>
  );
}

function Offer() {
  const { premium } = useApp();
  const { width, height, insets, wide, figure, sky, page, column } = useLayout();
  const short = !wide && height < 720;
  const [scene, setScene] = useState(236);
  const [words, setWords] = useState(280);
  const [plans, setPlans] = useState<Plan[] | null>(null);
  const [chosen, setChosen] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const load = useCallback(async () => {
    setPlans(null);
    const list = await shop.plans().catch(() => []);
    setPlans(list);
    setChosen(list[0]?.id ?? null);
  }, []);
  useEffect(() => {
    load();
  }, [load]);
  useEffect(() => {
    if (premium && router.canGoBack()) router.back();
  }, [premium]);

  const plan = plans?.find((p) => p.id === chosen);
  const attempt = async (work: () => Promise<string | null>) => {
    setBusy(true);
    setMessage(null);
    try {
      setMessage(await work());
    } catch {
      setMessage('The App Store couldn’t finish that. Try again, or use Restore purchases if you were charged.');
    } finally {
      setBusy(false);
    }
  };
  const buy = () =>
    attempt(async () => {
      const result = await shop.buy(plan!.id);
      if (result === 'bought') analytics.track('subscribed', { plan: plan!.period, trial: !!plan!.trial });
      return result === 'pending' ? 'Your purchase is waiting for approval. Lucen+ will switch on once it goes through.' : null;
    });
  const restore = () => attempt(async () => ((await shop.restore()) ? null : 'We couldn’t find a Lucen+ subscription on this Apple Account.'));

  const title = short ? (
    <T as="heading" numberOfLines={1} adjustsFontSizeToFit style={{ fontSize: 20 }}>
      A meditation made for your day
    </T>
  ) : (
    <T as="title">A meditation made for your day</T>
  );
  const included = (
    <View style={{ gap: 9 }}>
      {INCLUDED.map((x) => (
        <View key={x} style={{ flexDirection: 'row', gap: 10 }}>
          <Icon name="check" tint={wide ? color.ink : color.green} />
          <T style={{ flex: 1 }}>{x}</T>
        </View>
      ))}
    </View>
  );
  const choices =
    plans === null ? (
      <ActivityIndicator color={color.green} style={{ height: 146 }} />
    ) : plans.length === 0 ? (
      <View>
        <T>Plans didn’t load from the App Store. Check your connection.</T>
        <TextButton label="Try again" onPress={load} />
      </View>
    ) : (
      <View accessibilityRole="radiogroup" style={{ gap: 10 }}>
        {plans.map((p) => {
          const on = p.id === chosen;
          return (
            <Pressable key={p.id} accessibilityRole="radio" accessibilityState={{ checked: on }} onPress={() => setChosen(p.id)} style={[styles.plan, on && { borderColor: color.green }]}>
              <View style={{ flex: 1 }}>
                <T as="label">{NAMES[p.period]}</T>
                <T as="small" tint={color.mute}>
                  {p.period === 'year' ? 'Most popular' : p.period === 'month' ? 'Pay as you go' : p.title}
                </T>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <T bold>{p.price}</T>
                {p.monthly && (
                  <T as="small" tint={color.mute}>
                    {p.monthly} a month
                  </T>
                )}
              </View>
            </Pressable>
          );
        })}
      </View>
    );
  const buying = (
    <View>
      <Problem>{message}</Problem>
      {plan && (
        <View style={{ gap: 8, paddingTop: message ? 10 : 0 }}>
          <Button label={plan.trial ? 'Start free trial' : 'Subscribe'} busy={busy} onPress={buy} />
          <T as="small" center tint={wide ? color.ink : color.mute}>
            {terms(plan)}
          </T>
        </View>
      )}
      <View style={styles.links}>
        <TextButton label="Restore purchases" disabled={busy} onPress={restore} />
        <TextButton label="Terms" onPress={() => WebBrowser.openBrowserAsync(config.termsUrl)} />
        <TextButton label="Privacy" onPress={() => WebBrowser.openBrowserAsync(config.privacyUrl)} />
      </View>
    </View>
  );
  const close = (
    <RoundButton label="Close" onPress={() => router.back()} style={[styles.close, { top: insets.top + (short || wide ? 6 : 16), right: insets.right + 16 }]}>
      <Icon name="close" />
    </RoundButton>
  );

  // What you get is on one half and what it costs on the other, under one sky.
  if (wide) {
    const ground = Math.round(height * 0.78);
    const size = besideFigure({ ground, words, most: figure! });
    return (
      <Tints value={onSky}>
        <PlusScene height={height} scale={2} sun={{ x: sky.centre, y: ground - size * 0.42, r: size * 0.55 }}>
          {size > 0 && <Figure width={size} mood={5} style={{ position: 'absolute', left: sky.centre - size / 2, top: ground - size * 0.8 }} />}
          <View onLayout={(e) => setWords(e.nativeEvent.layout.y + e.nativeEvent.layout.height)} style={{ position: 'absolute', top: insets.top + 24, left: sky.paddingLeft, width: sky.content, gap: 16 }}>
            {title}
            {included}
          </View>
          <ScrollView style={{ flex: 1, marginLeft: page.left }} contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', ...sides(page), gap: 16, paddingTop: insets.top + 56, paddingBottom: height - ground }} bounces={false}>
            {choices}
            {buying}
          </ScrollView>
          {close}
        </PlusScene>
      </Tints>
    );
  }

  // The scene takes whatever the words leave. The button stays in reach below, however short the screen or large the text.
  const scale = plusScale(scene);
  const size = Math.round(Math.min(150 * scale, 300));
  return (
    <View style={{ flex: 1, backgroundColor: color.cream }}>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ flexGrow: 1 }} bounces={false}>
        <View onLayout={(e) => setScene(e.nativeEvent.layout.height)} style={{ flexGrow: 1, minHeight: insets.top + 96 }}>
          <PlusScene height={scene} scale={scale} sun={short ? { x: width * 0.55 } : undefined} style={StyleSheet.absoluteFill}>
            <Figure width={size} mood={5} style={{ position: 'absolute', left: '29%', marginLeft: -size / 2, bottom: 22 * scale }} />
          </PlusScene>
        </View>
        <View style={{ ...sides(column), paddingTop: short ? 14 : 20, paddingBottom: 12, gap: short ? 12 : 16 }}>
          {title}
          {included}
          {choices}
        </View>
      </ScrollView>
      <View style={{ ...sides(column), paddingTop: 4, paddingBottom: Math.max(insets.bottom, 8) }}>{buying}</View>
      {close}
    </View>
  );
}

const styles = StyleSheet.create({
  close: { position: 'absolute', backgroundColor: 'rgba(253,252,244,0.75)' },
  plan: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 18, paddingVertical: 12, borderRadius: 22, borderWidth: 2.5, borderColor: 'transparent', backgroundColor: color.paper },
  links: { flexDirection: 'row', justifyContent: 'space-between' },
});
