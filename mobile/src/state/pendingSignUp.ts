/** Held in memory only, so someone who has just confirmed their email doesn't have to type their password again. */
let pending: { email: string; password: string } | null = null;

export const rememberSignUp = (email: string, password: string) => void (pending = { email, password });
export function passwordFor(email: string) {
  const match = pending?.email === email ? pending.password : null;
  pending = null;
  return match;
}
