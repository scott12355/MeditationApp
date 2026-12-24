import type { SecretStorage } from '../state/session';

/** Only for the browser preview. */
export const secrets: SecretStorage = {
  get: async (k) => localStorage.getItem(k),
  set: async (k, v) => localStorage.setItem(k, v),
  remove: async (k) => localStorage.removeItem(k),
};
