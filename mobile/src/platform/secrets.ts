import * as SecureStore from 'expo-secure-store';

import type { SecretStorage } from '../state/session';

/** The keychain, readable while the phone is locked so a download can finish in the background. */
const options = { keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY };

export const secrets: SecretStorage = {
  get: (k) => SecureStore.getItemAsync(k, options),
  set: (k, v) => SecureStore.setItemAsync(k, v, options),
  remove: (k) => SecureStore.deleteItemAsync(k, options),
};
