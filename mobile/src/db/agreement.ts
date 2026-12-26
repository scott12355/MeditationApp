import type { LucenApi } from '../api/lucen';
import type { Store } from './store';

/**
 * Keeps someone's answer about the AI the same on the phone and in their account.
 * The phone's answer counts at once. The account's replaces it only when the phone has nothing left to send.
 */
export function createAgreement({ store, api }: { store: Store; api: LucenApi }) {
  let last: Promise<void> = Promise.resolve();

  async function send(userId: string) {
    const unsent = await store.unsentWriter(userId);
    if (!unsent) return;
    await api.setAgreedWriter(userId, unsent.writer);
    await store.markWriterSent(userId, unsent.writer);
  }

  return {
    /** One at a time, so that a yes can't arrive after the no that followed it. */
    push(userId: string): Promise<void> {
      const mine = last.then(() => send(userId));
      last = mine.catch(() => {});
      return mine;
    },
    /** Gets the free meditations left too, as they come in the same answer. */
    async pull(userId: string) {
      const before = await store.writerAnswer(userId);
      const { agreedWriter, ...allowance } = await api.allowance(userId);
      await store.setAllowance(userId, allowance);
      await store.takeWriter(userId, agreedWriter, before);
    },
  };
}

export type Agreement = ReturnType<typeof createAgreement>;
