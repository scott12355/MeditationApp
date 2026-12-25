import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useState } from 'react';
import { Linking, Platform, ScrollView, StyleSheet, Switch, View } from 'react-native';

import { config } from '@/config';
import { allowNotifications } from '@/platform/notifications';
import { useApp, useProfile } from '@/state/app';
import { useAudio } from '@/state/audio';
import { confirm } from '@/ui/confirm';
import { Button, Group, Row, T, TextButton } from '@/ui/kit';
import { MINI_PLAYER_SPACE } from '@/ui/todayLayout';
import { PlusScene } from '@/ui/PlusScene';
import { TabScreen } from '@/ui/TabScreen';
import { TimePicker } from '@/ui/TimePicker';
import { color } from '@/ui/theme';
import { sides, useLayout } from '@/ui/useLayout';

export default function Settings() {
  return (
    <TabScreen player="column">
      <Options />
    </TabScreen>
  );
}

function Options() {
  const { premium, reminder, setReminder, shareUsage, setShareUsage, aiAllowed, setAiAllowed, signOut } = useApp();
  const profile = useProfile();
  const { track } = useAudio();
  const { insets, column } = useLayout();
  const [refused, setRefused] = useState(false);
  const [leaving, setLeaving] = useState(false);

  const switchReminder = async (on: boolean) => {
    if (on && !(await allowNotifications())) return setRefused(true);
    setRefused(false);
    setReminder({ ...reminder, on });
  };

  const logOut = async () => {
    if (!(await confirm('Log out of Lucen?', 'Your diary and meditations stay safe in your account.', 'Log out'))) return;
    setLeaving(true);
    await signOut();
  };

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="never"
      contentContainerStyle={{ gap: 16, ...sides(column), paddingTop: insets.top + 6, paddingBottom: insets.bottom + 20 + (track ? MINI_PLAYER_SPACE : 0) }}
    >
      <T as="title">Settings</T>

      <PlusScene height={premium ? 150 : 188} style={{ borderRadius: 26 }}>
        <View style={styles.plus}>
          <T as="heading" style={{ fontSize: 24, lineHeight: 28 }}>
            Lucen+
          </T>
          <T as="small" maxFontSizeMultiplier={1.2}>
            {premium ? 'You have everything. Thank you.' : 'A new meditation made for you every day'}
          </T>
        </View>
        {!premium && <Button kind="soft" label="See plans" onPress={() => router.push('/plans')} style={styles.plans} />}
      </PlusScene>

      <Group>
        <Row first label="Profile and account" value={profile.givenName} onPress={() => router.push('/profile')} />
        {premium && Platform.OS === 'ios' && <Row label="Manage subscription" onPress={() => Linking.openURL('https://apps.apple.com/account/subscriptions')} />}
      </Group>

      <Group>
        <Row first label="Daily reminder">
          <Switch style={{ alignSelf: 'center' }} accessibilityLabel="Daily reminder" value={reminder.on} onValueChange={switchReminder} {...switchColors} />
        </Row>
        {reminder.on && (
          <Row label="Time">
            <TimePicker hour={reminder.hour} minute={reminder.minute} onChange={(hour, minute) => setReminder({ on: true, hour, minute })} />
          </Row>
        )}
      </Group>
      {refused && (
        <View style={{ paddingHorizontal: 18, marginTop: -8 }}>
          <T as="small">Notifications are turned off for Lucen. Turn them on in Settings to get a reminder.</T>
          <TextButton label="Open Settings" onPress={() => Linking.openSettings()} />
        </View>
      )}

      <View style={{ gap: 8 }}>
        <Group>
          <Row first label="Meditations written by AI">
            <Switch style={{ alignSelf: 'center' }} accessibilityLabel="Meditations written by AI" value={aiAllowed} onValueChange={setAiAllowed} {...switchColors} />
          </Row>
        </Group>
        <T as="small" tint={color.mute} style={{ paddingHorizontal: 18 }}>
          Sends your moods and notes from the past week to {config.writer.name}, {config.writer.about}, when you ask for a meditation. While this is off, nothing is sent there.
        </T>
      </View>

      <View style={{ gap: 8 }}>
        <Group>
          <Row first label="Share anonymous usage">
            <Switch style={{ alignSelf: 'center' }} accessibilityLabel="Share anonymous usage" value={shareUsage} onValueChange={setShareUsage} {...switchColors} />
          </Row>
        </Group>
        <T as="small" tint={color.mute} style={{ paddingHorizontal: 18 }}>
          Counts which screens and exercises get used, to help improve Lucen. Your moods, notes and account are never included.
        </T>
      </View>

      <Group>
        <Row first label="How your data is used" onPress={() => router.push('/data-use')} />
        <Row label="Privacy Policy" onPress={() => WebBrowser.openBrowserAsync(config.privacyUrl)} />
        <Row label="Terms and Conditions" onPress={() => WebBrowser.openBrowserAsync(config.termsUrl)} />
      </Group>

      <Group>
        <Row first label={leaving ? 'Logging out' : 'Log out'} tint={color.danger} onPress={logOut} />
      </Group>
    </ScrollView>
  );
}

const switchColors = { trackColor: { true: color.green, false: '#CFCAB0' }, ...(Platform.OS === 'web' && { activeThumbColor: color.white, thumbColor: color.white }) };

const styles = StyleSheet.create({
  plus: { position: 'absolute', left: 20, top: 16, width: 190, gap: 3 },
  plans: { position: 'absolute', left: 20, bottom: 14, minHeight: 44, borderRadius: 22, paddingHorizontal: 20 },
});
