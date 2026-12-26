import * as Network from 'expo-network';
import { createContext, use, useCallback, useEffect, useMemo, useRef, useState, type PropsWithChildren } from 'react';
import { AppState } from 'react-native';

import { NetworkError } from '../api/cognito';
import { ApiError, type BreathingRecord, type CheckIn } from '../api/lucen';
import type { SavedMeditation } from '../db/store';
import { createSync } from '../db/sync';
import { goes, type Allowance } from '../lib/allowance';
import { dayKey } from '../lib/dates';
import { sessionForDay } from '../lib/today';
import { analytics } from '../platform/analytics';
import { cancelSessionReminder, remindAboutSession } from '../platform/notifications';
import { shop } from '../platform/purchases';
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
  /** Whether Lucen+ or a free one allows another meditation, and what to say about the free ones. */
  free: { open: boolean; line: string | null };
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
  const { store, api, agreement, premium, recheckAiAllowed } = useApp();
  const userId = useProfile().sub;
  const network = Network.useNetworkState();
  const online = network.isConnected !== false && network.isInternetReachable !== false;

  const [today, setToday] = useState(() => dayKey());
  const [checkIns, setCheckIns] = useState(new Map<string, CheckIn>());
  const [meditations, setMeditations] = useState<SavedMeditation[]>([]);
  const [breathing, setBreathing] = useState<BreathingRecord[]>([]);
  const [allowance, setAllowance] = useState<Allowance | null>(null);
  const [trouble, setTrouble] = useState<string | null>(null);

  const sync = useMemo(() => createSync({ store, api, userId, agreement }), [store, api, userId, agreement]);
  const maker = useMemo(() => createMaker({ store, api, files: recordings, userId }), [store, api, userId]);

  const reload = useCallback(async () => {
    const [c, m, b, a] = await Promise.all([store.checkIns(userId), store.meditations(userId), store.breathing(userId), store.allowance(userId)]);
    setCheckIns(new Map(c.map((x) => [x.day, x])));
    setMeditations(m);
    setBreathing(b);
    setAllowance(a);
  }, [store, userId]);

  // One sync at a time. A second request while one is running shares it.
  const running = useRef<Promise<void> | null>(null);
  const refresh = useCallback(() => {
    running.current ??= sync
      .run()
      .catch(() => {}) // stays queued on the phone, and the next refresh tries again
      .then(() => Promise.all([reload(), recheckAiAllowed(userId)]))
      .then(() => {})
      .finally(() => (running.current = null));
    return running.current;
  }, [sync, reload, recheckAiAllowed, userId]);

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
            refresh(); // one that failed gives its free go back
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
  }, [following, maker, reload, refresh, today]);

  const value: Data = {
    today, online, checkIns, meditations, breathing, current, downloaded, trouble, refresh,
    free: goes({ premium, allowance, today }),
    async saveCheckIn(c) {
      setCheckIns((old) => new Map(old).set(c.day, c));
      await store.saveCheckIn(userId, c);
      sync.push().catch(() => {});
    },
    async create(checkIn) {
      // Someone up past midnight is making the new day's meditation, from the note they have just written.
      const c = { ...checkIn, day: dayKey() };
      setTrouble(null);
      setCheckIns((old) => new Map(old).set(c.day, c));
      const proof = await shop.proof().catch(() => {
        if (premium) throw new Error('The App Store couldn’t confirm Lucen+. Try again in a moment.');
        return null;
      });
      if (premium && !proof) {
        await shop.check();
        throw new Error('Your Lucen+ subscription has ended.');
      }
      try {
        await maker.create(c, proof);
      } catch (e) {
        if (e instanceof ApiError && e.code === 'NoFreeMeditation') {
          await refresh();
          if (premium) throw new Error('Lucen+ couldn’t be confirmed just now. Your check-in is saved, so try again later.');
          // Usually the button has become "See Lucen+", which says it all. A phone with the wrong date needs the backend's words.
          if (!goes({ premium, allowance: await store.allowance(userId), today: c.day }).open) return;
        }
        throw e;
      }
      analytics.track('meditation_requested');
      await reload();
      setToday(c.day);
      refresh();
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
