import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { config } from '@/config';
import { analytics } from '@/platform/analytics';
import { shop } from '@/platform/purchases';
import type { Plan } from '@/platform/shop';
import { useApp } from '@/state/app';
import { Icon } from '@/ui/icons';
import { Button, Problem, RoundButton, T, TextButton } from '@/ui/kit';
import { PlusScene } from '@/ui/PlusScene';
import { Figure } from '@/ui/scene';
import { color } from '@/ui/theme';

const INCLUDED = ['A meditation written for you each day, from your own check-in', 'All five breathing exercises', 'Nature, rain and ocean sounds while you breathe'];
const NAMES = { year: 'Yearly', month: 'Monthly', other: 'Lucen+' };
const plural = (n: number, unit: string) => `${n} ${unit}${n === 1 ? '' : 's'}`;

function terms(p: Plan) {
  const every = p.period === 'other' ? '' : ` a ${p.period}`;
  return p.trial ? `Free for ${plural(p.trial.count, p.trial.unit)}, then ${p.price}${every}. Renews until you cancel.` : `${p.price}${every}. Renews until you cancel.`;
}

export default function Plans() {
  const { premium } = useApp();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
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

  return (
    <ScrollView style={{ backgroundColor: color.cream }} contentContainerStyle={{ flexGrow: 1, paddingBottom: Math.max(insets.bottom, 16) }} bounces={false}>
      <PlusScene height={236}>
        <Figure width={150} mood={5} style={{ position: 'absolute', left: width * 0.29 - 75, bottom: 22 }} />
        <RoundButton label="Close" onPress={() => router.back()} style={[styles.close, { top: Platform.OS === 'ios' ? 16 : insets.top + 16 }]}>
          <Icon name="close" />
        </RoundButton>
      </PlusScene>
      <View style={{ flex: 1, padding: 20, gap: 16 }}>
        <T as="title">A meditation made for your day</T>
        <View style={{ gap: 9 }}>
          {INCLUDED.map((x) => (
            <View key={x} style={{ flexDirection: 'row', gap: 10 }}>
              <Icon name="check" tint={color.green} />
              <T style={{ flex: 1 }}>{x}</T>
            </View>
          ))}
        </View>

        {plans === null ? (
          <ActivityIndicator color={color.green} style={{ height: 128 }} />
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
        )}

        {plan && (
          <View style={{ gap: 8 }}>
            <Button label={plan.trial ? 'Start free trial' : 'Subscribe'} busy={busy} onPress={buy} />
            <T as="small" center tint={color.mute}>
              {terms(plan)}
            </T>
          </View>
        )}
        <Problem>{message}</Problem>
        <View style={styles.links}>
          <TextButton label="Restore purchases" disabled={busy} onPress={restore} />
          <TextButton label="Terms" onPress={() => WebBrowser.openBrowserAsync(config.termsUrl)} />
          <TextButton label="Privacy" onPress={() => WebBrowser.openBrowserAsync(config.privacyUrl)} />
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  close: { position: 'absolute', right: 16, backgroundColor: 'rgba(253,252,244,0.75)' },
  plan: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 18, paddingVertical: 12, borderRadius: 22, borderWidth: 2.5, borderColor: 'transparent', backgroundColor: color.paper },
  links: { flexDirection: 'row', justifyContent: 'space-between' },
});
