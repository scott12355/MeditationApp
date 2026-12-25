type SignUp = { email: string; password: string; aiAllowed: boolean };

/** Held in memory only, so someone who has just confirmed their email doesn't have to type their password or tick the box again. */
let pending: SignUp | null = null;

export const rememberSignUp = (email: string, password: string, aiAllowed = false) => void (pending = { email, password, aiAllowed });
export function signUpFor(email: string) {
  const match = pending?.email === email ? pending : null;
  pending = null;
  return match;
}
