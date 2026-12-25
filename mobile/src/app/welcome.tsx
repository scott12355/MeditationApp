import { useState } from 'react';
import { View } from 'react-native';

import { allowNotifications } from '@/platform/notifications';
import { useApp } from '@/state/app';
import { AuthScreen } from '@/ui/AuthScreen';
import { Button, Group, Row, TextButton } from '@/ui/kit';
import { TimePicker } from '@/ui/TimePicker';
import type { Mood } from '@/ui/theme';

const pages: { title: string; message: string; mood: Mood }[] = [
  { title: 'Welcome to Lucen', message: 'Lucen creates daily sessions personalised for you. They adapt to your mood and what you write each day.', mood: 3 },
  { title: 'Use Lucen like a diary', message: 'Share how you feel and what you’ve been up to before each session. Your meditation is made from it.', mood: 4 },
  { title: 'A nudge each day', message: 'Pick a time and Lucen will remind you to check in. You can change it in Settings.', mood: 5 },
];

/** Title, three lines, the reminder time, both buttons and the space between them. Every page keeps the tallest one's room, so the horizon stays put. */
const WORDS = 330;

export default function Welcome() {
  const { finishOnboarding, reminder, setReminder } = useApp();
  const [page, setPage] = useState(0);
  const last = page === pages.length - 1;

  const remind = async () => {
    if (await allowNotifications().catch(() => false)) setReminder({ ...reminder, on: true });
    finishOnboarding();
  };

  return (
    <AuthScreen {...pages[page]} tall words={WORDS} back={false}>
      {last && (
        <Group>
          <Row first label="Remind me at">
            <TimePicker hour={reminder.hour} minute={reminder.minute} onChange={(hour, minute) => setReminder({ ...reminder, hour, minute })} />
          </Row>
        </Group>
      )}
      <View style={{ flex: 1 }} />
      <View style={{ alignItems: 'stretch' }}>
        <Button label={last ? 'Turn on reminder' : 'Next'} onPress={last ? remind : () => setPage(page + 1)} />
        <View style={{ alignItems: 'center', minHeight: 44 }}>{last && <TextButton label="Not now" onPress={finishOnboarding} />}</View>
      </View>
    </AuthScreen>
  );
}
