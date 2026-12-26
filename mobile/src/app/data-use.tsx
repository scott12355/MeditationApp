import * as WebBrowser from 'expo-web-browser';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';

import { config } from '@/config';
import { useApp } from '@/state/app';
import { Group, Problem, Row, T } from '@/ui/kit';
import { color } from '@/ui/theme';
import { sides, useLayout } from '@/ui/useLayout';

const { name, about, promise } = config.writer;

/** People accept this page with the tick box, so keep it true. The privacy policy on the website has to agree with it. */
const PARTS = [
  {
    title: 'Your diary',
    text: 'Your moods, notes, breathing sessions and meditations are saved on this device and in your Lucen account, so they’re still there if you change phone. Accounts are kept with Amazon Web Services in Ireland.',
  },
  {
    title: 'Meditations written by AI',
    text: `When you ask for a meditation, your moods and notes from the past week go to ${name}, ${about}. So do short themes from your last seven meditations, such as “a misty forest at dawn”, so the new one is different. Lucen doesn’t send it your name, email address or account ID. ${promise}`,
  },
  {
    title: 'Lucen+',
    text: 'Apple takes the payment, and Lucen never sees your card. When you ask for a meditation, the app sends Lucen Apple’s proof of purchase. Lucen checks it and doesn’t keep it.',
  },
  {
    title: 'How Lucen is used',
    text: 'Lucen counts which screens and exercises get used. Your moods, notes and account are never included, and you can turn this off in Settings.',
  },
  {
    title: 'Your choices',
    text: 'You can stop your notes going to AI on this page once you’re signed in. Your diary and breathing exercises still work without it, and so do the meditations you’ve already made. Your answer about AI, and when you gave it, is saved in your account, so it follows you to a new phone. You can also delete your account, and everything in it, from Profile and account.',
  },
];

export default function DataUse() {
  const { insets, column } = useLayout();
  const { profile } = useApp();
  return (
    <ScrollView contentContainerStyle={{ ...sides(column), paddingTop: 20, gap: 22, paddingBottom: insets.bottom + 20 }}>
      {PARTS.map((p) => (
        <View key={p.title} style={{ gap: 4 }}>
          <T as="heading">{p.title}</T>
          <T>{p.text}</T>
        </View>
      ))}
      {profile ? <AiChoice /> : null}
      <Group>
        <Row first label="Read the full Privacy Policy" onPress={() => WebBrowser.openBrowserAsync(config.privacyUrl)} />
      </Group>
    </ScrollView>
  );
}

/** Takes back the yes given with the tick box, or gives it again. Someone signing up answers with the box instead. */
function AiChoice() {
  const { aiAllowed, setAiAllowed } = useApp();
  const [problem, setProblem] = useState<string | null>(null);
  const change = () => {
    setProblem(null);
    setAiAllowed(!aiAllowed).catch(() => setProblem('Your answer couldn’t be saved. Try again.'));
  };
  return (
    <View style={{ gap: 8 }}>
      <Group>
        <Row first label={aiAllowed ? 'Stop sending my notes to AI' : 'Allow my notes to go to AI'} tint={aiAllowed ? color.danger : color.green} onPress={change} />
      </Group>
      <T as="small" tint={color.mute} accessibilityLiveRegion="polite" style={{ paddingHorizontal: 18 }}>
        {aiAllowed ? 'You won’t be able to make new meditations until you allow it again.' : 'Your notes aren’t being sent to AI. You can’t make new meditations until you allow it.'}
      </T>
      <Problem>{problem}</Problem>
    </View>
  );
}
