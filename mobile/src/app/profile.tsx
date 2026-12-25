import { useState } from 'react';
import { ScrollView } from 'react-native';

import { useApp, useProfile } from '@/state/app';
import { confirm } from '@/ui/confirm';
import { Group, Problem, Row, T } from '@/ui/kit';
import { color } from '@/ui/theme';
import { sides, useLayout } from '@/ui/useLayout';

export default function Profile() {
  const { deleteAccount, premium } = useApp();
  const p = useProfile();
  const { insets, column } = useLayout();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const remove = async () => {
    if (busy) return;
    if (!(await confirm('Delete your account?', 'Your diary, meditations and breathing history will be removed. This can’t be undone.', 'Continue'))) return;
    if (!(await confirm('Are you sure?', 'This permanently deletes your Lucen account.', 'Delete account'))) return;
    setBusy(true);
    setProblem(null);
    try {
      await deleteAccount();
    } catch (e: any) {
      setProblem(`Your account wasn’t deleted. ${e.message}`);
      setBusy(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={{ ...sides(column), paddingTop: 20, gap: 16, paddingBottom: insets.bottom + 20 }}>
      <Group>
        <Row first label="Name" value={`${p.givenName} ${p.familyName}`.trim()} />
        <Row label="Email" value={p.email} />
        <Row label="Plan" value={premium ? 'Lucen+' : 'Free'} />
      </Group>
      <Group>
        <Row first label={busy ? 'Deleting your account' : 'Delete account'} tint={color.danger} onPress={remove} />
      </Group>
      <Problem>{problem}</Problem>
      {premium && (
        <T as="small" tint={color.mute} style={{ paddingHorizontal: 18 }}>
          Deleting your account doesn’t cancel a subscription. Cancel it from Manage subscription in Settings.
        </T>
      )}
    </ScrollView>
  );
}
