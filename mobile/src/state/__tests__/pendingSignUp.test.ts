import { rememberSignUp, signUpFor } from '../pendingSignUp';

test('hands back a sign-up once, with the box as it was left', () => {
  rememberSignUp('a@b.co', 'pw', true);
  expect(signUpFor('a@b.co')).toMatchObject({ password: 'pw', aiAllowed: true });
  expect(signUpFor('a@b.co')).toBeNull();
});

test('never passes a yes to a different person, or assumes one', () => {
  rememberSignUp('a@b.co', 'pw', true);
  expect(signUpFor('c@d.co')).toBeNull();
  rememberSignUp('a@b.co', 'pw');
  expect(signUpFor('a@b.co')?.aiAllowed).toBe(false);
});
