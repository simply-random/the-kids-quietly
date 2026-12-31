const SESSION_KEY = 'the-kids-quietly-session-v1';
/** A break this long starts a new session. Phones can keep a page open for days. */
export const SESSION_BREAK_MS = 60 * 60 * 1000;

export interface SessionState {
  profileId: string;
  roundsPlayed: number;
  startedAt: number;
  /** When the last round was finished (ms). */
  lastRoundAt?: number;
}

export function loadSession(profileId: string): SessionState {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return { profileId, roundsPlayed: 0, startedAt: Date.now() };
    const parsed = JSON.parse(raw) as SessionState;
    const isStale = Date.now() - (parsed.lastRoundAt ?? parsed.startedAt) >= SESSION_BREAK_MS;
    if (parsed.profileId !== profileId || isStale) {
      return { profileId, roundsPlayed: 0, startedAt: Date.now() };
    }
    return parsed;
  } catch {
    return { profileId, roundsPlayed: 0, startedAt: Date.now() };
  }
}

export function incrementSessionRound(profileId: string): SessionState {
  const cur = loadSession(profileId);
  const next: SessionState = { ...cur, roundsPlayed: cur.roundsPlayed + 1, lastRoundAt: Date.now() };
  try {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function resetSession(profileId: string): SessionState {
  const next: SessionState = { profileId, roundsPlayed: 0, startedAt: Date.now() };
  try {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function isSessionLimitReached(profileId: string, limit: number): boolean {
  if (limit <= 0) return false;
  return loadSession(profileId).roundsPlayed >= limit;
}
