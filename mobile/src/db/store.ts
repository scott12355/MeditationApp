import type { BreathingRecord, CheckIn, Meditation } from '../api/lucen';
import type { Allowance } from '../lib/allowance';

/** The part of expo-sqlite the app uses, so the same SQL can be tested on Node. */
export type Db = {
  execAsync(sql: string): Promise<void>;
  runAsync(sql: string, params: (string | number | null)[]): Promise<unknown>;
  getAllAsync<T>(sql: string, params: (string | number | null)[]): Promise<T[]>;
};

export type SavedMeditation = Meditation & { file: string | null };
type Unsent = { version: number };

const SCHEMA = `
  CREATE TABLE IF NOT EXISTS meditations (
    id TEXT PRIMARY KEY, user_id TEXT NOT NULL, created_at INTEGER NOT NULL, status TEXT NOT NULL, file TEXT);
  CREATE TABLE IF NOT EXISTS check_ins (
    user_id TEXT NOT NULL, day TEXT NOT NULL, notes TEXT NOT NULL, mood INTEGER,
    version INTEGER NOT NULL DEFAULT 1, sent INTEGER NOT NULL, PRIMARY KEY (user_id, day));
  CREATE TABLE IF NOT EXISTS breathing (
    id TEXT PRIMARY KEY, user_id TEXT NOT NULL, technique_id INTEGER NOT NULL, technique_name TEXT NOT NULL,
    started_at INTEGER NOT NULL, ended_at INTEGER, completed_cycles INTEGER NOT NULL, total_cycles INTEGER NOT NULL,
    seconds INTEGER NOT NULL, completed INTEGER NOT NULL, updated_at INTEGER NOT NULL, sent INTEGER NOT NULL);
  CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
`;

const BREATHING_COLUMNS = `id, technique_id AS techniqueId, technique_name AS techniqueName, started_at AS startedAt, ended_at AS endedAt,
  completed_cycles AS completedCycles, total_cycles AS totalCycles, seconds, completed, updated_at AS updatedAt`;
const toBreathing = (r: any): BreathingRecord => ({ ...r, completed: !!r.completed });

const writerKey = (userId: string) => `writer:${userId}`;
/** The answer the account is known to have. */
const sentWriterKey = (userId: string) => `writerSent:${userId}`;
const allowanceKey = (userId: string) => `allowance:${userId}`;

