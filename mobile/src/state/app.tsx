import { createContext, use, useCallback, useEffect, useMemo, useRef, useState, type PropsWithChildren } from 'react';
import { AppState } from 'react-native';

import { createCognito, type Profile } from '../api/cognito';
import { createLucenApi, type LucenApi } from '../api/lucen';
import { config } from '../config';
import { createAgreement, type Agreement } from '../db/agreement';
import type { Store } from '../db/store';
import { analytics } from '../platform/analytics';
import { importOldApp, openAppStore, usedOldApp } from '../platform/database';
import { notificationsAllowed, pendingOldReminder, scheduleDaily } from '../platform/notifications';
import { shop } from '../platform/purchases';
import { recordings } from '../platform/recordings';
import { secrets } from '../platform/secrets';
import { checkReminder, type Reminder } from './reminder';
import { createSession, type Session } from './session';

/** How long signing in waits for the account's answer about the AI. After that, Today asks. */
const ANSWER_WAIT_MS = 4000;

export type SoundId = 'none' | 'ambient' | 'nature' | 'rain' | 'ocean';

type App = {
  ready: boolean;
  store: Store;
  api: LucenApi;
  agreement: Agreement;
  cognito: ReturnType<typeof createCognito>;
  profile: Profile | null;
  onboarded: boolean;
  reminder: Reminder;
  sound: SoundId;
  premium: boolean;
  /** Whether this person agreed to their moods and notes going to the AI in `config.writer`. */
  aiAllowed: boolean;
  /** Whether anonymous usage counts may be sent. */
  shareUsage: boolean;
  /** Set when a session ended by itself, so the sign-in screen can say why. */
  sessionEnded: boolean;
  finishOnboarding(): void;
  setReminder(r: Reminder): void;
  setSound(s: SoundId): void;
  setShareUsage(on: boolean): void;
  setAiAllowed(on: boolean): Promise<void>;
  /** Reads the answer again, after a sync may have brought one from another phone. */
  recheckAiAllowed(userId: string): Promise<void>;
  /** `agreed` is the box ticked while signing up. Without it, whatever this person chose before still stands. */
  signIn(email: string, password: string, agreed?: boolean): Promise<void>;
  signOut(): Promise<void>;
  deleteAccount(): Promise<void>;
};

const Context = createContext<App | null>(null);

export function useApp() {
  const app = use(Context);
  if (!app) throw new Error('useApp needs AppProvider above it');
  return app;
}

export function useProfile() {
  const { profile } = useApp();
  if (!profile) throw new Error('This screen needs someone signed in');
  return profile;
}

