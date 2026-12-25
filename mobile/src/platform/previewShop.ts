import type { Shop } from './shop';

/** Stands in for the App Store in the browser preview and automated tests. Choosing a plan switches Lucen+ on. Prices are placeholders. */
let premium = false;
let changed: (premium: boolean) => void = () => {};

export const previewShop: Shop = {
  start: (onChange) => void (changed = onChange),
  check: async () => changed(premium),
  /** Only the test backend takes this word for it. */
  proof: async () => (premium ? 'preview' : null),
  plans: async () => [
    { id: 'year', period: 'year', title: 'Yearly', price: '£00.00', monthly: '£0.00', trial: { count: 1, unit: 'week' } },
    { id: 'month', period: 'month', title: 'Monthly', price: '£0.00', monthly: null, trial: { count: 1, unit: 'week' } },
  ],
  async buy() {
    premium = true;
    changed(true);
    return 'bought';
  },
  restore: async () => premium,
};
