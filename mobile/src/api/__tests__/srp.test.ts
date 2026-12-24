import { passwordClaim, startSrp } from '../srp';
// Amazon's own client, used only here as the reference to check against.
const AuthenticationHelper = require('amazon-cognito-identity-js/lib/AuthenticationHelper').default;
const BigInteger = require('amazon-cognito-identity-js/lib/BigInteger').default;

const hex = (n: number, seed: number) => Array.from({ length: n }, (_, i) => ((i * 7 + seed * 13) % 256).toString(16).padStart(2, '0')).join('');

test.each([1, 4])('agrees with Amazon’s own client on the password key (case %i)', async (seed) => {
  const secret = BigInt('0x' + hex(32, seed));
  const B = 'a' + hex(383, seed).slice(1);
  const salt = hex(16, seed + 20);
  const mine = startSrp(secret);

  const theirs = new AuthenticationHelper('AbCdEf123');
  theirs.smallAValue = new BigInteger(secret.toString(16), 16);
  theirs.largeAValue = await new Promise((ok) => theirs.calculateA(theirs.smallAValue, (_: any, v: any) => ok(v)));
  expect(mine.A).toBe(theirs.largeAValue.toString(16));

  const hkdf: Buffer = await new Promise((ok, no) =>
    theirs.getPasswordAuthenticationKey('user-1', 'P@ssword é1', new BigInteger(B, 16), new BigInteger(salt, 16), (e: any, v: any) => (e ? no(e) : ok(v))),
  );
  const claim = passwordClaim(mine, { poolName: 'AbCdEf123', userId: 'user-1', password: 'P@ssword é1', B, salt, secretBlock: 'c2VjcmV0', now: new Date(Date.UTC(2026, 11, 4, 9, 5, 7)) });
  const block = Buffer.concat([Buffer.from('AbCdEf123user-1'), Buffer.from('c2VjcmV0', 'base64'), Buffer.from(claim.timestamp)]);
  expect(claim.timestamp).toBe('Fri Dec 4 09:05:07 UTC 2026');
  expect(claim.signature).toBe(require('crypto').createHmac('sha256', Buffer.from(hkdf)).update(block).digest('base64'));
});

test('refuses a server value that would leak the password', () => {
  const s = startSrp(5n);
  expect(() => passwordClaim(s, { poolName: 'p', userId: 'u', password: 'x', B: '0', salt: '1', secretBlock: '', now: new Date() })).toThrow();
});
