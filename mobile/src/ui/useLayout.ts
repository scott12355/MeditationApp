import { Platform, useWindowDimensions } from 'react-native';
import { useSafeAreaFrame, useSafeAreaInsets } from 'react-native-safe-area-context';

import { arrange } from './arrange';

/** Where things go in the space this screen has right now. It changes as iPhone Duo opens and as an iPad window is resized. */
export function useLayout() {
  const frame = useSafeAreaFrame();
  const window = useWindowDimensions();
  // In the browser preview, only the tabs measure themselves.
  const { width, height } = frame.width ? frame : window;
  const safe = useSafeAreaInsets();
  // In a resized window, iPadOS puts its window buttons in the top left corner.
  const clear = useSafeAreaInsets({ cornerAdaptation: 'vertical' });
  const insets = { ...safe, top: Platform.OS === 'ios' && Platform.isPad ? Math.max(safe.top, clear.top) : safe.top };
  return { width, height, insets, ...arrange({ width, height, left: insets.left, right: insets.right }) };
}

/** Only the padding, for a style. */
export const sides = ({ paddingLeft, paddingRight }: { paddingLeft: number; paddingRight: number }) => ({ paddingLeft, paddingRight });
