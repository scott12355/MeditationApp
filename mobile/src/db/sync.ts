import { ApiError, type LucenApi } from '../api/lucen';
import type { Agreement } from './agreement';
import type { Store } from './store';

const BATCH = 25;

export function createSync({ store, api, userId, agreement }: { store: Store; api: LucenApi; userId: string; agreement: Agreement }) {
  /** Lets the rest carry on when the backend refuses one item. Lost connections still stop everything. */
  async function tolerate(work: Promise<void>) {
    try {
      await work;
      return true;
    } catch (e) {
      if (e instanceof ApiError) return false;
      throw e;
    }
  }

  async function push() {
    await tolerate(agreement.push(userId));
    for (const { version, ...c } of await store.unsentCheckIns(userId)) {
      if (await tolerate(api.saveCheckIn(userId, c))) await store.markCheckInSent(userId, c.day, version);
    }
    const waiting = await store.unsentBreathing(userId);
    for (let i = 0; i < waiting.length; i += BATCH) {
      const batch = waiting.slice(i, i + BATCH);
      if (await tolerate(api.syncBreathing(userId, batch))) await store.markBreathingSent(batch.map((b) => b.id));
    }
  }

  async function pull() {
    await Promise.all([
      api.meditations(userId).then((l) => store.putMeditations(userId, l)),
      api.checkIns(userId).then((l) => store.putCheckIns(userId, l)),
      api.breathing(userId).then((l) => store.putBreathing(userId, l)),
      tolerate(agreement.pull(userId)),
    ]);
  }

  return {
    push,
    /** Sends first, so the server's copy is never older than the phone's. */
    async run() {
      await push();
      await pull();
    },
  };
}
