/** What someone can do in Lucen that is worth counting. Moods, notes, names and account details never belong here. */
export type Events = {
  sign_up: undefined;
  sign_in: undefined;
  account_deleted: undefined;
  meditation_requested: undefined;
  meditation_played: undefined;
  meditation_finished: undefined;
  breathing_started: { technique: string };
  breathing_finished: { technique: string };
  subscribed: { plan: 'year' | 'month' | 'other'; trial: boolean };
};

export type Analytics = {
  /** Nothing is sent until this is called with true. */
  allow(on: boolean): void;
  screen(path: string): void;
  track<K extends keyof Events>(name: K, ...data: Events[K] extends undefined ? [] : [Events[K]]): void;
};

type Options = {
  /** Null when this build has nowhere to send to. */
  umami: { url: string; websiteId: string } | null;
  userAgent: string;
  screenSize: string;
  language: string;
  version: string;
  fetch?: typeof fetch;
};

const TIMEOUT = 10_000;

/** Counts screens and events in Umami. A count that can't be sent is dropped, and nothing here ever throws. */
export function createAnalytics(o: Options): Analytics {
  const send = o.fetch ?? fetch;
  let allowed = false;
  let path = '/';
  // Umami's own token for the current visit. Kept in memory only, so nothing identifies the phone between launches.
  let visit: string | null = null;
  // One at a time, so the first few counts join one visit.
  let queue = Promise.resolve();

  async function post(payload: object) {
    if (!allowed || !o.umami) return;
    const abort = new AbortController();
    const timer = setTimeout(() => abort.abort(), TIMEOUT);
    try {
      const res = await send(`${o.umami.url}/api/send`, {
        method: 'POST',
        credentials: 'omit',
        signal: abort.signal,
        headers: { 'Content-Type': 'application/json', 'User-Agent': o.userAgent, ...(visit && { 'x-umami-cache': visit }) },
        body: JSON.stringify({ type: 'event', payload }),
      });
      const { cache } = await res.json();
      visit = allowed && typeof cache === 'string' ? cache : null;
    } catch {
      // Offline, or the server is down.
    } finally {
      clearTimeout(timer);
    }
  }

  function add(extra: object) {
    if (!allowed || !o.umami) return;
    const payload = { website: o.umami.websiteId, hostname: 'lucen.uk', url: path, screen: o.screenSize, language: o.language, tag: o.version, ...extra };
    queue = queue.then(() => post(payload));
  }

  return {
    allow(on) {
      allowed = on;
      if (!on) visit = null;
    },
    screen(next) {
      path = next;
      add({});
    },
    track: (name, ...[data]) => add({ name, ...(data && { data }) }),
  };
}

/** The name of a screen, from its file. Anything filled in at run time, such as an id or an email address, is left out. */
export function screenPath(segments: readonly string[]) {
  const named = segments.filter((s) => !/^[([]/.test(s));
  return `/${named.join('/') || 'today'}`;
}
