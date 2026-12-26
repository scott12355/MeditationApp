import type { Allowance } from '../lib/allowance';
import type { SessionStatus } from '../lib/today';
import { AuthError, NetworkError } from './cognito';

/** The backend answered, but couldn't do what was asked. */
export class ApiError extends Error {
  /** `code` tells apart the refusals a screen has its own answer for, such as `NoFreeMeditation`. */
  constructor(message: string, readonly code: string | null = null) {
    super(message);
    this.name = 'ApiError';
  }
}

export type Meditation = { id: string; createdAt: number; status: SessionStatus };
export type CheckIn = { day: string; notes: string; mood: number | null };
export type BreathingRecord = {
  id: string;
  techniqueId: number;
  techniqueName: string;
  startedAt: number;
  endedAt: number | null;
  completedCycles: number;
  totalCycles: number;
  seconds: number;
  completed: boolean;
  updatedAt: number;
};

const iso = (ms: number) => new Date(ms).toISOString();
const BREATHING_FIELDS = 'id techniqueId techniqueName startTime endTime completedCycles totalCycles duration isCompleted updatedAt';
const SESSION_FIELDS = 'sessionID userID timestamp status';

const toMeditation = (r: any): Meditation => ({ id: r.sessionID, createdAt: Number(r.timestamp), status: r.status });

export function createLucenApi(o: {
  url: string;
  token: () => Promise<string>;
  /** Swaps a refused token for a new one. Throws AuthError if the person has to sign in again. */
  refresh: (stale: string) => Promise<string>;
  fetch?: typeof fetch;
}) {
  const fetchImpl = o.fetch ?? fetch;

  async function send(token: string, query: string, variables: object) {
    let res: Response;
    try {
      res = await fetchImpl(o.url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ query, variables }),
      });
    } catch {
      throw new NetworkError();
    }
    if (res.status >= 500) throw new NetworkError('Lucen isn’t responding. Try again in a moment.');
    return { unauthorized: res.status === 401, json: await res.json().catch(() => ({})) };
  }

  async function gql<T = any>(query: string, variables: object): Promise<T> {
    const token = await o.token();
    let r = await send(token, query, variables);
    if (r.unauthorized) r = await send(await o.refresh(token), query, variables);
    if (r.unauthorized) throw new AuthError('Unauthorized', 'Sign in again to carry on.');
    if (r.json.errors?.length) throw new ApiError(r.json.errors[0].message ?? 'Something went wrong.', r.json.errors[0].errorType);
    if (!r.json.data) throw new ApiError('Something went wrong.');
    return r.json.data;
  }

  return {
    async meditations(userID: string) {
      const d = await gql(`query ($userID: ID!) { listUserMeditationSessions(userID: $userID) { ${SESSION_FIELDS} } }`, { userID });
      return (d.listUserMeditationSessions ?? []).filter(Boolean).map(toMeditation) as Meditation[];
    },
    /** `day` is the phone's date. `purchase` is Apple's proof of Lucen+, if there is one. */
    async createMeditation(userID: string, day: string, purchase: string | null) {
      const d = await gql(
        `mutation ($userID: ID!, $day: String, $purchase: String) { createMeditationSession(userID: $userID, day: $day, purchase: $purchase) { ${SESSION_FIELDS} } }`,
        { userID, day, purchase },
      );
      return toMeditation(d.createMeditationSession);
    },
    /** The free meditations left, and which AI they've agreed can be sent their moods and notes. */
    async allowance(userID: string): Promise<Allowance & { agreedWriter: string | null }> {
      const d = await gql('query ($userID: ID!) { getMeditationAllowance(userID: $userID) { freeLeft nextFreeDay agreedWriter } }', { userID });
      return d.getMeditationAllowance;
    },
    /** Null takes their agreement back. */
    async setAgreedWriter(userID: string, writer: string | null) {
      await gql('mutation ($userID: ID!, $writer: String) { setAgreedWriter(userID: $userID, writer: $writer) }', { userID, writer });
    },
    async status(sessionID: string): Promise<SessionStatus> {
      const d = await gql('query ($sessionID: ID!) { getMeditationSessionStatus(sessionID: $sessionID) { status errorMessage } }', { sessionID });
      return d.getMeditationSessionStatus.status;
    },
    /** A download link that works for an hour. */
    async audioUrl(sessionID: string): Promise<string> {
      const d = await gql('query ($sessionID: ID!) { getMeditationSessionPresignedUrl(sessionID: $sessionID) { presignedUrl } }', { sessionID });
      return d.getMeditationSessionPresignedUrl.presignedUrl;
    },
    async checkIns(userID: string) {
      const d = await gql('query ($userID: ID!) { listUserDailyInsights(userID: $userID) { date notes mood } }', { userID });
      return (d.listUserDailyInsights ?? []).filter(Boolean).map((r: any): CheckIn => ({ day: r.date, notes: r.notes ?? '', mood: r.mood ?? null })) as CheckIn[];
    },
    /** Replaces the whole day's entry, notes and mood together. */
    async saveCheckIn(userID: string, c: CheckIn) {
      await gql('mutation ($UserDailyInsightsInput: UserDailyInsightsInput!) { addUserDailyInsights(UserDailyInsightsInput: $UserDailyInsightsInput) { userID date } }', {
        UserDailyInsightsInput: { userID, date: c.day, notes: c.notes, mood: c.mood },
      });
    },
    async breathing(userID: string) {
      const all: BreathingRecord[] = [];
      let nextToken: string | null = null;
      do {
        const d: any = await gql(
          `query ($userID: ID!, $limit: Int, $nextToken: String) { listUserBreathingSessions(userID: $userID, limit: $limit, nextToken: $nextToken) { items { ${BREATHING_FIELDS} } nextToken } }`,
          { userID, limit: 100, nextToken },
        );
        const page = d.listUserBreathingSessions;
        for (const r of (page?.items ?? []).filter(Boolean)) {
          all.push({
            id: r.id, techniqueId: r.techniqueId, techniqueName: r.techniqueName,
            startedAt: Date.parse(r.startTime), endedAt: r.endTime ? Date.parse(r.endTime) : null,
            completedCycles: r.completedCycles, totalCycles: r.totalCycles, seconds: r.duration, completed: r.isCompleted, updatedAt: Date.parse(r.updatedAt),
          });
        }
        nextToken = page?.nextToken ?? null;
      } while (nextToken);
      return all;
    },
    /** Safe to repeat: the backend keys these by our own ids. */
    async syncBreathing(userID: string, sessions: BreathingRecord[]) {
      await gql('mutation ($sessions: [SyncBreathingSessionInput!]!) { syncBreathingSessions(sessions: $sessions) { id } }', {
        sessions: sessions.map((s) => ({
          id: s.id, userID, startTime: iso(s.startedAt), endTime: s.endedAt == null ? null : iso(s.endedAt),
          techniqueId: s.techniqueId, techniqueName: s.techniqueName, completedCycles: s.completedCycles, totalCycles: s.totalCycles,
          duration: s.seconds, isCompleted: s.completed, wasInterrupted: !s.completed, createdAt: iso(s.startedAt), updatedAt: iso(s.updatedAt),
        })),
      });
    },
    async deleteAccount(userID: string) {
      await gql('mutation ($userID: ID!) { deleteUserAccount(userID: $userID) { status } }', { userID });
    },
  };
}

export type LucenApi = ReturnType<typeof createLucenApi>;
