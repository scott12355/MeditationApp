import type { BreathingRecord, CheckIn, LucenApi, Meditation } from '../../api/lucen';
import { ApiError } from '../../api/lucen';
import { NetworkError } from '../../api/cognito';
import { createAgreement } from '../agreement';
import { openStore } from '../store';
import { createSync } from '../sync';
import { nodeDb } from './nodeDb';

const U = 'u1';
const breath = (id: string, o: Partial<BreathingRecord> = {}): BreathingRecord => ({
  id, techniqueId: 1, techniqueName: 'Box', startedAt: 1000, endedAt: 2000, completedCycles: 8, totalCycles: 8, seconds: 152, completed: true, updatedAt: 2000, ...o,
});

/** A backend held in memory, which can be switched off. */
function backend() {
  const s = { down: false, reject: new Set<string>(), checkIns: new Map<string, CheckIn>(), breathing: new Map<string, BreathingRecord>(), meditations: [] as Meditation[], agreedWriter: null as string | null, onSave: async () => {}, onRead: async () => {} };
  const up = () => { if (s.down) throw new NetworkError(); };
  const api: Partial<LucenApi> = {
    meditations: async () => (up(), s.meditations),
    checkIns: async () => (up(), [...s.checkIns.values()]),
    saveCheckIn: async (_u, c) => { up(); if (s.reject.has(c.day)) throw new ApiError('no'); await s.onSave(); s.checkIns.set(c.day, c); },
    breathing: async () => (up(), [...s.breathing.values()]),
    allowance: async () => { up(); if (s.reject.has('allowance')) throw new ApiError('no'); const answer = { freeLeft: 4, nextFreeDay: null, agreedWriter: s.agreedWriter }; await s.onRead(); return answer; },
    setAgreedWriter: async (_u, writer) => { up(); if (s.reject.has('writer')) throw new ApiError('no'); await s.onSave(); s.agreedWriter = writer; },
    syncBreathing: async (_u, list) => { up(); if (list.length > 25) throw new ApiError('too many'); list.forEach((b) => s.breathing.set(b.id, b)); },
  };
  return { s, api: api as LucenApi };
}
async function setup() {
  const { s, api } = backend();
  const store = await openStore(nodeDb());
  const agreement = createAgreement({ store, api });
  return { s, api, store, agreement, sync: createSync({ store, api, userId: U, agreement }) };
}

test('a check-in saved offline is kept, then sent when the connection returns', async () => {
  const { s, store, sync } = await setup();
  s.down = true;
  await store.saveCheckIn(U, { day: '2026-12-24', notes: 'Hello', mood: 3 });
  await expect(sync.run()).rejects.toBeInstanceOf(NetworkError);
  expect(await store.checkIns(U)).toEqual([{ day: '2026-12-24', notes: 'Hello', mood: 3 }]);
  s.down = false;
  await sync.run();
  expect(s.checkIns.get('2026-12-24')).toEqual({ day: '2026-12-24', notes: 'Hello', mood: 3 });
  expect(await store.unsentCheckIns(U)).toEqual([]);
});

test('an old server copy never overwrites words that have not been sent', async () => {
  const { s, store, sync } = await setup();
  s.checkIns.set('2026-12-24', { day: '2026-12-24', notes: 'Old', mood: 1 });
  s.reject.add('2026-12-24');
  await store.saveCheckIn(U, { day: '2026-12-24', notes: 'New', mood: 5 });
  await sync.run();
  expect(await store.checkIns(U)).toEqual([{ day: '2026-12-24', notes: 'New', mood: 5 }]);
  expect(await store.unsentCheckIns(U)).toHaveLength(1);
});

test('one refused check-in does not hold up the others', async () => {
  const { s, store, sync } = await setup();
  s.reject.add('2026-12-22');
  await store.saveCheckIn(U, { day: '2026-12-22', notes: 'a', mood: 1 });
  await store.saveCheckIn(U, { day: '2026-12-23', notes: 'b', mood: 2 });
  await sync.run();
  expect(s.checkIns.has('2026-12-23')).toBe(true);
});

test('typing during an upload leaves the newer words waiting to be sent', async () => {
  const { s, store, sync } = await setup();
  await store.saveCheckIn(U, { day: '2026-12-24', notes: 'one', mood: 3 });
  s.onSave = async () => { s.onSave = async () => {}; await store.saveCheckIn(U, { day: '2026-12-24', notes: 'one two', mood: 3 }); };
  await sync.push();
  expect((await store.unsentCheckIns(U)).map((c) => c.notes)).toEqual(['one two']);
});

test('history from the server appears on the phone', async () => {
  const { s, store, sync } = await setup();
  s.checkIns.set('2026-12-01', { day: '2026-12-01', notes: 'From the old phone', mood: 4 });
  s.breathing.set('b', breath('b'));
  s.meditations = [{ id: 'm', createdAt: 5, status: 'COMPLETED' }];
  await sync.run();
  expect(await store.checkIns(U)).toHaveLength(1);
  expect(await store.breathing(U)).toEqual([breath('b')]);
  expect(await store.meditations(U)).toEqual([{ id: 'm', createdAt: 5, status: 'COMPLETED', file: null }]);
});

