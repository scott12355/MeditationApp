import { firstReminder } from '../reminder';

test('someone updating keeps the reminder time they had', () => {
  expect(firstReminder({ usedOldApp: true, pending: { hour: 7, minute: 15 } })).toEqual({ on: true, hour: 7, minute: 15 });
});
test('someone updating who had reminders off keeps them off', () => {
  expect(firstReminder({ usedOldApp: true, pending: null })).toEqual({ on: false, hour: 19, minute: 30 });
});
test('someone new is not reminded until they say yes', () => {
  expect(firstReminder({ usedOldApp: false, pending: null })).toEqual({ on: false, hour: 19, minute: 30 });
});
