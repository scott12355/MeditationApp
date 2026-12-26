import type { ProductSubscriptionIOS, Purchase, PurchaseIOS } from 'expo-iap';

import type { Plan } from '../platform/shop';

type Product = Pick<
  ProductSubscriptionIOS,
  | 'id' | 'title' | 'displayPrice' | 'price' | 'currency' | 'subscriptionPeriodUnitIOS' | 'subscriptionPeriodNumberIOS'
  | 'introductoryPricePaymentModeIOS' | 'introductoryPriceNumberOfPeriodsIOS' | 'introductoryPriceSubscriptionPeriodIOS'
>;

export function toPlan(p: Product, trialAllowed: boolean): Plan {
  const unit = p.subscriptionPeriodUnitIOS;
  const period = Number(p.subscriptionPeriodNumberIOS) === 1 && (unit === 'year' || unit === 'month') ? unit : 'other';
  const trial = trialAllowed && p.introductoryPricePaymentModeIOS === 'free-trial' && p.introductoryPriceSubscriptionPeriodIOS;
  return {
    id: p.id, period, title: p.title, price: p.displayPrice,
    monthly: period === 'year' && p.price ? new Intl.NumberFormat('en-GB', { style: 'currency', currency: p.currency }).format(p.price / 12) : null,
    trial: trial ? { count: Number(p.introductoryPriceNumberOfPeriodsIOS) || 1, unit: trial } : null,
  };
}

/** Apple's signed record of the subscription that lasts longest, or null without one. */
export function newestProof(purchases: (Pick<Purchase, 'purchaseToken' | 'purchaseState'> & Pick<PurchaseIOS, 'expirationDateIOS'>)[]): string | null {
  const [newest] = purchases
    .filter((p) => p.purchaseState === 'purchased' && p.purchaseToken && p.expirationDateIOS)
    .sort((a, b) => b.expirationDateIOS! - a.expirationDateIOS!);
  return newest?.purchaseToken ?? null;
}
