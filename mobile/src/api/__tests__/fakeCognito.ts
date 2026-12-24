/** A small stand-in for a Cognito user pool that really checks the SRP proof, so sign-in is tested end to end. */
import { createHash, createHmac, randomBytes } from 'crypto';

const N = BigInt(
  '0xFFFFFFFFFFFFFFFFC90FDAA22168C234C4C6628B80DC1CD129024E088A67CC74020BBEA63B139B22514A08798E3404DDEF9519B3CD3A431B302B0A6DF25F14374FE1356D6D51C245E485B576625E7EC6F44C42E9A637ED6B0BFF5CB6F406B7EDEE386BFB5A899FA5AE9F24117C4B1FE649286651ECE45B3DC2007CB8A163BF0598DA48361C55D39A69163FA8FD24CF5F83655D23DCA3AD961C62F356208552BB9ED529077096966D670C354E4ABC9804F1746C08CA18217C32905E462E36CE3BE39E772C180E86039B2783A2EC07A28FB5C55DF06F4C52C9DE2BCBF6955817183995497CEA956AE515D2261898FA051015728E5A8AAAC42DAD33170D04507A33A85521ABDF1CBA64ECFB850458DBEF0A8AEA71575D060C7DB3970F85A6E1E4C7ABF5AE8CDB0933D71E8C94E04A25619DCEE3D2261AD2EE6BF12FFA06D98A0864D87602733EC86A64521F2B18177B200CBBE117577A615D6C770988C0BAD946E208E24FA074E5AB3143DB5BFCE0FD108E4B82D120A93AD2CAFFFFFFFFFFFFFFFF',
);
const g = 2n;
const pow = (b: bigint, e: bigint) => {
  let r = 1n;
  for (b %= N; e > 0n; e >>= 1n, b = (b * b) % N) if (e & 1n) r = (r * b) % N;
  return r;
};
const pad = (n: bigint) => {
  let h = n.toString(16);
  if (h.length % 2) h = '0' + h;
  return Buffer.from(/^[89a-f]/.test(h) ? '00' + h : h, 'hex');
};
const sha = (...p: Buffer[]) => createHash('sha256').update(Buffer.concat(p)).digest();
const big = (b: Buffer) => BigInt('0x' + b.toString('hex'));
const k = big(sha(pad(N), pad(g)));

export type FakeUser = { sub: string; password: string; email: string; given_name: string; family_name: string; confirmed: boolean };

