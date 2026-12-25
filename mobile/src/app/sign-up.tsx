import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useState } from 'react';

import { config } from '@/config';
import { emailProblem, passwordOk } from '@/lib/validation';
import { useApp } from '@/state/app';
import { rememberSignUp } from '@/state/pendingSignUp';
import { AuthScreen } from '@/ui/AuthScreen';
import { DataTick } from '@/ui/DataTick';
import { Button, Field, Group, Problem, T } from '@/ui/kit';
import { PasswordRules } from '@/ui/PasswordRules';
import { color } from '@/ui/theme';
import { useAttempt } from '@/ui/useAttempt';

export default function SignUp() {
  const { cognito } = useApp();
  const [givenName, setGivenName] = useState('');
  const [familyName, setFamilyName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [accepted, setAccepted] = useState(false);
  const { busy, problem, setProblem, attempt } = useAttempt();

  const submit = () => {
    const wrong =
      (!givenName.trim() && 'Enter your first name.') || (!familyName.trim() && 'Enter your last name.') || emailProblem(email) || (!passwordOk(password) && 'Your password still needs the items listed above.') || (!accepted && 'Tick the box to accept how your data is used.');
    if (wrong) return setProblem(wrong);
    attempt(async () => {
      await cognito.signUp({ givenName, familyName, email, password });
      rememberSignUp(email.trim(), password, accepted);
      router.push({ pathname: '/verify', params: { email: email.trim() } });
    });
  };
  const link = (label: string, url: string) => (
    <T as="small" bold tint={color.green} accessibilityRole="link" onPress={() => WebBrowser.openBrowserAsync(url)}>
      {label}
    </T>
  );

  return (
    <AuthScreen title="Create your account">
      <Group>
        <Field first label="First name" value={givenName} onChangeText={setGivenName} autoComplete="given-name" textContentType="givenName" autoCapitalize="words" />
        <Field label="Last name" value={familyName} onChangeText={setFamilyName} autoComplete="family-name" textContentType="familyName" autoCapitalize="words" />
        <Field label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" autoCorrect={false} keyboardType="email-address" autoComplete="email" textContentType="username" />
        <Field
          label="Password" value={password} onChangeText={setPassword} secureTextEntry autoComplete="new-password" textContentType="newPassword"
          passwordRules="minlength: 8; required: lower; required: upper; required: digit; required: [!?@#$%&*-];"
        />
      </Group>
      <PasswordRules password={password} />
      <DataTick on={accepted} onChange={(on) => (setProblem(null), setAccepted(on))} />
      <Problem>{problem}</Problem>
      <Button label="Create account" busy={busy} onPress={submit} />
      <T as="small" center tint={color.mute}>
        By creating an account you agree to the {link('Terms and Conditions', config.termsUrl)} and {link('Privacy Policy', config.privacyUrl)}.
      </T>
    </AuthScreen>
  );
}
