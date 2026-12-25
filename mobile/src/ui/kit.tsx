import { createContext, use, type PropsWithChildren, type ReactNode, type ComponentRef, type Ref } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View, type PressableProps, type StyleProp, type TextInputProps, type TextProps, type TextStyle, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';

import { Icon } from './icons';
import { color, display } from './theme';

const type = StyleSheet.create({
  title: { fontFamily: display.bold, fontSize: 34, lineHeight: 38, letterSpacing: -0.6 },
  heading: { fontFamily: display.bold, fontSize: 22, lineHeight: 27 },
  label: { fontFamily: display.bold, fontSize: 18, lineHeight: 23 },
  body: { fontSize: 17, lineHeight: 24 },
  small: { fontSize: 15, lineHeight: 20 },
  tiny: { fontSize: 13, lineHeight: 17 },
});

export function T({ as = 'body', tint = color.ink, bold, center, style, ...rest }: TextProps & { as?: keyof typeof type; tint?: string; bold?: boolean; center?: boolean }) {
  const heading = as === 'title' || as === 'heading';
  return (
    <Text
      accessibilityRole={heading ? 'header' : undefined}
      maxFontSizeMultiplier={heading ? 1.3 : 1.6}
      style={[type[as], { color: tint }, bold && { fontWeight: '600' }, center && { textAlign: 'center' }, style]}
      {...rest}
    />
  );
}

/** The green and red read well on cream. Straight on the sky they need to be darker. */
export const onCream = { link: color.green, problem: color.danger };
export const onSky = { link: color.ink, problem: '#8A1812' };
export const Tints = createContext(onCream);

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

type ButtonProps = { label: string; onPress: () => void; kind?: 'main' | 'sun' | 'soft'; busy?: boolean; disabled?: boolean; icon?: ReactNode; style?: StyleProp<ViewStyle> };

export function Button({ label, onPress, kind = 'main', busy, disabled, icon, style }: ButtonProps) {
  const [bg, fg] = { main: [color.green, color.white], sun: [color.sun, color.ink], soft: [color.paper, color.ink] }[kind];
  const down = useSharedValue(0);
  const press = useAnimatedStyle(() => ({ opacity: disabled ? 0.45 : 1 - 0.14 * down.value, transform: [{ scale: 1 - 0.03 * down.value }] }));
  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled, busy: !!busy }}
      disabled={disabled || busy}
      onPress={onPress}
      onPressIn={() => (down.value = withTiming(1, { duration: 90 }))}
      onPressOut={() => (down.value = withSpring(0, { mass: 1, stiffness: 320, damping: 16 }))}
      style={[styles.button, { backgroundColor: bg }, style, press]}
    >
      {busy ? <ActivityIndicator color={fg} /> : icon}
      <T as="label" tint={fg} numberOfLines={1} maxFontSizeMultiplier={1.3}>
        {label}
      </T>
    </AnimatedPressable>
  );
}

export function TextButton({ label, onPress, tint, disabled, style }: { label: string; onPress: () => void; tint?: string; disabled?: boolean; style?: StyleProp<TextStyle> }) {
  const { link } = use(Tints);
  return (
    <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress} hitSlop={6} style={({ pressed }) => [styles.textButton, { opacity: disabled ? 0.45 : pressed ? 0.5 : 1 }]}>
      <T as="small" bold tint={tint ?? link} style={style}>
        {label}
      </T>
    </Pressable>
  );
}

/** Browsers draw their own focus box. The preview doesn't need it, and iPhones ignore this. */
export const noOutline = { outlineStyle: 'none' } as unknown as TextStyle;

export function RoundButton({ label, children, style, ...rest }: PressableProps & { label: string; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} style={({ pressed }) => [styles.round, style, pressed && { opacity: 0.6 }]} {...rest}>
      {children}
    </Pressable>
  );
}

/** A grouped list, like the ones in Apple's Settings. */
export function Group({ children, style }: PropsWithChildren<{ style?: StyleProp<ViewStyle> }>) {
  return <View style={[styles.group, style]}>{children}</View>;
}

export function Row({ label, value, first, onPress, tint = color.ink, children }: { label: string; value?: string; first?: boolean; onPress?: () => void; tint?: string; children?: ReactNode }) {
  const inner = (
    <>
      <T tint={tint} style={{ flexShrink: 1 }}>
        {label}
      </T>
      {children ?? (
        <View style={styles.rowEnd}>
          {value ? (
            <T tint={color.mute} numberOfLines={1} style={{ flexShrink: 1 }}>
              {value}
            </T>
          ) : null}
          {onPress && tint === color.ink ? <Icon name="forward" size={17} tint={color.mute} /> : null}
        </View>
      )}
    </>
  );
  const style = [styles.row, !first && styles.rowRule];
  return onPress ? (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [style, pressed && { opacity: 0.5 }]}>
      {inner}
    </Pressable>
  ) : (
    <View style={style}>{inner}</View>
  );
}

/** One line of a grouped form. */
export function Field({ label, first, ...rest }: TextInputProps & { label: string; first?: boolean; ref?: Ref<ComponentRef<typeof TextInput>> }) {
  return <TextInput accessibilityLabel={label} placeholder={label} placeholderTextColor="#6B7060" style={[styles.field, noOutline, !first && styles.rowRule]} {...rest} />;
}

/** Shows whose account a code or new password is for. Without it, iOS saves the password under the code instead of the email address. */
export function AccountEmail({ email }: { email: string }) {
  return <Field first label="Email" value={email} editable={false} autoComplete="email" textContentType="username" style={[styles.field, { color: color.mute }]} />;
}

export function Problem({ children }: { children: string | null }) {
  const { problem } = use(Tints);
  return children ? (
    <T as="small" tint={problem} accessibilityLiveRegion="polite" accessibilityRole="alert">
      {children}
    </T>
  ) : null;
}

const styles = StyleSheet.create({
  button: { minHeight: 54, borderRadius: 27, paddingHorizontal: 24, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  textButton: { minHeight: 44, justifyContent: 'center' },
  round: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  group: { paddingHorizontal: 18, borderRadius: 26, backgroundColor: color.paper, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, minHeight: 52, paddingVertical: 6 },
  rowEnd: { flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 1 },
  rowRule: { borderTopWidth: 1, borderTopColor: '#E4DFC4' },
  field: { minHeight: 54, fontSize: 17, color: color.ink },
});
