import { DatabaseSync } from 'node:sqlite';
import type { Db } from '../store';

/** Runs the app's real SQL against Node's SQLite. */
export function nodeDb(): Db {
  const db = new DatabaseSync(':memory:');
  return {
    execAsync: async (sql) => void db.exec(sql),
    runAsync: async (sql, params) => db.prepare(sql).run(...(params as any[])),
    getAllAsync: async (sql, params) => db.prepare(sql).all(...(params as any[])) as any[],
  };
}
