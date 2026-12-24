import { AuthError, createCognito, NetworkError } from '../../api/cognito';
import { fakeCognito } from '../../api/__tests__/fakeCognito';
import { createSession } from '../session';

const memory = () => {
  const m = new Map<string, string>();
  return { get: async (k: string) => m.get(k) ?? null, set: async (k: string, v: string) => void m.set(k, v), remove: async (k: string) => void m.delete(k), size: () => m.size };
};
function setup() {
  const server = fakeCognito('eu-west-1_P', [{ sub: 's1', email: 'a@b.co', password: 'Abcdef1!', given_name: 'Ada', family_name: 'B', confirmed: true }]);
  const net = { down: false };
  const cognito = createCognito({ poolId: 'eu-west-1_P', clientId: 'c' }, (async (u: any, i: any) => { if (net.down) throw new TypeError('offline'); return server.fetch(u, i); }) as any);
  const storage = memory();
  let ended = 0;
  let now = Date.now();
  const make = () => createSession({ cognito, storage, onEnded: () => ended++, now: () => now });
  return { server, net, storage, make, ended: () => ended, later: (ms: number) => (now += ms) };
}
const HOUR = 3600_000;

test('stays signed in after a restart with no connection', async () => {
  const t = setup();
  await t.make().signIn('a@b.co', 'Abcdef1!');
  t.net.down = true;
  t.later(5 * HOUR);
  const again = t.make();
  expect(await again.restore()).toMatchObject({ sub: 's1', givenName: 'Ada' });
  await expect(again.token()).rejects.toBeInstanceOf(NetworkError);
  expect(t.ended()).toBe(0);
});

test('an expired token is renewed once, however many requests ask', async () => {
  const t = setup();
  const s = t.make();
  await s.signIn('a@b.co', 'Abcdef1!');
  t.later(2 * HOUR);
  const before = t.server.calls.length;
  const [a, b] = await Promise.all([s.token(), s.token()]);
  expect(a).toBe(b);
  expect(t.server.calls.length - before).toBe(1);
});

test('a token someone else already renewed is reused', async () => {
  const s = setup().make();
  await s.signIn('a@b.co', 'Abcdef1!');
  const stale = await s.token();
  const fresh = await s.refresh(stale);
  expect(await s.refresh(stale)).toBe(fresh);
});

test('when the sign-in is revoked, the person is signed out and nothing is left behind', async () => {
  const t = setup();
  const s = t.make();
  await s.signIn('a@b.co', 'Abcdef1!');
  t.server.revokeAll();
  t.later(2 * HOUR);
  await expect(s.token()).rejects.toBeInstanceOf(AuthError);
  expect(t.ended()).toBe(1);
  expect(t.storage.size()).toBe(0);
});

test('logging out works offline too', async () => {
  const t = setup();
  const s = t.make();
  await s.signIn('a@b.co', 'Abcdef1!');
  t.net.down = true;
  await s.signOut();
  expect(await t.make().restore()).toBeNull();
});
