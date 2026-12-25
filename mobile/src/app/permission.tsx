import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useState } from 'react';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { config } from '@/config';
import { useApp } from '@/state/app';
import { AuthScreen } from '@/ui/AuthScreen';
import { Button, Problem, T, TextButton } from '@/ui/kit';

/** Asks before anyone's moods and notes go to another company's AI. Closing it any other way than agreeing is a no. */
export default function Permission() {
  return (
    <SafeAreaProvider>
      <Ask />
    </SafeAreaProvider>
  );
}

function Ask() {
  const { setAiAllowed } = useApp();
  const [problem, setProblem] = useState<string | null>(null);
  const { name, about } = config.writer;

  const agree = async () => {
    try {
      await setAiAllowed(true);
      router.back();
    } catch {
      setProblem('Your answer couldn’t be saved. Try again.');
    }
  };

  return (
    <AuthScreen title="Your meditations are written by AI" back={false}>
      <T>
        To make one, Lucen sends your moods and diary notes from the past week to {name}, {about}. They go with an account ID, but not your name or email address.
      </T>
      <T>Without this, your diary and breathing exercises still work. You can change your answer in Settings.</T>
      <View style={{ flex: 1 }} />
      <Problem>{problem}</Problem>
      <View>
        <Button label="Agree and continue" onPress={agree} />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <TextButton label="Not now" onPress={() => router.back()} />
          <TextButton label="Privacy Policy" onPress={() => WebBrowser.openBrowserAsync(config.privacyUrl)} />
        </View>
      </View>
    </AuthScreen>
  );
}
