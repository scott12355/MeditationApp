import { NetworkError } from '../../api/cognito';
import { ApiError, type LucenApi, type Meditation } from '../../api/lucen';
import { nodeDb } from '../../db/__tests__/nodeDb';
import { openStore } from '../../db/store';
import { createMaker } from '../maker';

const noon = new Date(2026, 11, 24, 12).getTime();
async function setup() {
  const store = await openStore(nodeDb());
  const log: string[] = [];
  const s = { status: 'REQUESTED' as 'REQUESTED' | 'COMPLETED' | 'FAILED', files: new Set<string>(), failSave: false, failDownload: false, refuse: null as string | null, theirs: [] as Meditation[] };
  const api: Partial<LucenApi> = {
    saveCheckIn: async (_u, c) => { if (s.failSave) throw new NetworkError(); log.push(`save ${c.notes}`); },
    createMeditation: async (_u, day, purchase) => { if (s.refuse) throw new ApiError('No.', s.refuse); log.push(`create ${day} ${purchase}`); return { id: 'm1', createdAt: noon, status: 'REQUESTED' }; },
    meditations: async () => s.theirs,
    status: async () => (log.push('status'), s.status),
    audioUrl: async (id) => `https://files.test/${id}`,
  };
  const files = {
    has: (n: string) => s.files.has(n),
    download: async (url: string, name: string) => { if (s.failDownload) throw new NetworkError(); log.push(`download ${url}`); s.files.add(name); },
  };
  return { store, log, s, maker: createMaker({ store, api: api as LucenApi, files, userId: 'u1' }) };
}
const checkIn = { day: '2026-12-24', notes: 'Busy week', mood: 2 };

test('the check-in reaches the backend before the meditation is asked for', async () => {
  const { maker, log, store } = await setup();
  await maker.create(checkIn, 'proof');
  expect(log).toEqual(['save Busy week', 'create 2026-12-24 proof']);
  expect(await store.meditations('u1')).toMatchObject([{ id: 'm1', status: 'REQUESTED' }]);
  expect(await store.unsentCheckIns('u1')).toEqual([]);
});

test('nothing is asked for when the check-in cannot be sent, and the words are kept', async () => {
  const { maker, log, s, store } = await setup();
  s.failSave = true;
  await expect(maker.create(checkIn, 'proof')).rejects.toBeInstanceOf(NetworkError);
  expect(log).toEqual([]);
  expect(await store.unsentCheckIns('u1')).toHaveLength(1);
});

test('keeps checking until it is ready, then downloads it once', async () => {
  const { maker, s, log, store } = await setup();
  await maker.create(checkIn, 'proof');
  expect(await maker.step('2026-12-24')).toBe('making');
  s.status = 'COMPLETED';
  expect(await maker.step('2026-12-24')).toBe('ready');
  expect(await maker.step('2026-12-24')).toBe('ready');
  expect(log.filter((l) => l.startsWith('download'))).toEqual(['download https://files.test/m1']);
  expect((await store.meditations('u1'))[0].file).toBe('m1.mp3');
});

test('a failed one is reported and stops', async () => {
  const { maker, s } = await setup();
  await maker.create(checkIn, 'proof');
  s.status = 'FAILED';
  expect(await maker.step('2026-12-24')).toBe('failed');
});

test('nothing today means nothing to do', async () => {
  expect(await (await setup()).maker.step('2026-12-24')).toBe('none');
});

test('a recording that has gone missing from the phone is fetched again', async () => {
  const { maker, s, store, log } = await setup();
  await store.putMeditations('u1', [{ id: 'old', createdAt: 5, status: 'COMPLETED' }]);
  await store.setFile('old', 'old.mp3');
  expect(await maker.ensureFile((await store.meditations('u1'))[0])).toBe('old.mp3');
  expect(log).toEqual(['download https://files.test/old']);
  await maker.ensureFile((await store.meditations('u1'))[0]);
  expect(log).toHaveLength(1);
  s.files.clear();
  s.failDownload = true;
  await expect(maker.ensureFile((await store.meditations('u1'))[0])).rejects.toBeInstanceOf(NetworkError);
});

test('one already being made is followed, when the phone never heard about it', async () => {
  const { maker, s, store } = await setup();
  s.refuse = 'AlreadyMade';
  s.theirs = [{ id: 'm9', createdAt: noon, status: 'REQUESTED' }];
  await maker.create(checkIn, null);
  expect(await store.meditations('u1')).toMatchObject([{ id: 'm9' }]);
});

test('any other refusal reaches the screen', async () => {
  const { maker, s } = await setup();
  s.refuse = 'AlreadyMade';
  await expect(maker.create(checkIn, null)).rejects.toMatchObject({ code: 'AlreadyMade' });
  s.refuse = 'NoFreeMeditation';
  s.theirs = [{ id: 'm9', createdAt: noon, status: 'REQUESTED' }];
  await expect(maker.create(checkIn, null)).rejects.toMatchObject({ code: 'NoFreeMeditation' });
});
