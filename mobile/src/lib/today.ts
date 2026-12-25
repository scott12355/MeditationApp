import { dayKey } from './dates';

export type SessionStatus = 'REQUESTED' | 'COMPLETED' | 'FAILED';
type Session = { id: string; status: SessionStatus; createdAt: number };

const rank: Record<SessionStatus, number> = { COMPLETED: 2, REQUESTED: 1, FAILED: 0 };

/** The one meditation to show for a day: a finished one if there is one, then one still being made. */
export function sessionForDay<T extends Session>(sessions: T[], day: string): T | null {
  return (
    sessions
      .filter((s) => dayKey(new Date(s.createdAt)) === day)
      .sort((a, b) => rank[b.status] - rank[a.status] || b.createdAt - a.createdAt)[0] ?? null
  );
}

export type CreationBlock = 'exists' | 'notes' | 'premium' | 'offline' | 'permission';

export function creationBlock(s: { online: boolean; premium: boolean; notes: string; aiAllowed: boolean; session: Session | null }): CreationBlock | null {
  if (s.session && s.session.status !== 'FAILED') return 'exists';
  if (!s.notes.trim()) return 'notes';
  if (!s.premium) return 'premium';
  if (!s.online) return 'offline';
  if (!s.aiAllowed) return 'permission';
  return null;
}
