/**
 * The client half of Cognito's SRP sign-in, so the password never leaves the phone.
 * Checked against Amazon's own client in __tests__/srp.test.ts.
 */
import { hkdf } from '@noble/hashes/hkdf.js';
import { hmac } from '@noble/hashes/hmac.js';
import { sha256 } from '@noble/hashes/sha2.js';
import { bytesToHex, concatBytes, hexToBytes, utf8ToBytes } from '@noble/hashes/utils.js';

/** The 3072-bit group from RFC 5054. */
const N = BigInt(
  '0xFFFFFFFFFFFFFFFFC90FDAA22168C234C4C6628B80DC1CD129024E088A67CC74020BBEA63B139B22514A08798E3404DDEF9519B3CD3A431B302B0A6DF25F14374FE1356D6D51C245E485B576625E7EC6F44C42E9A637ED6B0BFF5CB6F406B7EDEE386BFB5A899FA5AE9F24117C4B1FE649286651ECE45B3DC2007CB8A163BF0598DA48361C55D39A69163FA8FD24CF5F83655D23DCA3AD961C62F356208552BB9ED529077096966D670C354E4ABC9804F1746C08CA18217C32905E462E36CE3BE39E772C180E86039B2783A2EC07A28FB5C55DF06F4C52C9DE2BCBF6955817183995497CEA956AE515D2261898FA051015728E5A8AAAC42DAD33170D04507A33A85521ABDF1CBA64ECFB850458DBEF0A8AEA71575D060C7DB3970F85A6E1E4C7ABF5AE8CDB0933D71E8C94E04A25619DCEE3D2261AD2EE6BF12FFA06D98A0864D87602733EC86A64521F2B18177B200CBBE117577A615D6C770988C0BAD946E208E24FA074E5AB3143DB5BFCE0FD108E4B82D120A93AD2CAFFFFFFFFFFFFFFFF',
);
const g = BigInt(2);
const ZERO = BigInt(0);
const ONE = BigInt(1);

function modPow(base: bigint, exponent: bigint) {
  let result = ONE;
  let b = base % N;
  for (let e = exponent; e > ZERO; e >>= ONE) {
    if (e & ONE) result = (result * b) % N;
    b = (b * b) % N;
  }
  return result;
}

/** Cognito hashes numbers as signed big-endian bytes, so a leading high bit gets a zero byte in front. */
function toBytes(n: bigint) {
  let hex = n.toString(16);
  if (hex.length % 2) hex = `0${hex}`;
  return hexToBytes(parseInt(hex[0], 16) >= 8 ? `00${hex}` : hex);
}
const fromHex = (hex: string) => BigInt(`0x${hex}`);
const hash = (...parts: Uint8Array[]) => sha256(concatBytes(...parts));
const toNumber = (bytes: Uint8Array) => fromHex(bytesToHex(bytes));

const base64ToBytes = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const bytesToBase64 = (b: Uint8Array) => btoa(String.fromCharCode(...b));

export type Srp = { secret: bigint; A: string };

/** `secret` must be fresh random bytes for every attempt. */
export const startSrp = (secret: bigint): Srp => ({ secret, A: modPow(g, secret).toString(16) });

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
function cognitoTime(d: Date) {
  const two = (n: number) => String(n).padStart(2, '0');
  const time = [d.getUTCHours(), d.getUTCMinutes(), d.getUTCSeconds()].map(two).join(':');
  return `${DAYS[d.getUTCDay()]} ${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()} ${time} UTC ${d.getUTCFullYear()}`;
}

export function passwordClaim(
  srp: Srp,
  c: { poolName: string; userId: string; password: string; B: string; salt: string; secretBlock: string; now: Date },
) {
  const B = fromHex(c.B);
  if (B % N === ZERO) throw new Error('The sign-in service sent an invalid challenge.');
  const u = toNumber(hash(toBytes(fromHex(srp.A)), toBytes(B)));
  if (u === ZERO) throw new Error('The sign-in service sent an invalid challenge.');

  const k = toNumber(hash(toBytes(N), toBytes(g)));
  const x = toNumber(hash(toBytes(fromHex(c.salt)), sha256(utf8ToBytes(`${c.poolName}${c.userId}:${c.password}`))));
  const base = (((B - k * modPow(g, x)) % N) + N) % N;
  const S = modPow(base, srp.secret + u * x);
  const key = hkdf(sha256, toBytes(S), toBytes(u), utf8ToBytes('Caldera Derived Key'), 16);

  const timestamp = cognitoTime(c.now);
  const message = concatBytes(utf8ToBytes(c.poolName + c.userId), base64ToBytes(c.secretBlock), utf8ToBytes(timestamp));
  return { timestamp, signature: bytesToBase64(hmac(sha256, key, message)) };
}
