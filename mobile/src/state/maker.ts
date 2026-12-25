import { ApiError, type CheckIn, type LucenApi } from '../api/lucen';
import type { SavedMeditation, Store } from '../db/store';
import { sessionForDay } from '../lib/today';

export type Recordings = { has(name: string): boolean; download(url: string, name: string): Promise<void> };
export type MakerState = 'none' | 'making' | 'ready' | 'failed';

/** Asks for the day's meditation and follows it until the recording is on the phone. */
export function createMaker({ store, api, files, userId }: { store: Store; api: LucenApi; files: Recordings; userId: string }) {
  async function ensureFile(m: SavedMeditation) {
    if (m.file && files.has(m.file)) return m.file;
    const name = `${m.id}.mp3`;
    await files.download(await api.audioUrl(m.id), name);
    await store.setFile(m.id, name);
    return name;
  }

  return {
    ensureFile,

    /** The script is written from the backend's copy of the check-in, so that has to arrive first. */
    async create(checkIn: CheckIn, purchase: string | null) {
      await store.saveCheckIn(userId, checkIn);
      const saved = (await store.unsentCheckIns(userId)).find((c) => c.day === checkIn.day)!;
      await api.saveCheckIn(userId, checkIn);
      await store.markCheckInSent(userId, saved.day, saved.version);
      try {
        await store.putMeditations(userId, [await api.createMeditation(userId, checkIn.day, purchase)]);
      } catch (e) {
        if (!(e instanceof ApiError && e.code === 'AlreadyMade')) throw e;
        // An earlier request got through and the answer was lost, or it was made on another device.
        await store.putMeditations(userId, await api.meditations(userId));
        const made = sessionForDay(await store.meditations(userId), checkIn.day);
        if (!made || made.status === 'FAILED') throw e;
      }
    },

    async step(day: string): Promise<MakerState> {
      let m = sessionForDay(await store.meditations(userId), day);
      if (!m) return 'none';
      if (m.status === 'REQUESTED') {
        m = { ...m, status: await api.status(m.id) };
        await store.putMeditations(userId, [m]);
      }
      if (m.status === 'REQUESTED') return 'making';
      if (m.status === 'FAILED') return 'failed';
      await ensureFile(m);
      return 'ready';
    },
  };
}
