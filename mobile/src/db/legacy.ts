/**
 * Brings over what the old .NET app had not managed to upload. Everything else comes back from the server.
 * Its breathing upload named a type the backend does not have, so this may be a person’s whole breathing history.
 */
import type { Db, Store } from './store';
import { dayKey } from '../lib/dates';

/** sqlite-net stores local wall-clock times as .NET ticks. Dividing in SQL keeps them inside what a JS number can hold. */
const MS = (column: string) => `${column} / 10000 - 62135596800000`;

/** Those milliseconds spell out a local time as though it were UTC. */
function localTime(ms: number) {
  const d = new Date(ms);
  return new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), d.getUTCHours(), d.getUTCMinutes(), d.getUTCSeconds()).getTime();
}

async function rows<T>(db: Db | null, table: string, sql: string, params: (string | number)[] = []): Promise<T[]> {
  if (!db) return [];
  const found = await db.getAllAsync("SELECT name FROM sqlite_master WHERE type = 'table' AND name = ?", [table]);
  return found.length ? db.getAllAsync<T>(sql, params) : [];
}

export async function importLegacy(o: { store: Store; userId: string; sessions: Db | null; breathing: Db | null }) {
  const checkIns = await rows<{ day: number; Notes: string | null; Mood: number | null }>(
    o.sessions, 'UserDailyInsights',
    `SELECT ${MS('Date')} AS day, Notes, Mood FROM UserDailyInsights WHERE IsSynced = 0 AND UserID = ?`, [o.userId],
  );
  for (const c of checkIns) {
    if (!c.Notes?.trim() && c.Mood == null) continue;
    await o.store.addCheckInIfNew(o.userId, { day: dayKey(new Date(localTime(c.day))), notes: c.Notes ?? '', mood: c.Mood });
  }

  const sessions = await rows<any>(
    o.breathing, 'BreathingSession',
    `SELECT ${MS('StartTime')} AS start, ${MS('EndTime')} AS end, Duration / 10000000 AS seconds, TechniqueId, TechniqueName, CompletedCycles, TotalCycles
     FROM BreathingSession WHERE IsCompleted = 1 AND IsSynced = 0`,
  );
  for (const s of sessions) {
    const startedAt = localTime(s.start);
    const endedAt = s.end == null ? null : localTime(s.end);
    await o.store.addBreathing(o.userId, {
      id: `maui-${s.start}-${s.TechniqueId}`, // the same every time, so a repeat import can't double anything up
      techniqueId: s.TechniqueId, techniqueName: s.TechniqueName, startedAt, endedAt,
      completedCycles: s.CompletedCycles, totalCycles: s.TotalCycles, seconds: s.seconds, completed: true, updatedAt: endedAt ?? startedAt,
    });
  }
}
