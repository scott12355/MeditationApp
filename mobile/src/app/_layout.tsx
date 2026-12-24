import { Quicksand_600SemiBold, Quicksand_700Bold, useFonts } from '@expo-google-fonts/quicksand';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, type PropsWithChildren } from 'react';

import { AppProvider, useApp } from '@/state/app';
import { AudioProvider } from '@/state/audio';
import { DataProvider } from '@/state/data';
import { color, display } from '@/ui/theme';

SplashScreen.preventAutoHideAsync();

export default function Root() {
  return (
    <AppProvider>
      <Screens />
    </AppProvider>
  );
}

/** Someone's data only exists while they are signed in, and starts afresh for the next person. */
function SignedInData({ children }: PropsWithChildren) {
  const { profile } = useApp();
  if (!profile) return children;
  return (
    <DataProvider key={profile.sub}>
      <AudioProvider>{children}</AudioProvider>
    </DataProvider>
  );
}

function Screens() {
  const { ready, profile, onboarded } = useApp();
  const [fonts, fontError] = useFonts({ Quicksand_600SemiBold, Quicksand_700Bold });
  const show = ready && (fonts || !!fontError);

  useEffect(() => {
    if (show) SplashScreen.hide();
  }, [show]);
  if (!show) return null;

  const signedIn = !!profile;
  const home = signedIn ? '(tabs)' : onboarded ? 'sign-in' : 'welcome';
  return (
    <SignedInData>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: color.cream },
          headerTintColor: color.green,
          headerShadowVisible: false,
          headerStyle: { backgroundColor: color.cream },
          headerTitleStyle: { fontFamily: display.bold, color: color.ink },
          headerBackButtonDisplayMode: 'minimal',
        }}
      >
        <Stack.Protected guard={!signedIn && !onboarded} redirectTo={home}>
          <Stack.Screen name="welcome" />
        </Stack.Protected>
        <Stack.Protected guard={!signedIn && onboarded} redirectTo={home}>
          <Stack.Screen name="sign-in" options={{ animationTypeForReplace: 'pop' }} />
          <Stack.Screen name="sign-up" />
          <Stack.Screen name="verify" />
          <Stack.Screen name="reset" />
        </Stack.Protected>
        <Stack.Protected guard={signedIn} redirectTo={home}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="player" options={{ presentation: 'fullScreenModal' }} />
          <Stack.Screen name="breathing/[id]" options={{ presentation: 'fullScreenModal', gestureEnabled: false }} />
          <Stack.Screen name="plans" options={{ presentation: 'modal' }} />
          <Stack.Screen
            name="sound"
            options={{ presentation: 'formSheet', sheetAllowedDetents: 'fitToContents', sheetGrabberVisible: true, sheetCornerRadius: 30 }}
          />
          <Stack.Screen name="stats" options={{ headerShown: true, title: 'Your practice' }} />
          <Stack.Screen name="profile" options={{ headerShown: true, title: 'Profile and account' }} />
        </Stack.Protected>
      </Stack>
    </SignedInData>
  );
}
