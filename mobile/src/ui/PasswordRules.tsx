import { View } from 'react-native';

import { passwordRules } from '../lib/validation';
import { Icon } from './icons';
import { T } from './kit';
import { color } from './theme';

export function PasswordRules({ password }: { password: string }) {
  return (
    <View style={{ gap: 3, paddingHorizontal: 18, marginTop: -6 }}>
      {passwordRules(password).map((r) => (
        <View key={r.id} accessible accessibilityLabel={`${r.label}${r.met ? ', done' : ''}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Icon name="check" size={16} tint={r.met ? color.green : '#B9B492'} weight={3} />
          <T as="small" tint={r.met ? color.ink : color.mute}>
            {r.label}
          </T>
        </View>
      ))}
    </View>
  );
}
