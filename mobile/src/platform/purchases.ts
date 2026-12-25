import {
  ErrorCode, fetchProducts, finishTransaction, getAvailablePurchases, initConnection, isEligibleForIntroOfferIOS, purchaseUpdatedListener,
  requestPurchase, restorePurchases, type ProductSubscriptionIOS, type Purchase,
} from 'expo-iap';

import { config } from '../config';
import { newestProof, toPlan } from '../lib/plans';
import { previewShop } from './previewShop';
import type { Shop } from './shop';

let connection: Promise<void> | null = null;
/** Connects once. After a failure, the next call tries again. */
function connect() {
  connection ??= initConnection()
    .then((ok) => {
      if (!ok) throw new Error('The App Store isn’t available.');
    })
    .catch((e) => {
      connection = null;
      throw e;
    });
  return connection;
}

let changed: (premium: boolean) => void = () => {};

async function proof() {
  await connect();
  return newestProof(await getAvailablePurchases({ onlyIncludeActiveItemsIOS: true }));
}

async function check() {
  const premium = (await proof()) !== null;
  changed(premium);
  return premium;
}

/** Tells Apple it has been delivered. If this fails, Apple sends it again next time. */
const finish = (purchase: Purchase) => finishTransaction({ purchase, isConsumable: false }).catch(() => {});

async function trialAllowed(p: ProductSubscriptionIOS) {
  return p.subscriptionGroupIdIOS ? isEligibleForIntroOfferIOS(p.subscriptionGroupIdIOS).catch(() => false) : false;
}

const appStore: Shop = {
  start(onChange) {
    changed = onChange;
    // Renewals, purchases a parent has just approved, and ones made on another device.
    purchaseUpdatedListener(async (purchase) => {
      if (purchase.purchaseState === 'purchased') await finish(purchase);
      check().catch(() => {});
    });
    check().catch(() => {});
  },

  check: async () => void (await check()),
  proof,

  async plans() {
    await connect();
    const { year, month } = config.products;
    const products = ((await fetchProducts({ skus: [year, month], type: 'subs' })) ?? []) as ProductSubscriptionIOS[];
    const plans = await Promise.all(products.map(async (p) => toPlan(p, await trialAllowed(p))));
    return plans.sort((a, b) => Number(b.period === 'year') - Number(a.period === 'year'));
  },

  async buy(id) {
    try {
      await connect();
      const result = await requestPurchase({ request: { apple: { sku: id } }, type: 'subs' });
      const purchase = [result].flat().find((p) => p?.productId === id);
      if (purchase?.purchaseState === 'pending') return 'pending';
      if (purchase) {
        await finish(purchase);
        // Apple can take a moment to list something it has just sold.
        if (newestProof([purchase])) {
          changed(true);
          return 'bought';
        }
      }
    } catch (e: any) {
      if (e.code === ErrorCode.UserCancelled) return 'cancelled';
      if (e.code === ErrorCode.DeferredPayment || e.code === ErrorCode.Pending) return 'pending';
      if (e.code !== ErrorCode.AlreadyOwned) throw e;
    }
    if (!(await check())) throw new Error('The App Store has no subscription yet.');
    return 'bought';
  },

  async restore() {
    await connect();
    await restorePurchases();
    return check();
  },
};

/** Automated tests can't sign in to the App Store. */
export const shop = config.mockUrl ? previewShop : appStore;