test('a downloaded recording stays linked after a refresh', async () => {
  const { s, store, sync } = await setup();
  s.meditations = [{ id: 'm', createdAt: 5, status: 'COMPLETED' }];
  await sync.run();
  await store.setFile('m', 'm.mp3');
  await sync.run();
  expect((await store.meditations(U))[0].file).toBe('m.mp3');
});

test('a finished meditation is not put back to pending by a slow answer', async () => {
  const { store } = await setup();
  await store.putMeditations(U, [{ id: 'm', createdAt: 5, status: 'COMPLETED' }]);
  await store.putMeditations(U, [{ id: 'm', createdAt: 5, status: 'REQUESTED' }]);
  expect((await store.meditations(U))[0].status).toBe('COMPLETED');
});

test('breathing sessions upload in small batches, once each', async () => {
  const { s, store, sync } = await setup();
  for (let i = 0; i < 60; i++) await store.addBreathing(U, breath(`b${i}`));
  await sync.run();
  expect(s.breathing.size).toBe(60);
  expect(await store.unsentBreathing(U)).toEqual([]);
});

test('two people on one phone never see each other’s entries', async () => {
  const { store } = await setup();
  await store.saveCheckIn(U, { day: '2026-12-24', notes: 'mine', mood: 3 });
  expect(await store.checkIns('u2')).toEqual([]);
  await store.forget('u2');
  expect(await store.checkIns(U)).toHaveLength(1);
  await store.forget(U);
  expect(await store.checkIns(U)).toEqual([]);
});

test('opening twice keeps the data', async () => {
  const db = nodeDb();
  await (await openStore(db)).saveCheckIn(U, { day: '2026-12-24', notes: 'x', mood: null });
  expect(await (await openStore(db)).checkIns(U)).toHaveLength(1);
});

test('the free meditations left are remembered, and history still arrives when they can’t be read', async () => {
  const { s, store, sync } = await setup();
  await sync.run();
  expect(await store.allowance(U)).toEqual({ freeLeft: 4, nextFreeDay: null });
  s.reject.add('allowance');
  s.meditations = [{ id: 'm1', createdAt: 5, status: 'COMPLETED' }];
  await sync.run();
  expect(await store.meditations(U)).toMatchObject([{ id: 'm1' }]);
  expect(await store.allowance(U)).toEqual({ freeLeft: 4, nextFreeDay: null });
});

test('agreeing to the AI on one phone counts on the next one, and so does taking it back', async () => {
  const { s, api, store, sync } = await setup();
  await store.setAgreedWriter(U, 'claude-bedrock');
  await sync.run();
  expect(s.agreedWriter).toBe('claude-bedrock');

  const other = await openStore(nodeDb());
  const otherSync = createSync({ store: other, api, userId: U, agreement: createAgreement({ store: other, api }) });
  await otherSync.run();
  expect(await other.agreedWriter(U)).toBe('claude-bedrock');

  await other.setAgreedWriter(U, null);
  await otherSync.run();
  expect(s.agreedWriter).toBeNull();
  await sync.run();
  expect(await store.agreedWriter(U)).toBeNull();
});

test('an answer about the AI that hasn’t been sent isn’t replaced by the account’s', async () => {
  const { s, store, sync } = await setup();
  await store.setAgreedWriter(U, 'claude-bedrock');
  await sync.run();
  s.reject.add('writer');
  await store.setAgreedWriter(U, null);
  await sync.run();
  expect(await store.agreedWriter(U)).toBeNull();
  s.reject.clear();
  await sync.run();
  expect(s.agreedWriter).toBeNull();
});

test('taking agreement back while the account is being read still stands', async () => {
  const { s, store, agreement, sync } = await setup();
  await store.setAgreedWriter(U, 'claude-bedrock');
  await sync.run();
  s.onRead = async () => { s.onRead = async () => {}; await store.setAgreedWriter(U, null); await agreement.push(U); };
  await sync.run();
  expect(await store.agreedWriter(U)).toBeNull();
  expect(s.agreedWriter).toBeNull();
});

test('two quick answers reach the account in the order they were given', async () => {
  const { s, store, agreement } = await setup();
  const saves: (() => void)[] = [];
  s.onSave = () => new Promise<void>((done) => saves.push(done));
  const settled = () => new Promise((done) => setTimeout(done, 5));
  await store.setAgreedWriter(U, 'claude-bedrock');
  const first = agreement.push(U);
  await settled();
  await store.setAgreedWriter(U, null);
  const second = agreement.push(U);
  await settled();
  expect(saves).toHaveLength(1);
  saves[0]();
  await settled();
  saves[1]();
  await Promise.all([first, second]);
  expect(s.agreedWriter).toBeNull();
});

test('someone who never answered is still asked, on every phone', async () => {
  const { s, store, sync } = await setup();
  let sent = 0;
  s.onSave = async () => void sent++;
  await sync.run();
  expect(await store.answeredWriter(U)).toBe(false);
  expect(sent).toBe(0);
});