export async function openStore(db: Db) {
  await db.execAsync(SCHEMA);

  const insertBreathing = (userId: string, b: BreathingRecord, sent: 0 | 1) =>
    db.runAsync('INSERT OR IGNORE INTO breathing VALUES (?,?,?,?,?,?,?,?,?,?,?,?)', [
      b.id, userId, b.techniqueId, b.techniqueName, b.startedAt, b.endedAt, b.completedCycles, b.totalCycles, b.seconds, b.completed ? 1 : 0, b.updatedAt, sent,
    ]);

  const getSetting = async (key: string) => (await db.getAllAsync<{ value: string }>('SELECT value FROM settings WHERE key = ?', [key]))[0]?.value ?? null;
  const setSetting = (key: string, value: string) =>
    db.runAsync('INSERT INTO settings VALUES (?,?) ON CONFLICT (key) DO UPDATE SET value = excluded.value', [key, value]);

  return {
    // Check-ins
    checkIns: async (userId: string) =>
      (await db.getAllAsync<CheckIn>('SELECT day, notes, mood FROM check_ins WHERE user_id = ? ORDER BY day', [userId])).map((r) => ({ ...r })),
    unsentCheckIns: async (userId: string) =>
      (await db.getAllAsync<CheckIn & Unsent>('SELECT day, notes, mood, version FROM check_ins WHERE user_id = ? AND sent = 0 ORDER BY day', [userId])).map((r) => ({ ...r })),
    saveCheckIn: (userId: string, c: CheckIn) =>
      db.runAsync(
        `INSERT INTO check_ins (user_id, day, notes, mood, sent) VALUES (?,?,?,?,0)
         ON CONFLICT (user_id, day) DO UPDATE SET notes = excluded.notes, mood = excluded.mood, version = version + 1, sent = 0`,
        [userId, c.day, c.notes, c.mood],
      ),
    addCheckInIfNew: (userId: string, c: CheckIn) =>
      db.runAsync('INSERT OR IGNORE INTO check_ins (user_id, day, notes, mood, sent) VALUES (?,?,?,?,0)', [userId, c.day, c.notes, c.mood]),
    /** Only marks the version that was uploaded, so words typed meanwhile still get sent. */
    markCheckInSent: (userId: string, day: string, version: number) =>
      db.runAsync('UPDATE check_ins SET sent = 1 WHERE user_id = ? AND day = ? AND version = ?', [userId, day, version]),
    async putCheckIns(userId: string, list: CheckIn[]) {
      for (const c of list) {
        await db.runAsync(
          `INSERT INTO check_ins (user_id, day, notes, mood, sent) VALUES (?,?,?,?,1)
           ON CONFLICT (user_id, day) DO UPDATE SET notes = excluded.notes, mood = excluded.mood WHERE sent = 1`,
          [userId, c.day, c.notes, c.mood],
        );
      }
    },

    // Meditations
    meditations: async (userId: string) =>
      (await db.getAllAsync<SavedMeditation>('SELECT id, created_at AS createdAt, status, file FROM meditations WHERE user_id = ? ORDER BY created_at DESC', [userId])).map((r) => ({ ...r })),
    async putMeditations(userId: string, list: Meditation[]) {
      for (const m of list) {
        await db.runAsync(
          `INSERT INTO meditations (id, user_id, created_at, status) VALUES (?,?,?,?)
           ON CONFLICT (id) DO UPDATE SET status = excluded.status WHERE status != 'COMPLETED'`,
          [m.id, userId, m.createdAt, m.status],
        );
      }
    },
    setFile: (id: string, file: string | null) => db.runAsync('UPDATE meditations SET file = ? WHERE id = ?', [file, id]),

    // Breathing
    breathing: async (userId: string) =>
      (await db.getAllAsync(`SELECT ${BREATHING_COLUMNS} FROM breathing WHERE user_id = ? ORDER BY started_at DESC`, [userId])).map(toBreathing),
    unsentBreathing: async (userId: string) =>
      (await db.getAllAsync(`SELECT ${BREATHING_COLUMNS} FROM breathing WHERE user_id = ? AND sent = 0 ORDER BY started_at`, [userId])).map(toBreathing),
    addBreathing: (userId: string, b: BreathingRecord) => insertBreathing(userId, b, 0),
    async markBreathingSent(ids: string[]) {
      for (const id of ids) await db.runAsync('UPDATE breathing SET sent = 1 WHERE id = ?', [id]);
    },
    async putBreathing(userId: string, list: BreathingRecord[]) {
      for (const b of list) await insertBreathing(userId, b, 1);
    },

    // Settings
    getSetting,
    setSetting,

    // Which AI someone agreed can be sent their moods and notes. Kept for each person, as a phone can have several.
    agreedWriter: async (userId: string) => (await getSetting(writerKey(userId))) || null,
    setAgreedWriter: (userId: string, writer: string | null) => setSetting(writerKey(userId), writer ?? ''),
    /** The answer as it is kept: null if they were never asked, and empty if they said no. */
    writerAnswer: (userId: string) => getSetting(writerKey(userId)),
    answeredWriter: async (userId: string) => (await getSetting(writerKey(userId))) !== null,
    async unsentWriter(userId: string): Promise<{ writer: string | null } | null> {
      const [answer, sent] = await Promise.all([getSetting(writerKey(userId)), getSetting(sentWriterKey(userId))]);
      return answer === null || answer === sent ? null : { writer: answer || null };
    },
    markWriterSent: (userId: string, writer: string | null) => setSetting(sentWriterKey(userId), writer ?? ''),
    /** Takes the account's answer, unless this phone has one to send or was given one since `before` was read. */
    async takeWriter(userId: string, writer: string | null, before: string | null) {
      const [answer, sent] = await Promise.all([getSetting(writerKey(userId)), getSetting(sentWriterKey(userId))]);
      if (answer !== before || answer !== sent || (writer ?? '') === (answer ?? '')) return;
      await setSetting(sentWriterKey(userId), writer ?? '');
      await setSetting(writerKey(userId), writer ?? '');
    },

    /** The free meditations left when the backend was last asked, for when there is no connection. */
    async allowance(userId: string): Promise<Allowance | null> {
      const saved = await getSetting(allowanceKey(userId));
      return saved && JSON.parse(saved);
    },
    setAllowance: (userId: string, a: Allowance) => setSetting(allowanceKey(userId), JSON.stringify(a)),

    /** Removes everything kept for one person, after their account is deleted. */
    async forget(userId: string) {
      for (const table of ['meditations', 'check_ins', 'breathing']) await db.runAsync(`DELETE FROM ${table} WHERE user_id = ?`, [userId]);
      for (const key of [writerKey(userId), sentWriterKey(userId), allowanceKey(userId)]) await db.runAsync('DELETE FROM settings WHERE key = ?', [key]);
    },
  };
}

export type Store = Awaited<ReturnType<typeof openStore>>;
