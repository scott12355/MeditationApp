import { Directory, File, Paths } from 'expo-file-system';
import * as SQLite from 'expo-sqlite';
import { Settings } from 'react-native';

import { importLegacy } from '../db/legacy';
import { openStore, type Db, type Store } from '../db/store';

export const openAppStore = async () => openStore((await SQLite.openDatabaseAsync('lucen.db')) as unknown as Db);

/** The old app kept its databases straight inside the container's Library folder. */
const library = () => new Directory(Paths.document.parentDirectory, 'Library');

async function openOld(name: string) {
  const file = new File(library(), name);
  if (!file.exists) return null;
  return SQLite.openDatabaseAsync(name, { useNewConnection: true }, decodeURIComponent(library().uri.replace('file://', '')));
}

export const usedOldApp = () => Settings.get('HasLaunchedBefore') != null || new File(library(), 'meditation_sessions.db3').exists;

/** Runs once for each person, after they first sign in. The old files are left where they are. */
export async function importOldApp(store: Store, userId: string) {
  const key = `imported.${userId}`;
  if (await store.getSetting(key)) return;
  const sessions = await openOld('meditation_sessions.db3');
  const breathing = await openOld('BreathingDatabase.db3');
  try {
    await importLegacy({ store, userId, sessions: sessions as unknown as Db | null, breathing: breathing as unknown as Db | null });
    await store.setSetting(key, '1');
  } finally {
    await sessions?.closeAsync();
    await breathing?.closeAsync();
  }
}
