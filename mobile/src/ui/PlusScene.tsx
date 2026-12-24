import { useState, type PropsWithChildren } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { color, moods } from './theme';

/** Two hills with the sun coming up between them, behind anything to do with Lucen+. */
export function PlusScene({ height, children, style }: PropsWithChildren<{ height: number; style?: StyleProp<ViewStyle> }>) {
  const [w, setW] = useState(350);
  const y = height - 96;
  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={[{ height, overflow: 'hidden', backgroundColor: moods[3].sky }, style]}>
      <Svg width={w} height={height} style={StyleSheet.absoluteFill}>
        <Circle cx={w * 0.766} cy={y + 4} r={60} fill={color.sun} />
        <Path d={`M0 ${y + 62}C${w * 0.34} ${y + 62} ${w * 0.57} ${y + 8} ${w} ${y + 12}V${height}H0Z`} fill={color.hill} />
        <Path d={`M0 ${y + 34}C${w * 0.31} ${y + 24} ${w * 0.63} ${y + 46} ${w} ${y + 60}V${height}H0Z`} fill={color.land} />
      </Svg>
      {children}
    </View>
  );
}
