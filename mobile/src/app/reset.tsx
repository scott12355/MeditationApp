import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { emailProblem, passwordOk } from '@/lib/validation';
import { useApp } from '@/state/app';
import { AuthScreen } from '@/ui/AuthScreen';
import { AccountEmail, Button, Field, Group, Problem } from '@/ui/kit';
import { PasswordRules } from '@/ui/PasswordRules';
import { useAttempt } from '@/ui/useAttempt';

export default function Reset() {
  const params = useLocalSearchParams<{ email?: string }>();
  const { cognito, signIn } = useApp();
  const [email, setEmail] = useState(params.email ?? '');
  const [sent, setSent] = useState(false);
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const { busy, problem, setProblem, attempt } = useAttempt();

  const send = () => {
    const wrong = emailProblem(email);
    if (wrong) return setProblem(wrong);
    attempt(async () => {
      await cognito.forgotPassword(email);
      setSent(true);
    });
  };
  const save = () => {
    const wrong = code.trim().length !== 6 ? 'Enter the 6-digit code from the email.' : passwordOk(password) ? null : 'Your password still needs the items listed above.';
    if (wrong) return setProblem(wrong);
    attempt(async () => {
      await cognito.resetPassword(email, code, password);
      await signIn(email, password).catch(() => router.replace('/sign-in'));
    });
  };

  return sent ? (
    <AuthScreen title="Choose a new password" message="If this address has an account, a 6-digit code is on its way to it.">
      <Group>
        <AccountEmail email={email.trim()} />
        <Field label="Code" value={code} onChangeText={setCode} keyboardType="number-pad" autoComplete="one-time-code" textContentType="oneTimeCode" maxLength={6} />
        <Field label="New password" value={password} onChangeText={setPassword} secureTextEntry autoComplete="new-password" textContentType="newPassword" />
      </Group>
      <PasswordRules password={password} />
      <Problem>{problem}</Problem>
      <Button label="Save and sign in" busy={busy} onPress={save} />
    </AuthScreen>
  ) : (
    <AuthScreen title="Reset your password" message="Enter your email and we’ll send you a code." mood={3}>
      <Group>
        <Field first label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" autoCorrect={false} keyboardType="email-address" autoComplete="email" textContentType="username" returnKeyType="send" onSubmitEditing={send} />
      </Group>
      <Problem>{problem}</Problem>
      <Button label="Send code" busy={busy} onPress={send} />
    </AuthScreen>
  );
}
