import { useIsFocused } from 'expo-router';
import { useEffect } from 'react';
import { cancelAnimation, Easing, useDerivedValue, useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

import { BREATH_SECONDS, breathLevel, glowLevel } from './motion';

/**
 * Seconds that count from 0 to `length` and start again, for as long as `on`. Runs on the UI thread, and rests while
 * another tab is showing. `restart` starts the count again when it changes. Stays at 0 with Reduce Motion on.
 */
export function useClock(on: boolean, length: number, restart?: unknown) {
  const still = useReducedMotion();
  const focused = useIsFocused();
  const seconds = useSharedValue(0);
  const running = on && focused && !still;
  useEffect(() => {
    if (!running) return;
    seconds.value = 0;
    seconds.value = withRepeat(withTiming(length, { duration: length * 1000, easing: Easing.linear }), -1);
    return () => cancelAnimation(seconds);
  }, [running, length, restart, seconds]);
  return seconds;
}

/** A slow breath that eases in when `on` and settles when it stops. `amount` is how far it has eased in, `level` how full the lungs are, and `glow` the same a moment later. */
export function useBreath(on: boolean) {
  const still = useReducedMotion();
  const seconds = useClock(on, BREATH_SECONDS);
  const amount = useSharedValue(0);
  useEffect(() => {
    amount.value = withTiming(on && !still ? 1 : 0, { duration: on ? 1200 : 1800, easing: Easing.inOut(Easing.cubic) });
  }, [amount, on, still]);
  const level = useDerivedValue(() => amount.value * breathLevel(seconds.value));
  const glow = useDerivedValue(() => amount.value * glowLevel(seconds.value));
  return { seconds, amount, level, glow };
}
