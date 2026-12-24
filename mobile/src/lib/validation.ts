export function emailProblem(email: string) {
  if (!email.trim()) return 'Enter your email address.';
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ? null : 'That doesn’t look like an email address.';
}

/** The full Cognito policy. The old app only mentioned part of it. */
export const passwordRules = (p: string) => [
  { id: 'length', label: '8 characters or more', met: p.length >= 8 },
  { id: 'lower', label: 'A lowercase letter', met: /[a-z]/.test(p) },
  { id: 'upper', label: 'A capital letter', met: /[A-Z]/.test(p) },
  { id: 'digit', label: 'A number', met: /[0-9]/.test(p) },
  { id: 'symbol', label: 'A symbol, like ! or ?', met: /[\^$*.[\]{}()?"!@#%&/\\,><':;|_~`+=-]/.test(p) },
];

export const passwordOk = (p: string) => passwordRules(p).every((r) => r.met);
