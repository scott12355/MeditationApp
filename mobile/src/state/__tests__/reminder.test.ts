import { checkReminder, firstReminder } from '../reminder';

test('someone updating keeps the reminder time they had', () => {
  expect(firstReminder({ usedOldApp: true, pending: { hour: 7, minute: 15 } })).toEqual({ on: true, hour: 7, minute: 15 });
});
test('someone updating who had reminders off keeps them off', () => {
  expect(firstReminder({ usedOldApp: true, pending: null })).toEqual({ on: false, hour: 19, minute: 30 });
});
test('someone new is not reminded until they say yes', () => {
  expect(firstReminder({ usedOldApp: false, pending: null })).toEqual({ on: false, hour: 19, minute: 30 });
});

const phone = { usedOldApp: true, pending: async () => ({ hour: 7, minute: 15 }), allowed: async () => true };
test('a saved reminder wins over what the old app left', async () => {
  expect(await checkReminder({ ...phone, saved: { on: true, hour: 21, minute: 0 } })).toEqual({ on: true, hour: 21, minute: 0 });
  expect(await checkReminder({ ...phone, saved: null })).toEqual({ on: true, hour: 7, minute: 15 });
});
test('a reminder shows as off once notifications are turned off in Settings', async () => {
  expect(await checkReminder({ ...phone, saved: { on: true, hour: 21, minute: 0 }, allowed: async () => false })).toEqual({ on: false, hour: 21, minute: 0 });
});
test('a phone that cannot answer counts as no reminder', async () => {
  const fails = async () => { throw new Error('no answer'); };
  expect(await checkReminder({ ...phone, saved: null, pending: fails })).toEqual({ on: false, hour: 19, minute: 30 });
});

test('someone with no reminder never makes iOS look for one', async () => {
  const pending = jest.fn(async () => null);
  const allowed = jest.fn(async () => true);
  await checkReminder({ saved: { on: false, hour: 8, minute: 0 }, usedOldApp: true, pending, allowed });
  await checkReminder({ saved: null, usedOldApp: false, pending, allowed });
  expect(pending).not.toHaveBeenCalled();
  expect(allowed).not.toHaveBeenCalled();
});
