import * as Network from 'expo-network';
import { createContext, use, useCallback, useEffect, useMemo, useRef, useState, type PropsWithChildren } from 'react';
import { AppState } from 'react-native';

import { NetworkError } from '../api/cognito';
import type { BreathingRecord, CheckIn } from '../api/lucen';
import type { SavedMeditation } from '../db/store';
import { createSync } from '../db/sync';
import { dayKey } from '../lib/dates';
import { sessionForDay } from '../lib/today';
import { analytics } from '../platform/analytics';
import { cancelSessionReminder, remindAboutSession } from '../platform/notifications';
import { recordings } from '../platform/recordings';
import { useApp, useProfile } from './app';
import { createMaker } from './maker';

const POLL_MS = 3000;

type Data = {
  today: string;
  online: boolean;
  checkIns: Map<string, CheckIn>;
  meditations: SavedMeditation[];
  breathing: BreathingRecord[];
  /** Today's meditation, if one was asked for. */
  current: SavedMeditation | null;
  downloaded: boolean;
  /** Why today's meditation isn't here yet, in words for the screen. */
  trouble: string | null;
  saveCheckIn(c: CheckIn): Promise<void>;
  create(c: CheckIn): Promise<void>;
  recordingFor(m: SavedMeditation): Promise<string>;
  addBreathing(b: BreathingRecord): Promise<void>;
  refresh(): Promise<void>;
};

const Context = createContext<Data | null>(null);

export function useData() {
  const data = use(Context);
  if (!data) throw new Error('useData needs DataProvider above it');
  return data;
}

/** Everything kept for the person signed in. Reads come from the phone, and syncing happens behind them. */
export function DataProvider({ children }: PropsWithChildren) {
  const { store, api } = useApp();
  const userId = useProfile().sub;
  const network = Network.useNetworkState();
  const online = network.isConnected !== false && network.isInternetReachable !== false;

  const [today, setToday] = useState(() => dayKey());
  const [checkIns, setCheckIns] = useState(new Map<string, CheckIn>());
  const [meditations, setMeditations] = useState<SavedMeditation[]>([]);
  const [breathing, setBreathing] = useState<BreathingRecord[]>([]);
  const [trouble, setTrouble] = useState<string | null>(null);

  const sync = useMemo(() => createSync({ store, api, userId }), [store, api, userId]);
  const maker = useMemo(() => createMaker({ store, api, files: recordings, userId }), [store, api, userId]);

  const reload = useCallback(async () => {
    const [c, m, b] = await Promise.all([store.checkIns(userId), store.meditations(userId), store.breathing(userId)]);
    setCheckIns(new Map(c.map((x) => [x.day, x])));
    setMeditations(m);
    setBreathing(b);
  }, [store, userId]);

  // One sync at a time. A second request while one is running shares it.
  const running = useRef<Promise<void> | null>(null);
  const refresh = useCallback(() => {
    running.current ??= sync
      .run()
      .catch(() => {}) // stays queued on the phone, and the next refresh tries again
      .then(reload)
      .finally(() => (running.current = null));
    return running.current;
  }, [sync, reload]);

  useEffect(() => {
    reload().then(refresh);
  }, [reload, refresh]);
  useEffect(() => {
    if (online) refresh();
  }, [online, refresh]);
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => {
      if (s !== 'active') return;
      setToday(dayKey());
      refresh();
    });
    return () => sub.remove();
  }, [refresh]);

  const current = sessionForDay(meditations, today);
  const downloaded = !!current?.file && recordings.has(current.file);
  const following = online && !!current && (current.status === 'REQUESTED' || (current.status === 'COMPLETED' && !downloaded));

  useEffect(() => {
    if (!following) return;
    let live = true;
    let timer: ReturnType<typeof setTimeout>;
    const step = async () => {
      if (AppState.currentState !== 'background') {
        try {
          const state = await maker.step(today);
          if (!live) return;
          setTrouble(null);
          if (state !== 'making') {
            cancelSessionReminder().catch(() => {});
            await reload();
            return;
          }
        } catch (e) {
          if (!live) return;
          if (!(e instanceof NetworkError)) setTrouble('We couldn’t check on your meditation. Still trying.');
        }
      }
      if (live) timer = setTimeout(step, POLL_MS);
    };
    step();
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [following, maker, reload, today]);

  const value: Data = {
    today, online, checkIns, meditations, breathing, current, downloaded, trouble, refresh,
    async saveCheckIn(c) {
      setCheckIns((old) => new Map(old).set(c.day, c));
      await store.saveCheckIn(userId, c);
      sync.push().catch(() => {});
    },
    async create(c) {
      setTrouble(null);
      setCheckIns((old) => new Map(old).set(c.day, c));
      await maker.create(c);
      analytics.track('meditation_requested');
      await reload();
      remindAboutSession().catch(() => {});
    },
    async recordingFor(m) {
      const had = m.file && recordings.has(m.file);
      const name = await maker.ensureFile(m);
      if (!had) await reload();
      return name;
    },
    async addBreathing(b) {
      await store.addBreathing(userId, b);
      await reload();
      sync.push().catch(() => {});
    },
  };

  return <Context.Provider value={value}>{children}</Context.Provider>;
}
