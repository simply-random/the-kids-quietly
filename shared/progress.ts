import { t, type TextKey } from './i18n';
import { getMasteryRecord, type MasteryRecord } from './mastery';
import { GAME_CATALOG, type GameCatalogEntry, type StageId } from './stages';

export type ProgressStatus = 'few' | 'smooth' | 'practicing' | 'tricky';

export const STATUS_LABELS: Record<ProgressStatus, TextKey> = {
  few: 'New to this level',
  smooth: 'Going smoothly',
  practicing: 'Practicing',
  tricky: 'Finding it tricky',
};

/** Judged on the last five rounds at the current level, once there are at least three. */
export function progressStatus(record: MasteryRecord): ProgressStatus {
  const rounds = (record.recent ?? []).filter((r) => r.tier === record.tier).slice(-5);
  if (rounds.length < 3) return 'few';
  const average = rounds.reduce((sum, r) => sum + r.misses, 0) / rounds.length;
  if (average <= 1) return 'smooth';
  return average >= 3 ? 'tricky' : 'practicing';
}

export function lastPlayedLabel(lastPlayed: number | undefined, now = Date.now()): string {
  if (!lastPlayed) return '';
  const midnight = (ms: number) => new Date(ms).setHours(0, 0, 0, 0);
  const days = Math.round((midnight(now) - midnight(lastPlayed)) / 86_400_000);
  if (days <= 0) return t('today');
  return days === 1 ? t('yesterday') : t('{n} days ago', { n: days });
}

/** What a child is practicing now, and what they have moved on from (newest first). */
export function skillSummary(game: GameCatalogEntry, record: MasteryRecord): { now: string | null; done: string[] } {
  const passed = record.passed ?? [];
  return {
    now: passed.includes(record.tier) ? null : game.skills[record.tier - 1],
    done: [...passed].reverse().map((tier) => game.skills[tier - 1]),
  };
}

export interface GameProgress {
  game: GameCatalogEntry;
  record: MasteryRecord;
  status: ProgressStatus;
}

/** Every game this child has finished a round of, most recently played first. */
export function getProgress(profileId: string, stage: StageId): GameProgress[] {
  return GAME_CATALOG.flatMap((game) => {
    const record = getMasteryRecord(profileId, stage, game.id);
    return record.roundsCompleted > 0 ? [{ game, record, status: progressStatus(record) }] : [];
  }).sort((a, b) => (b.record.lastPlayed ?? 0) - (a.record.lastPlayed ?? 0));
}
