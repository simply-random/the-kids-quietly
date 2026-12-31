const SESSION_KEY = 'the-kids-quietly-session-v1';

export interface SessionState {
  profileId: string;
  roundsPlayed: number;
  startedAt: number;
}

export function loadSession(profileId: string): SessionState {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return { profileId, roundsPlayed: 0, startedAt: Date.now() };
    const parsed = JSON.parse(raw) as SessionState;
    if (parsed.profileId !== profileId) {
      return { profileId, roundsPlayed: 0, startedAt: Date.now() };
    }
    return parsed;
  } catch {
    return { profileId, roundsPlayed: 0, startedAt: Date.now() };
  }
}

export function incrementSessionRound(profileId: string): SessionState {
  const cur = loadSession(profileId);
  const next: SessionState = { ...cur, roundsPlayed: cur.roundsPlayed + 1 };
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
