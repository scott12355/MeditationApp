import { useWindowDimensions } from 'react-native';
import { useSafeAreaFrame, useSafeAreaInsets } from 'react-native-safe-area-context';

import { arrange } from './arrange';

/** Where things go in the space this screen has right now. It changes as iPhone Duo opens and as an iPad window is resized. */
export function useLayout() {
  const frame = useSafeAreaFrame();
  const window = useWindowDimensions();
  // In the browser preview, only the tabs measure themselves.
  const { width, height } = frame.width ? frame : window;
  const insets = useSafeAreaInsets();
  return { width, height, insets, ...arrange({ width, height, left: insets.left, right: insets.right }) };
}

/** Only the padding, for a style. */
export const sides = ({ paddingLeft, paddingRight }: { paddingLeft: number; paddingRight: number }) => ({ paddingLeft, paddingRight });
