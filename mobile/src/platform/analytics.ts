import Constants from 'expo-constants';
import { useSegments } from 'expo-router';
import { useEffect, useRef } from 'react';
import { AppState, Dimensions, Platform } from 'react-native';

import { createAnalytics, screenPath } from '../api/umami';
import { config } from '../config';

const version = Constants.expoConfig?.version ?? '0';
const { width, height } = Dimensions.get('screen');

export const analytics = createAnalytics({
  umami: Platform.OS === 'ios' ? config.umami : null,
  // Umami reads the system from this, and ignores senders that don't look like a phone or a browser.
  userAgent: `Mozilla/5.0 (iPhone; CPU iPhone OS ${String(Platform.Version).replaceAll('.', '_')} like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Lucen/${version}`,
  screenSize: `${Math.round(width)}x${Math.round(height)}`,
  language: Intl.DateTimeFormat().resolvedOptions().locale,
  version,
});

/** Umami starts a new visit after this long away. */
const VISIT_GAP = 30 * 60_000;

/** Counts each screen as it opens, and the one in view when someone comes back after a while. */
export function useScreenCounts(ready: boolean) {
  const path = screenPath(useSegments());
  const left = useRef(0);
  useEffect(() => {
    if (!ready) return;
    analytics.screen(path);
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'background') left.current = Date.now();
      if (s !== 'active' || !left.current) return;
      if (Date.now() - left.current > VISIT_GAP) analytics.screen(path);
      left.current = 0;
    });
    return () => sub.remove();
  }, [ready, path]);
}
