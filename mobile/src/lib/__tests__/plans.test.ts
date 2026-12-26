import { newestProof, toPlan } from '../plans';

const yearly = {
  id: 'y', title: 'Lucen+ Yearly', displayPrice: '£29.99', price: 29.99, currency: 'GBP',
  subscriptionPeriodUnitIOS: 'year', subscriptionPeriodNumberIOS: '1',
  introductoryPricePaymentModeIOS: 'free-trial', introductoryPriceNumberOfPeriodsIOS: '1', introductoryPriceSubscriptionPeriodIOS: 'week',
} as const;

test('a yearly plan says what it comes to each month, and its trial', () => {
  expect(toPlan(yearly, true)).toEqual({ id: 'y', period: 'year', title: 'Lucen+ Yearly', price: '£29.99', monthly: '£2.50', trial: { count: 1, unit: 'week' } });
});
test('someone who has had the trial isn’t offered it again', () => {
  expect(toPlan(yearly, false).trial).toBeNull();
});
test('a paid introduction isn’t called free', () => {
  expect(toPlan({ ...yearly, introductoryPricePaymentModeIOS: 'pay-as-you-go' }, true).trial).toBeNull();
});
test('monthly and unusual periods', () => {
  expect(toPlan({ ...yearly, subscriptionPeriodUnitIOS: 'month' }, true)).toMatchObject({ period: 'month', monthly: null });
  expect(toPlan({ ...yearly, subscriptionPeriodUnitIOS: 'month', subscriptionPeriodNumberIOS: '3' }, true)).toMatchObject({ period: 'other', monthly: null });
});

const bought = (purchaseToken: string | null, expirationDateIOS: number | null, purchaseState: 'purchased' | 'pending' = 'purchased') => ({ purchaseToken, expirationDateIOS, purchaseState });
test('the proof is the subscription that lasts longest', () => {
  expect(newestProof([bought('old', 1), bought('new', 9), bought('mid', 5)])).toBe('new');
});
test('nothing bought, or still waiting for approval, is no proof', () => {
  expect(newestProof([])).toBeNull();
  expect(newestProof([bought('a', 5, 'pending'), bought(null, 5), bought('forever', null)])).toBeNull();
});