export function fakeCognito(poolId: string, users: FakeUser[]) {
  const pool = poolId.split('_')[1];
  const pending = new Map<string, { A: bigint; b: bigint; B: bigint; salt: bigint; user: FakeUser }>();
  const refreshTokens = new Map<string, string>();
  const calls: { op: string; body: any }[] = [];
  let issued = 0;

  const err = (type: string, message = type) => ({ status: 400, json: { __type: type, message } });
  const tokens = (u: FakeUser, withRefresh = true) => {
    const refresh = `refresh-${u.sub}-${++issued}`;
    if (withRefresh) refreshTokens.set(refresh, u.sub);
    return { AuthenticationResult: { AccessToken: `access-${u.sub}-${issued}`, IdToken: 'id', ExpiresIn: 3600, ...(withRefresh && { RefreshToken: refresh }) } };
  };
  const verifier = (u: FakeUser, salt: bigint) => pow(g, big(sha(pad(salt), sha(Buffer.from(`${pool}${u.sub}:${u.password}`)))));
  const find = (name: string) => users.find((u) => u.email === name || u.sub === name);

  function handle(op: string, body: any): { status: number; json: any } {
    calls.push({ op, body });
    switch (op) {
      case 'InitiateAuth': {
        if (body.AuthFlow === 'REFRESH_TOKEN_AUTH') {
          const sub = refreshTokens.get(body.AuthParameters.REFRESH_TOKEN);
          return sub ? { status: 200, json: tokens(find(sub)!, false) } : err('NotAuthorizedException', 'Refresh Token has been revoked');
        }
        const user = find(body.AuthParameters.USERNAME);
        if (!user) return err('NotAuthorizedException', 'Incorrect username or password.');
        const salt = big(randomBytes(16)), b = big(randomBytes(32));
        const B = (k * verifier(user, salt) + pow(g, b)) % N;
        const block = randomBytes(48).toString('base64');
        pending.set(block, { A: BigInt('0x' + body.AuthParameters.SRP_A), b, B, salt, user });
        return {
          status: 200,
          json: { ChallengeName: 'PASSWORD_VERIFIER', ChallengeParameters: { SRP_B: B.toString(16), SALT: salt.toString(16), SECRET_BLOCK: block, USER_ID_FOR_SRP: user.sub } },
        };
      }
      case 'RespondToAuthChallenge': {
        const r = body.ChallengeResponses;
        const { A, b, B, salt, user } = pending.get(r.PASSWORD_CLAIM_SECRET_BLOCK)!;
        const u = big(sha(pad(A), pad(B)));
        const S = pow(A * pow(verifier(user, salt), u), b);
        const prk = createHmac('sha256', pad(u)).update(pad(S)).digest();
        const key = createHmac('sha256', prk).update(Buffer.concat([Buffer.from('Caldera Derived Key'), Buffer.from([1])])).digest().subarray(0, 16);
        const want = createHmac('sha256', key)
          .update(Buffer.concat([Buffer.from(pool + user.sub), Buffer.from(r.PASSWORD_CLAIM_SECRET_BLOCK, 'base64'), Buffer.from(r.TIMESTAMP)]))
          .digest('base64');
        if (want !== r.PASSWORD_CLAIM_SIGNATURE || !/^\w{3} \w{3} \d{1,2} \d\d:\d\d:\d\d UTC \d{4}$/.test(r.TIMESTAMP)) return err('NotAuthorizedException', 'Incorrect username or password.');
        return user.confirmed ? { status: 200, json: tokens(user) } : err('UserNotConfirmedException', 'User is not confirmed.');
      }
      case 'GetUser': {
        const user = users.find((u) => body.AccessToken.startsWith(`access-${u.sub}-`));
        if (!user) return err('NotAuthorizedException');
        const attrs = { sub: user.sub, email: user.email, given_name: user.given_name, family_name: user.family_name };
        return { status: 200, json: { Username: user.sub, UserAttributes: Object.entries(attrs).map(([Name, Value]) => ({ Name, Value })) } };
      }
      case 'SignUp': {
        if (find(body.Username)) return err('UsernameExistsException');
        const a = Object.fromEntries(body.UserAttributes.map((x: any) => [x.Name, x.Value]));
        users.push({ sub: `sub-${users.length + 1}`, password: body.Password, confirmed: false, email: a.email, given_name: a.given_name, family_name: a.family_name });
        return { status: 200, json: { UserConfirmed: false } };
      }
      case 'ConfirmSignUp': {
        if (body.ConfirmationCode !== '123456') return err('CodeMismatchException', 'Invalid verification code provided, please try again.');
        find(body.Username)!.confirmed = true;
        return { status: 200, json: {} };
      }
      case 'ConfirmForgotPassword': {
        if (body.ConfirmationCode !== '123456') return err('CodeMismatchException');
        find(body.Username)!.password = body.Password;
        return { status: 200, json: {} };
      }
      default:
        return { status: 200, json: {} };
    }
  }

  const fetchImpl = async (_url: any, init: any) => {
    const { status, json } = handle(init.headers['X-Amz-Target'].split('.')[1], JSON.parse(init.body));
    return new Response(JSON.stringify(json), { status });
  };
  return { handle, fetch: fetchImpl as unknown as typeof fetch, calls, revokeAll: () => refreshTokens.clear() };
}
