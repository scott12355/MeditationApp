import { router } from 'expo-router';
import { useRef, useState, type ComponentRef } from 'react';
import { View, type TextInput } from 'react-native';

import { emailProblem } from '@/lib/validation';
import { useApp } from '@/state/app';
import { rememberSignUp } from '@/state/pendingSignUp';
import { AuthScreen } from '@/ui/AuthScreen';
import { Button, Field, Group, Problem, TextButton } from '@/ui/kit';
import { useAttempt } from '@/ui/useAttempt';

export default function SignIn() {
  const { signIn, cognito, sessionEnded } = useApp();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const passwordField = useRef<ComponentRef<typeof TextInput>>(null);
  const { busy, problem, setProblem, attempt } = useAttempt();

  const submit = () => {
    const wrong = emailProblem(email) ?? (password ? null : 'Enter your password.');
    if (wrong) return setProblem(wrong);
    attempt(
      () => signIn(email, password),
      (e) => {
        if (e.code !== 'UserNotConfirmedException') return false;
        rememberSignUp(email.trim(), password);
        cognito.resendCode(email).catch(() => {});
        router.push({ pathname: '/verify', params: { email: email.trim() } });
        return true;
      },
    );
  };

  return (
    <AuthScreen tall back={false} title="Sign in to Lucen" message={sessionEnded ? 'Your sign-in has expired. Sign in again to carry on.' : undefined}>
      <Group>
        <Field first label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" autoCorrect={false} keyboardType="email-address" autoComplete="email" textContentType="username" returnKeyType="next" submitBehavior="submit" onSubmitEditing={() => passwordField.current?.focus()} />
        <Field ref={passwordField} label="Password" value={password} onChangeText={setPassword} secureTextEntry autoComplete="current-password" textContentType="password" returnKeyType="go" onSubmitEditing={submit} />
      </Group>
      <Problem>{problem}</Problem>
      <View>
        <Button label="Sign in" busy={busy} onPress={submit} />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingTop: 4 }}>
          <TextButton label="Create an account" onPress={() => router.push('/sign-up')} />
          <TextButton label="Forgot password?" onPress={() => router.push({ pathname: '/reset', params: { email: email.trim() } })} />
        </View>
      </View>
    </AuthScreen>
  );
}
