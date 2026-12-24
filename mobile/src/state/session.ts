import { AuthError, type Cognito, type Profile, type Tokens } from '../api/cognito';

export type SecretStorage = {
  get(key: string): Promise<string | null>;
  set(key: string, value: string): Promise<void>;
  remove(key: string): Promise<void>;
};

// Kept apart because the keychain prefers small values.
const KEYS = { access: 'lucen.access', refresh: 'lucen.refresh', profile: 'lucen.profile' };
const MARGIN = 60_000;

/** Holds who is signed in. Only a refusal from the sign-in service ends a session, never a lost connection. */
export function createSession(o: { cognito: Cognito; storage: SecretStorage; onEnded: () => void; now?: () => number }) {
  const now = o.now ?? Date.now;
  let tokens: Tokens | null = null;
  let renewing: Promise<string> | null = null;

  async function save(t: Tokens) {
    tokens = t;
    await o.storage.set(KEYS.access, JSON.stringify({ access: t.access, expiresAt: t.expiresAt }));
    await o.storage.set(KEYS.refresh, t.refresh);
  }
  async function clear() {
    tokens = null;
    await Promise.all(Object.values(KEYS).map((k) => o.storage.remove(k)));
  }

  async function renew(refreshToken: string) {
    try {
      const next = await o.cognito.refresh(refreshToken);
      if (tokens?.refresh !== refreshToken) throw new AuthError('SignedOut', 'Sign in again to carry on.');
      await save(next);
      return next.access;
    } catch (e) {
      if (e instanceof AuthError && e.code === 'NotAuthorizedException') {
        await clear();
        o.onEnded();
      }
      throw e;
    }
  }

  function refresh(stale: string): Promise<string> {
    if (!tokens) return Promise.reject(new AuthError('SignedOut', 'Sign in again to carry on.'));
    if (tokens.access !== stale) return Promise.resolve(tokens.access);
    renewing ??= renew(tokens.refresh).finally(() => (renewing = null));
    return renewing;
  }

  return {
    async restore(): Promise<Profile | null> {
      const [access, refreshToken, profile] = await Promise.all([KEYS.access, KEYS.refresh, KEYS.profile].map((k) => o.storage.get(k)));
      if (!access || !refreshToken || !profile) return null;
      tokens = { ...JSON.parse(access), refresh: refreshToken };
      return JSON.parse(profile);
    },
    async signIn(email: string, password: string): Promise<Profile> {
      const r = await o.cognito.signIn(email, password);
      await save(r.tokens);
      await o.storage.set(KEYS.profile, JSON.stringify(r.profile));
      return r.profile;
    },
    async token() {
      if (!tokens) throw new AuthError('SignedOut', 'Sign in again to carry on.');
      return tokens.expiresAt - MARGIN > now() ? tokens.access : refresh(tokens.access);
    },
    refresh,
    async signOut() {
      const access = tokens?.access;
      await clear();
      if (access) await o.cognito.signOut(access).catch(() => {});
    },
  };
}

export type Session = ReturnType<typeof createSession>;
