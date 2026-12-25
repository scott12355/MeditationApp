import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { analytics } from '@/platform/analytics';
import { useApp } from '@/state/app';
import { signUpFor } from '@/state/pendingSignUp';
import { AuthScreen } from '@/ui/AuthScreen';
import { AccountEmail, Button, Field, Group, Problem, T, TextButton } from '@/ui/kit';
import { useAttempt } from '@/ui/useAttempt';

export default function Verify() {
  const { email } = useLocalSearchParams<{ email: string }>();
  const { cognito, signIn } = useApp();
  const [code, setCode] = useState('');
  const [sent, setSent] = useState(false);
  const { busy, problem, setProblem, attempt } = useAttempt();

  const submit = () => {
    if (code.trim().length !== 6) return setProblem('Enter the 6-digit code from the email.');
    const byHand = () => router.replace('/sign-in');
    attempt(
      async () => {
        await cognito.confirmSignUp(email, code);
        analytics.track('sign_up');
        const made = signUpFor(email);
        if (made) await signIn(email, made.password, made.aiAllowed).catch(byHand);
        else byHand();
      },
      // Cognito says this when the address is already confirmed.
      (e) => e.code === 'NotAuthorizedException' && (byHand(), true),
    );
  };

  return (
    <AuthScreen title="Check your email" message="We’ve sent a 6-digit code to this address.">
      <Group>
        <AccountEmail email={email} />
        <Field label="Code" value={code} onChangeText={setCode} keyboardType="number-pad" autoComplete="one-time-code" textContentType="oneTimeCode" maxLength={6} />
      </Group>
      <Problem>{problem}</Problem>
      <View>
        <Button label="Confirm email" busy={busy} onPress={submit} />
        <View style={{ alignItems: 'center' }}>
          {sent ? (
            <T as="small" style={{ paddingVertical: 12 }}>
              New code sent.
            </T>
          ) : (
            <TextButton label="Send a new code" disabled={busy} onPress={() => attempt(async () => (await cognito.resendCode(email), setSent(true)))} />
          )}
        </View>
      </View>
    </AuthScreen>
  );
}
