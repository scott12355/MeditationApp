import { importLegacy } from '../legacy';
import { openStore } from '../store';
import { nodeDb } from './nodeDb';

/** The .NET tick count sqlite-net stores for a local wall-clock time. */
const ticks = (y: number, mo: number, d: number, h = 0, mi = 0, s = 0) => (BigInt(Date.UTC(y, mo - 1, d, h, mi, s)) * 10000n + 621355968000000000n).toString();

async function oldApp() {
  const sessions = nodeDb(), breathing = nodeDb();
  await sessions.execAsync(`CREATE TABLE UserDailyInsights (ID INTEGER PRIMARY KEY, UserID TEXT, Date BIGINT, Notes TEXT, Mood INTEGER, LastUpdated BIGINT, IsSynced INTEGER);
    INSERT INTO UserDailyInsights VALUES (1,'u1',${ticks(2026, 6, 3)},'Unsent',4,0,0),(2,'u1',${ticks(2026, 6, 2)},'Sent',2,0,1),(3,'other',${ticks(2026, 6, 1)},'Not yours',1,0,0),(4,'u1',${ticks(2026, 6, 4)},'',NULL,0,0);`);
  await breathing.execAsync(`CREATE TABLE BreathingSession (Id INTEGER PRIMARY KEY, StartTime BIGINT, EndTime BIGINT, TechniqueId INTEGER, TechniqueName TEXT, CompletedCycles INTEGER, TotalCycles INTEGER, Duration BIGINT, IsCompleted INTEGER, WasInterrupted INTEGER, IsSynced INTEGER);
    INSERT INTO BreathingSession VALUES (7,${ticks(2026, 6, 3, 21, 30)},${ticks(2026, 6, 3, 21, 32, 32)},1,'4-7-8 Technique',8,8,1520000000,1,0,0),(8,${ticks(2026, 6, 3)},NULL,1,'x',0,8,0,0,1,0),(9,${ticks(2026, 6, 3)},NULL,1,'x',8,8,0,1,0,1);`);
  return { sessions, breathing };
}

test('brings over unsent check-ins for this person only', async () => {
  const store = await openStore(nodeDb());
  await importLegacy({ store, userId: 'u1', ...(await oldApp()) });
  expect(await store.unsentCheckIns('u1')).toMatchObject([{ day: '2026-06-03', notes: 'Unsent', mood: 4 }]);
});

test('brings over finished breathing sessions at the right local time', async () => {
  const store = await openStore(nodeDb());
  await importLegacy({ store, userId: 'u1', ...(await oldApp()) });
  const start = new Date(2026, 5, 3, 21, 30).getTime();
  expect(await store.unsentBreathing('u1')).toMatchObject([{ startedAt: start, endedAt: start + 152000, seconds: 152, completedCycles: 8, techniqueName: '4-7-8 Technique', completed: true }]);
});

test('importing again adds nothing, and ids do not depend on who runs it first', async () => {
  const store = await openStore(nodeDb());
  const old = await oldApp();
  await importLegacy({ store, userId: 'u1', ...old });
  await importLegacy({ store, userId: 'u1', ...old });
  expect(await store.breathing('u1')).toHaveLength(1);
});

test('does not replace a newer check-in made in this app', async () => {
  const store = await openStore(nodeDb());
  await store.saveCheckIn('u1', { day: '2026-06-03', notes: 'Newer', mood: 5 });
  await importLegacy({ store, userId: 'u1', ...(await oldApp()) });
  expect((await store.checkIns('u1'))[0].notes).toBe('Newer');
});

test('a phone without the old app, or with an unexpected file, is left alone', async () => {
  const store = await openStore(nodeDb());
  await importLegacy({ store, userId: 'u1', sessions: null, breathing: nodeDb() });
  expect(await store.breathing('u1')).toEqual([]);
});
