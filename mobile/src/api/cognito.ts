import * as Crypto from 'expo-crypto';

import { passwordClaim, startSrp } from './srp';

/** No connection, or the service is having trouble. Worth trying again, and never a reason to sign out. */
export class NetworkError extends Error {
  constructor(message = 'Lucen can’t reach the internet. Check your connection and try again.') {
    super(message);
    this.name = 'NetworkError';
  }
}

/** The sign-in service understood the request and said no. */
export class AuthError extends Error {
  constructor(public code: string, message: string) {
    super(message);
    this.name = 'AuthError';
  }
}

export type Tokens = { access: string; refresh: string; expiresAt: number };
export type Profile = { sub: string; email: string; givenName: string; familyName: string };

const friendly: Record<string, string> = {
  NotAuthorizedException: 'That email and password don’t match.',
  UserNotFoundException: 'That email and password don’t match.',
  UserNotConfirmedException: 'Confirm your email address to finish signing up.',
  UsernameExistsException: 'An account with this email already exists. Sign in instead.',
  CodeMismatchException: 'That code isn’t right. Check the email and try again.',
  ExpiredCodeException: 'That code has expired. Ask for a new one.',
  InvalidPasswordException: 'That password doesn’t meet all the rules.',
  LimitExceededException: 'Too many attempts. Wait a few minutes and try again.',
  TooManyRequestsException: 'Too many attempts. Wait a few minutes and try again.',
  TooManyFailedAttemptsException: 'Too many attempts. Wait a few minutes and try again.',
  CodeDeliveryFailureException: 'We couldn’t send the email. Check the address and try again.',
};

export function createCognito(config: { poolId: string; clientId: string; cognitoUrl?: string }, fetchImpl: typeof fetch = fetch) {
  const [region, poolName] = config.poolId.split('_');
  const url = config.cognitoUrl ?? `https://cognito-idp.${region}.amazonaws.com/`;
  const ClientId = config.clientId;

  async function call(op: string, body: object) {
    let res: Response;
    try {
      res = await fetchImpl(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-amz-json-1.1', 'X-Amz-Target': `AWSCognitoIdentityProviderService.${op}` },
        body: JSON.stringify(body),
      });
    } catch {
      throw new NetworkError();
    }
    if (res.status >= 500) throw new NetworkError('Lucen’s sign-in service isn’t responding. Try again in a moment.');
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      const code = String(json.__type ?? 'Unknown').split('#').pop()!;
      throw new AuthError(code, friendly[code] ?? json.message ?? 'Something went wrong. Try again.');
    }
    return json;
  }

  const toTokens = (r: any, refresh?: string): Tokens => ({
    access: r.AccessToken,
    refresh: r.RefreshToken ?? refresh,
    expiresAt: Date.now() + r.ExpiresIn * 1000,
  });

  async function profile(access: string): Promise<Profile> {
    const { UserAttributes } = await call('GetUser', { AccessToken: access });
    const get = (name: string) => UserAttributes.find((a: any) => a.Name === name)?.Value ?? '';
    return { sub: get('sub'), email: get('email'), givenName: get('given_name'), familyName: get('family_name') };
  }

  return {
    async signIn(email: string, password: string): Promise<{ tokens: Tokens; profile: Profile }> {
      const srp = startSrp(BigInt(`0x${[...Crypto.getRandomBytes(64)].map((b) => b.toString(16).padStart(2, '0')).join('')}`));
      const start = await call('InitiateAuth', {
        AuthFlow: 'USER_SRP_AUTH',
        ClientId,
        AuthParameters: { USERNAME: email.trim(), SRP_A: srp.A },
      });
      const p = start.ChallengeParameters;
      const claim = passwordClaim(srp, {
        poolName, password, userId: p.USER_ID_FOR_SRP, B: p.SRP_B, salt: p.SALT, secretBlock: p.SECRET_BLOCK, now: new Date(),
      });
      const done = await call('RespondToAuthChallenge', {
        ChallengeName: 'PASSWORD_VERIFIER',
        ClientId,
        ChallengeResponses: {
          USERNAME: p.USER_ID_FOR_SRP,
          PASSWORD_CLAIM_SECRET_BLOCK: p.SECRET_BLOCK,
          TIMESTAMP: claim.timestamp,
          PASSWORD_CLAIM_SIGNATURE: claim.signature,
        },
      });
      if (!done.AuthenticationResult) throw new AuthError('UnsupportedChallenge', 'This account needs its password reset first. Use “Forgot password”.');
      const tokens = toTokens(done.AuthenticationResult);
      return { tokens, profile: await profile(tokens.access) };
    },

    async refresh(refreshToken: string) {
      const r = await call('InitiateAuth', { AuthFlow: 'REFRESH_TOKEN_AUTH', ClientId, AuthParameters: { REFRESH_TOKEN: refreshToken } });
      return toTokens(r.AuthenticationResult, refreshToken);
    },

    signUp: (u: { email: string; password: string; givenName: string; familyName: string }) =>
      call('SignUp', {
        ClientId,
        Username: u.email.trim(),
        Password: u.password,
        UserAttributes: [
          { Name: 'email', Value: u.email.trim() },
          { Name: 'given_name', Value: u.givenName.trim() },
          { Name: 'family_name', Value: u.familyName.trim() },
        ],
      }),
    confirmSignUp: (email: string, code: string) => call('ConfirmSignUp', { ClientId, Username: email.trim(), ConfirmationCode: code.trim() }),
    resendCode: (email: string) => call('ResendConfirmationCode', { ClientId, Username: email.trim() }),
    forgotPassword: (email: string) => call('ForgotPassword', { ClientId, Username: email.trim() }),
    resetPassword: (email: string, code: string, password: string) =>
      call('ConfirmForgotPassword', { ClientId, Username: email.trim(), ConfirmationCode: code.trim(), Password: password }),
    signOut: (access: string) => call('GlobalSignOut', { AccessToken: access }),
  };
}

export type Cognito = ReturnType<typeof createCognito>;
