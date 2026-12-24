import Purchases, { type CustomerInfo, type PurchasesPackage } from 'react-native-purchases';

import type { Profile } from '../api/cognito';
import { config } from '../config';
import { previewShop } from './previewShop';
import type { Plan, Shop } from './shop';

const isPremium = (info: CustomerInfo) => Object.keys(info.entitlements.active).length > 0;
const packages = new Map<string, PurchasesPackage>();

const periodOf = (p: PurchasesPackage): Plan['period'] => (p.packageType === 'ANNUAL' ? 'year' : p.packageType === 'MONTHLY' ? 'month' : 'other');

const appStore: Shop = {
  start(onChange) {
    Purchases.configure({ apiKey: config.revenueCatKey });
    Purchases.addCustomerInfoUpdateListener((info) => onChange(isPremium(info)));
  },

  /** The old app identified people by account id or, for some, by email. Both keep the purchases they already have. */
  async identify(p: Profile) {
    const current = await Purchases.getAppUserID();
    if (current !== p.sub && current !== p.email) await Purchases.logIn(p.sub);
    await Purchases.setAttributes({
      $email: p.email, $displayName: `${p.givenName} ${p.familyName}`.trim(), first_name: p.givenName, last_name: p.familyName, user_id: p.sub,
    });
    return isPremium(await Purchases.getCustomerInfo());
  },

  async forget() {
    if (!(await Purchases.isAnonymous())) await Purchases.logOut();
  },

  async plans() {
    const available = (await Purchases.getOfferings()).current?.availablePackages ?? [];
    packages.clear();
    return available
      .map((p): Plan => {
        packages.set(p.identifier, p);
        const intro = p.product.introPrice;
        return {
          id: p.identifier, period: periodOf(p), title: p.product.title, price: p.product.priceString,
          monthly: periodOf(p) === 'year' ? p.product.pricePerMonthString : null,
          trial: intro && intro.price === 0 ? { count: intro.periodNumberOfUnits * intro.cycles, unit: intro.periodUnit.toLowerCase() } : null,
        };
      })
      .sort((a, b) => Number(b.period === 'year') - Number(a.period === 'year'));
  },

  async buy(id) {
    try {
      const { customerInfo } = await Purchases.purchasePackage(packages.get(id)!);
      if (!isPremium(customerInfo)) return 'pending';
      await Purchases.setAttributes({ last_purchase: new Date().toISOString() });
      return 'bought';
    } catch (e: any) {
      if (e.userCancelled) return 'cancelled';
      if (e.code === Purchases.PURCHASES_ERROR_CODE.PAYMENT_PENDING_ERROR) return 'pending';
      throw e;
    }
  },

  restore: async () => isPremium(await Purchases.restorePurchases()),
};

/** Automated tests must not create customers in RevenueCat. */
export const shop = config.mockUrl ? previewShop : appStore;
