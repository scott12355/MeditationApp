import { AuthError, createCognito, NetworkError } from '../cognito';
import { fakeCognito, type FakeUser } from './fakeCognito';

const user = (o: Partial<FakeUser> = {}): FakeUser => ({ sub: 'sub-1', email: 'ada@example.com', password: 'Abcdef1!', given_name: 'Ada', family_name: 'Byron', confirmed: true, ...o });
const make = (users = [user()]) => {
  const server = fakeCognito('eu-west-1_Pool1', users);
  return { server, api: createCognito({ poolId: 'eu-west-1_Pool1', clientId: 'client' }, server.fetch) };
};
const failure = async (p: Promise<unknown>) => p.then(() => null, (e) => e);

test('signs in with a proof, never sending the password', async () => {
  const { server, api } = make();
  const s = await api.signIn(' ada@example.com ', 'Abcdef1!');
  expect(s.profile).toEqual({ sub: 'sub-1', email: 'ada@example.com', givenName: 'Ada', familyName: 'Byron' });
  expect(s.tokens.access).toMatch(/^access-sub-1/);
  expect(JSON.stringify(server.calls)).not.toContain('Abcdef1!');
});

test('signs in reliably across many random values', async () => {
  const { api } = make();
  for (let i = 0; i < 12; i++) await expect(api.signIn('ada@example.com', 'Abcdef1!')).resolves.toBeTruthy();
});

test('wrong password reads plainly', async () => {
  const e = await failure(make().api.signIn('ada@example.com', 'nope'));
  expect(e).toBeInstanceOf(AuthError);
  expect(e).toMatchObject({ code: 'NotAuthorizedException', message: 'That email and password don’t match.' });
});

test('an unverified account is told apart so the app can ask for the code', async () => {
  expect(await failure(make([user({ confirmed: false })]).api.signIn('ada@example.com', 'Abcdef1!'))).toMatchObject({ code: 'UserNotConfirmedException' });
});

test('sign up, confirm, then sign in', async () => {
  const { api } = make([]);
  await api.signUp({ email: 'new@example.com', password: 'Abcdef1!', givenName: 'New', familyName: 'Person' });
  expect(await failure(api.confirmSignUp('new@example.com', '000000'))).toMatchObject({ message: 'That code isn’t right. Check the email and try again.' });
  await api.confirmSignUp('new@example.com', '123456');
  expect((await api.signIn('new@example.com', 'Abcdef1!')).profile.givenName).toBe('New');
});

test('an existing email points to signing in', async () => {
  expect(await failure(make().api.signUp({ email: 'ada@example.com', password: 'Abcdef1!', givenName: 'A', familyName: 'B' }))).toMatchObject({
    message: 'An account with this email already exists. Sign in instead.',
  });
});

test('refresh gives a new access token, and a refused one is an auth error', async () => {
  const { api, server } = make();
  const { tokens } = await api.signIn('ada@example.com', 'Abcdef1!');
  expect((await api.refresh(tokens.refresh)).access).not.toBe(tokens.access);
  server.revokeAll();
  expect(await failure(api.refresh(tokens.refresh))).toBeInstanceOf(AuthError);
});

test('no connection and server trouble are network errors, not rejections', async () => {
  const offline = createCognito({ poolId: 'eu-west-1_P', clientId: 'c' }, (async () => { throw new TypeError('Network request failed'); }) as any);
  expect(await failure(offline.refresh('r'))).toBeInstanceOf(NetworkError);
  const down = createCognito({ poolId: 'eu-west-1_P', clientId: 'c' }, (async () => new Response('<html>', { status: 503 })) as any);
  expect(await failure(down.refresh('r'))).toBeInstanceOf(NetworkError);
});
