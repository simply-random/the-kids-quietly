import { pickReview, updateReview, type AskedItem, type ReviewItem } from './review';
import { getGameMeta, type GameId, type StageId } from './stages';

export const MASTERY_KEY = 'the-kids-quietly-mastery-v1';

export interface MasteryRecord {
  tier: number;
  smoothStreak: number;
  roundsCompleted: number;
  /** Latest rounds, oldest first, for the Parent Corner summary. */
  recent?: RecentRound[];
  /** When the last round was finished (ms). */
  lastPlayed?: number;
  /** Things to bring back, because the child stumbled on them. */
  review?: ReviewItem[];
  /** Round count when something was last brought back. */
  lastReview?: number;
}

export interface RecentRound {
  tier: number;
  misses: number;
}

export const RECENT_ROUNDS_KEPT = 10;

export type MasteryStore = Record<string, Partial<Record<GameId, MasteryRecord>>>;

export function loadStore(): MasteryStore {
  try {
    const raw = localStorage.getItem(MASTERY_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as MasteryStore;
  } catch {
    return {};
  }
}

function saveStore(store: MasteryStore): void {
  try {
    localStorage.setItem(MASTERY_KEY, JSON.stringify(store));
  } catch {
    // ignore storage errors
  }
}

export function getInitialTier(
  profileId: string,
  stage: StageId,
  gameId: GameId,
): number {
  const meta = getGameMeta(gameId);
  const store = loadStore();
  const saved = store[profileId]?.[gameId];
  if (saved && saved.tier >= 1 && saved.tier <= meta.maxTier) {
    return saved.tier;
  }
  return meta.defaultTierByStage[stage];
}

export function getMasteryRecord(profileId: string, stage: StageId, gameId: GameId): MasteryRecord {
  const store = loadStore();
  const saved = store[profileId]?.[gameId];
  if (saved) return saved;
  return {
    tier: getGameMeta(gameId).defaultTierByStage[stage],
    smoothStreak: 0,
    roundsCompleted: 0,
  };
}

/**
 * Pure adaptive step calculation:
 * - 3 smooth rounds (<= 1 miss) in a row gently steps up one tier (up to maxTier).
 * - Heavy struggle (>= 4 misses) resets the smooth streak and steps down 1 tier if above 1.
 */
export function computeNextMastery(
  current: MasteryRecord,
  missesInRound: number,
  maxTier: number,
): { next: MasteryRecord; steppedUp: boolean } {
  const roundsCompleted = current.roundsCompleted + 1;

  if (missesInRound <= 1) {
    const nextStreak = current.smoothStreak + 1;
    if (nextStreak >= 3 && current.tier < maxTier) {
      return {
        next: { tier: current.tier + 1, smoothStreak: 0, roundsCompleted },
        steppedUp: true,
      };
    }
    return {
      next: { tier: current.tier, smoothStreak: nextStreak, roundsCompleted },
      steppedUp: false,
    };
  }

  if (missesInRound >= 4 && current.tier > 1) {
    return {
      next: { tier: current.tier - 1, smoothStreak: 0, roundsCompleted },
      steppedUp: false,
    };
  }

  return {
    next: { tier: current.tier, smoothStreak: 0, roundsCompleted },
    steppedUp: false,
  };
}

export function recordRoundCompletion(
  profileId: string,
  stage: StageId,
  gameId: GameId,
  missesInRound: number,
  asked?: AskedItem,
): { next: MasteryRecord; steppedUp: boolean } {
  const meta = getGameMeta(gameId);
  const store = loadStore();
  const current = store[profileId]?.[gameId] ?? {
    tier: meta.defaultTierByStage[stage],
    smoothStreak: 0,
    roundsCompleted: 0,
  };
  const roundTier = asked?.tier ?? current.tier;
  // Something brought back from an easier level is practice: it moves the level neither up nor down.
  const result =
    roundTier < current.tier
      ? { next: { ...current, roundsCompleted: current.roundsCompleted + 1 }, steppedUp: false }
      : computeNextMastery(current, missesInRound, meta.maxTier);
  const { next } = result;
  next.recent = [...(current.recent ?? []), { tier: roundTier, misses: missesInRound }].slice(-RECENT_ROUNDS_KEPT);
  if (asked) {
    const { items, wasReview } = updateReview(current.review ?? [], asked, next.roundsCompleted);
    // Far below the child's level now, so no longer worth asking.
    next.review = items.filter((i) => i.tier >= next.tier - 1);
    next.lastReview = wasReview ? next.roundsCompleted : current.lastReview;
  }
  result.next.lastPlayed = Date.now();
  store[profileId] = {
    ...(store[profileId] ?? {}),
    [gameId]: result.next,
  };
  saveStore(store);
  return result;
}

/** What to bring back in the next round, if anything is due. */
export function nextReview(
  profileId: string,
  gameId: GameId,
  tier: number,
  avoidKey?: string,
): ReviewItem | undefined {
  const record = loadStore()[profileId]?.[gameId];
  return record && pickReview(record, tier, avoidKey);
}

/** Moves every game a child has played to the new stage's default tier, keeping their round counts. */
export function resetTiersForStage(profileId: string, stage: StageId): void {
  const store = loadStore();
  const played = store[profileId];
  if (!played) return;
  const next: Partial<Record<GameId, MasteryRecord>> = {};
  for (const [id, record] of Object.entries(played) as [GameId, MasteryRecord][]) {
    next[id] = {
      ...record,
      tier: getGameMeta(id).defaultTierByStage[stage],
      smoothStreak: 0,
      review: undefined,
    };
  }
  store[profileId] = next;
  saveStore(store);
}

export function setManualTier(profileId: string, gameId: GameId, tier: number): void {
  const meta = getGameMeta(gameId);
  const clamped = Math.max(1, Math.min(meta.maxTier, tier));
  const store = loadStore();
  const prev = store[profileId]?.[gameId];
  store[profileId] = {
    ...(store[profileId] ?? {}),
    [gameId]: {
      ...prev,
      tier: clamped,
      smoothStreak: 0,
      roundsCompleted: prev?.roundsCompleted ?? 0,
    },
  };
  saveStore(store);
}

/** Clears a removed child's levels and history. */
export function forgetProfile(profileId: string): void {
  const store = loadStore();
  delete store[profileId];
  saveStore(store);
}
