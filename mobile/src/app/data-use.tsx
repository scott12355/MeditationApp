import * as WebBrowser from 'expo-web-browser';
import { ScrollView, View } from 'react-native';

import { config } from '@/config';
import { Group, Row, T } from '@/ui/kit';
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
    text: 'You can turn off meditations written by AI in Settings. Your diary and breathing exercises still work without them. Your answer about AI, and when you gave it, is saved in your account, so it follows you to a new phone. You can also delete your account, and everything in it, from Profile and account.',
  },
];

export default function DataUse() {
  const { insets, column } = useLayout();
  return (
    <ScrollView contentContainerStyle={{ ...sides(column), paddingTop: 20, gap: 22, paddingBottom: insets.bottom + 20 }}>
      {PARTS.map((p) => (
        <View key={p.title} style={{ gap: 4 }}>
          <T as="heading">{p.title}</T>
          <T>{p.text}</T>
        </View>
      ))}
      <Group>
        <Row first label="Read the full Privacy Policy" onPress={() => WebBrowser.openBrowserAsync(config.privacyUrl)} />
      </Group>
    </ScrollView>
  );
}
