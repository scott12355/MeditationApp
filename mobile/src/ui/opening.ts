import * as SplashScreen from 'expo-splash-screen';

SplashScreen.preventAutoHideAsync();
SplashScreen.setOptions({ fade: true, duration: 300 });

let open = false;

/** The splash gives way to the first screen once that screen has been laid out and drawn. Any sooner and iOS shows white in between. */
export function openApp() {
  if (open) return;
  open = true;
  requestAnimationFrame(() => requestAnimationFrame(() => SplashScreen.hide()));
}
