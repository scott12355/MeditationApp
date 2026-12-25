import { useState, type PropsWithChildren } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { color, moods } from './theme';

/** Two hills with the sun coming up between them, behind anything to do with Lucen+. `sun` moves it off its usual place. */
export function PlusScene({ height, scale: k = 1, sun, children, style }: PropsWithChildren<{ height: number; scale?: number; sun?: { x: number; y?: number; r?: number }; style?: StyleProp<ViewStyle> }>) {
  const [w, setW] = useState(350);
  const y = height - 96 * k;
  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={[{ height, overflow: 'hidden', backgroundColor: moods[3].sky }, style]}>
      <Svg width={w} height={height} style={StyleSheet.absoluteFill}>
        <Circle cx={sun?.x ?? w * 0.766} cy={sun?.y ?? y + 4 * k} r={sun?.r ?? 60 * k} fill={color.sun} />
        <Path d={`M0 ${y + 62 * k}C${w * 0.34} ${y + 62 * k} ${w * 0.57} ${y + 8 * k} ${w} ${y + 12 * k}V${height}H0Z`} fill={color.hill} />
        <Path d={`M0 ${y + 34 * k}C${w * 0.31} ${y + 24 * k} ${w * 0.63} ${y + 46 * k} ${w} ${y + 60 * k}V${height}H0Z`} fill={color.land} />
      </Svg>
      {children}
    </View>
  );
}
