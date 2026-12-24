import * as SQLite from 'expo-sqlite';

import { openStore, type Db, type Store } from '../db/store';

export const openAppStore = async () => openStore((await SQLite.openDatabaseAsync('lucen.db')) as unknown as Db);
export const usedOldApp = () => false;
export const importOldApp = async (_store: Store, _userId: string) => {};
