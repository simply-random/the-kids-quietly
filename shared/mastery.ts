import { pickReview, updateReview, type AskedItem, type ReviewItem } from './review';
import { getGameMeta, type GameId, type StageId } from './stages';

export const MASTERY_KEY = 'the-kids-quietly-mastery-v3';
/** Bumped with the key and with backups whenever levels are renumbered. */
export const MASTERY_VERSION = 3;
const OLD_KEYS: readonly (readonly [version: number, key: string])[] = [
  [2, 'the-kids-quietly-mastery-v2'],
  [1, 'the-kids-quietly-mastery-v1'],
];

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
  /** Levels this child has played smoothly enough to move on from. */
  passed?: number[];
}

export interface RecentRound {
  tier: number;
  misses: number;
}

export const RECENT_ROUNDS_KEPT = 10;

export type MasteryStore = Record<string, Partial<Record<GameId, MasteryRecord>>>;

type LevelMap = Partial<Record<GameId, readonly number[]>>;

/** For each version, where its levels went in the next one, when levels were added in between. */
const LEVELS_MOVED: Record<number, LevelMap> = {
  1: { numbers: [1, 2, 4, 6], letters: [1, 3, 6, 8] },
  2: { numbers: [1, 2, 3, 4, 5, 6, 8, 9, 10, 11] },
};

/** Keeps every child at the skill they had reached, under its new level number. */
export function migrateFrom(version: number, store: MasteryStore): MasteryStore {
  let out = store;
  for (let v = version; v < MASTERY_VERSION; v++) out = moveLevels(out, LEVELS_MOVED[v]);
  return out;
}

function moveLevels(store: MasteryStore, moved: LevelMap): MasteryStore {
  const out: MasteryStore = {};
  for (const [profileId, games] of Object.entries(store)) {
    const next = { ...games };
    for (const [id, levels] of Object.entries(moved) as [GameId, readonly number[]][]) {
      const record = next[id];
      if (!record) continue;
      const tier = (t: number) => levels[Math.max(1, Math.min(levels.length, t)) - 1] ?? 1;
      next[id] = {
        ...record,
        tier: tier(record.tier),
        ...(record.recent && { recent: record.recent.map((r) => ({ ...r, tier: tier(r.tier) })) }),
        ...(record.review && { review: record.review.map((i) => ({ ...i, tier: tier(i.tier) })) }),
        ...(record.passed && { passed: record.passed.map(tier) }),
      };
    }
    out[profileId] = next;
  }
  return out;
}

export function loadStore(): MasteryStore {
  try {
    const raw = localStorage.getItem(MASTERY_KEY);
    if (raw) return JSON.parse(raw) as MasteryStore;
    for (const [version, key] of OLD_KEYS) {
      const old = localStorage.getItem(key);
      if (old) return migrateFrom(version, JSON.parse(old) as MasteryStore);
    }
    return {};
  } catch {
    return {};
  }
}

function saveStore(store: MasteryStore): void {
  try {
    localStorage.setItem(MASTERY_KEY, JSON.stringify(store));
    for (const [, key] of OLD_KEYS) localStorage.removeItem(key);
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

/**
 * Where there is one right answer among a few, the last choice left is always right, so raw misses
 * say little: guessing would look nearly smooth, and a child could never miss enough to step down.
 * Counts first try as 0, one slip as 2, and more as 4.
 */
export function weighMisses(misses: number): number {
  return misses === 0 ? 0 : misses === 1 ? 2 : 4;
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
  const misses = asked?.pickOne ? weighMisses(missesInRound) : missesInRound;
  // One muddled guess is not a struggle; two rounds running at this level are.
  const last = current.recent?.at(-1);
  const isStruggle = !asked?.pickOne || (last?.tier === current.tier && last.misses >= 4);
  // Something brought back from an easier level is practice: it moves the level neither up nor down.
  const result =
    roundTier < current.tier
      ? { next: { ...current, roundsCompleted: current.roundsCompleted + 1 }, steppedUp: false }
      : computeNextMastery(current, isStruggle ? misses : Math.min(misses, 3), meta.maxTier);
  const { next } = result;
  next.recent = [...(current.recent ?? []), { tier: roundTier, misses }].slice(-RECENT_ROUNDS_KEPT);
  const passed = new Set(current.passed);
  if (result.steppedUp || (roundTier === current.tier && next.smoothStreak >= 3)) passed.add(current.tier);
  if (next.tier < current.tier) passed.delete(current.tier);
  next.passed = [...passed].sort((a, b) => a - b);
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
