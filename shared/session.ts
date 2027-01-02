const SESSION_KEY = 'the-kids-quietly-session-v2';
/** A break this long starts a new session. Phones can keep a page open for days. */
export const SESSION_BREAK_MS = 60 * 60 * 1000;
/** Once the time is up, a round that has started may still be finished, for this long at most. */
export const LAST_ROUND_MS = 2 * 60 * 1000;
const MINUTE_MS = 60 * 1000;

export interface SessionState {
  roundsPlayed: number;
  /** Time spent with a game open and showing. Only counted for children with a time limit. */
  playedMs: number;
  /** What `playedMs` was when the last round was finished. */
  playedAtRound: number;
  /** When the child last played (ms). */
  lastAt: number;
}

const isFresh = (s: SessionState | undefined): s is SessionState => !!s && Date.now() - s.lastAt < SESSION_BREAK_MS;
const newSession = (): SessionState => ({ roundsPlayed: 0, playedMs: 0, playedAtRound: 0, lastAt: Date.now() });

/** Kept for each child, and through closing the app: only a break or a grown-up starts a new session. */
function loadAll(): Record<string, SessionState> {
  try {
    const all = JSON.parse(localStorage.getItem(SESSION_KEY) ?? '{}') as Record<string, SessionState>;
    return Object.fromEntries(Object.entries(all).filter(([, s]) => isFresh(s)));
  } catch {
    return {};
  }
}

function save(profileId: string, next: SessionState): void {
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify({ ...loadAll(), [profileId]: next }));
  } catch {
    // ignore
  }
}

export const loadSession = (profileId: string): SessionState => loadAll()[profileId] ?? newSession();

export function incrementSessionRound(profileId: string): void {
  const cur = loadSession(profileId);
  save(profileId, { ...cur, roundsPlayed: cur.roundsPlayed + 1, playedAtRound: cur.playedMs, lastAt: Date.now() });
}

export function addPlayTime(profileId: string, ms: number): void {
  const cur = loadSession(profileId);
  save(profileId, { ...cur, playedMs: cur.playedMs + ms, lastAt: Date.now() });
}

export const resetSession = (profileId: string): void => save(profileId, newSession());

export function isSessionLimitReached(profileId: string, limit: number): boolean {
  return limit > 0 && loadSession(profileId).roundsPlayed >= limit;
}

/** Whole minutes still to play, 0 once the time is up. */
export function minutesLeft(profileId: string, minutes: number): number {
  return Math.max(0, Math.ceil(minutes - loadSession(profileId).playedMs / MINUTE_MS));
}

/** Nothing new may be started: the session is the same one in every game and on the home page. */
export function isSessionOver(child: { id: string; sessionMinutes: number; sessionRoundLimit: number }): boolean {
  return child.sessionMinutes > 0
    ? isTimeUp(child.id, child.sessionMinutes, false)
    : isSessionLimitReached(child.id, child.sessionRoundLimit);
}

/** `hasRounds` is off for pages without rounds to finish: those stop when the time is up. */
export function isTimeUp(profileId: string, minutes: number, hasRounds = true): boolean {
  const { playedMs, playedAtRound } = loadSession(profileId);
  const end = minutes * MINUTE_MS;
  if (minutes <= 0 || playedMs < end) return false;
  return !hasRounds || playedAtRound >= end || playedMs >= end + LAST_ROUND_MS;
}