export function AppProvider({ children }: PropsWithChildren) {
  const [store, setStore] = useState<Store | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [onboarded, setOnboarded] = useState(false);
  const [reminder, setReminderState] = useState<Reminder>({ on: false, hour: 19, minute: 30 });
  const [sound, setSoundState] = useState<SoundId>('ambient');
  const [shareUsage, setShareUsageState] = useState(true);
  const [aiAllowed, setAiAllowedState] = useState(false);
  const [premium, setPremium] = useState(false);
  const [sessionEnded, setSessionEnded] = useState(false);

  const ended = useRef(() => {});
  const reminderPicked = useRef(false);
  /** Who is signed in now, for work that began before someone else took over the phone. */
  const current = useRef<string | null>(null);
  const cognito = useMemo(() => createCognito(config), []);
  const session: Session = useMemo(() => createSession({ cognito, storage: secrets, onEnded: () => ended.current() }), [cognito]);
  const api = useMemo(() => createLucenApi({ url: config.graphql, token: session.token, refresh: session.refresh }), [session]);

  const leave = useCallback(() => {
    current.current = null;
    setProfile(null);
    setAiAllowedState(false);
  }, []);
  ended.current = () => {
    setSessionEnded(true);
    leave();
  };

  const enter = useCallback(async (s: Store, p: Profile) => {
    current.current = p.sub;
    setAiAllowedState((await s.agreedWriter(p.sub).catch(() => null)) === config.writer.id);
    setProfile(p);
  }, []);
  const recheckAiAllowed = useCallback(
    async (userId: string) => {
      const writer = await store!.agreedWriter(userId);
      if (current.current === userId) setAiAllowedState(writer === config.writer.id);
    },
    [store],
  );
  const agreement = useMemo(() => createAgreement({ store: store!, api }), [store, api]);

  useEffect(() => {
    (async () => {
      const s = await openAppStore();
      // What Apple said last time, until it answers again. Otherwise someone who pays would be shown the plans.
      setPremium((await s.getSetting('premium')) === '1');
      shop.start((on) => {
        setPremium(on);
        s.setSetting('premium', on ? '1' : '0');
      });
      const [seen, savedReminder, savedSound, savedShare] = await Promise.all([s.getSetting('onboarded'), s.getSetting('reminder'), s.getSetting('sound'), s.getSetting('shareUsage')]);
      setShareUsageState(savedShare !== '0');
      analytics.allow(savedShare !== '0');
      const old = usedOldApp();
      const saved: Reminder | null = savedReminder ? JSON.parse(savedReminder) : null;
      if (saved) setReminderState(saved);
      if (savedSound) setSoundState(savedSound as SoundId);
      setOnboarded(seen === '1' || old);
      const p = await session.restore().catch(() => null);
      if (p) await enter(s, p);
      setStore(s);

      // Expo answers one native call at a time, so while iOS thinks about notifications nothing else gets through.
      // Leave it until the first screen is up, and ask nothing for someone who has no reminder.
      setTimeout(async () => {
        const r = await checkReminder({ saved, usedOldApp: old, pending: pendingOldReminder, allowed: notificationsAllowed });
        // Someone may have picked a time while iOS was answering.
        if (reminderPicked.current) return;
        setReminderState(r);
        s.setSetting('reminder', JSON.stringify(r));
        if (r.on || saved?.on || (old && !saved)) scheduleDaily(r).catch(() => {});
      }, 2000);
    })();
  }, [enter, session]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') shop.check().catch(() => {});
    });
    return () => sub.remove();
  }, []);

  const value: App = {
    ready: store !== null,
    store: store!,
    api,
    agreement,
    cognito,
    profile,
    onboarded,
    reminder,
    sound,
    premium,
    shareUsage,
    aiAllowed,
    sessionEnded,
    finishOnboarding() {
      setOnboarded(true);
      store!.setSetting('onboarded', '1');
    },
    setReminder(r) {
      reminderPicked.current = true;
      setReminderState(r);
      store!.setSetting('reminder', JSON.stringify(r));
      scheduleDaily(r).catch(() => {});
    },
    setSound(s) {
      setSoundState(s);
      store!.setSetting('sound', s);
    },
    setShareUsage(on) {
      setShareUsageState(on);
      analytics.allow(on);
      store!.setSetting('shareUsage', on ? '1' : '0');
    },
    async setAiAllowed(on) {
      await store!.setAgreedWriter(profile!.sub, on ? config.writer.id : null);
      setAiAllowedState(on);
      agreement.push(profile!.sub).catch(() => {}); // stays queued on the phone, and the next sync tries again
    },
    recheckAiAllowed,
    async signIn(email, password, agreed) {
      const p = await session.signIn(email, password);
      await importOldApp(store!, p.sub).catch((e) => console.warn('Old data was not imported', e));
      if (agreed) await store!.setAgreedWriter(p.sub, config.writer.id);
      // On a new phone, their account may already have the answer, so look before the screen that would ask.
      else if (!(await store!.answeredWriter(p.sub))) await Promise.race([agreement.pull(p.sub).catch(() => {}), new Promise((done) => setTimeout(done, ANSWER_WAIT_MS))]);
      setSessionEnded(false);
      await enter(store!, p);
      analytics.track('sign_in');
    },
    async signOut() {
      await session.signOut();
      leave();
    },
    async deleteAccount() {
      await api.deleteAccount(profile!.sub);
      analytics.track('account_deleted');
      await store!.forget(profile!.sub);
      recordings.removeAll();
      await session.signOut();
      leave();
    },
  };

  return <Context.Provider value={value}>{children}</Context.Provider>;
}
