import { Quicksand_600SemiBold, Quicksand_700Bold, useFonts } from '@expo-google-fonts/quicksand';
import { Stack } from 'expo-router';
import { useEffect, type PropsWithChildren } from 'react';
import { Dimensions, View } from 'react-native';

import { useScreenCounts } from '@/platform/analytics';
import { AppProvider, useApp } from '@/state/app';
import { AudioProvider } from '@/state/audio';
import { DataProvider } from '@/state/data';
import { openApp } from '@/ui/opening';
import { opensFullScreen } from '@/ui/plansLayout';
import { color, display, moodOf } from '@/ui/theme';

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
    // The first screen does this itself. This is in case it never can.
    if (!show) return;
    const timer = setTimeout(openApp, 3000);
    return () => clearTimeout(timer);
  }, [show]);
  useScreenCounts(show);
  if (!show) return null;

  const signedIn = !!profile;
  const home = signedIn ? '(tabs)' : onboarded ? 'sign-in' : 'welcome';
  return (
    <SignedInData>
      <View style={{ flex: 1, backgroundColor: moodOf(4)!.sky }}>
        <Stack
          screenOptions={{
            headerShown: false,
            statusBarStyle: 'dark',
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
            <Stack.Screen name="breathing/[id]" options={{ statusBarStyle: 'light', presentation: 'fullScreenModal', gestureEnabled: false }} />
            <Stack.Screen name="plans" options={{ presentation: opensFullScreen(Dimensions.get('screen')) ? 'fullScreenModal' : 'modal' }} />
            <Stack.Screen name="stats" options={{ headerShown: true, title: 'Your practice', statusBarStyle: 'light', headerUserInterfaceStyle: 'dark', headerTintColor: color.white, headerStyle: { backgroundColor: color.night }, headerTitleStyle: { fontFamily: display.bold, color: color.white } }} />
            <Stack.Screen name="profile" options={{ headerShown: true, title: 'Profile and account' }} />
          </Stack.Protected>
          {/* Linked from sign-up as well as Settings, so it opens either way. */}
          <Stack.Screen name="data-use" options={{ headerShown: true, title: 'How your data is used' }} />
        </Stack>
      </View>
    </SignedInData>
  );
}
