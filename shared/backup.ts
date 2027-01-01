import { SOUND_KEY, type SoundMode } from './audio';
import { getLang, LANGUAGES, type Lang } from './i18n';
import { loadStore, MASTERY_KEY, MASTERY_VERSION, migrateFrom, RECENT_ROUNDS_KEPT, type MasteryRecord, type MasteryStore } from './mastery';
import { AVATARS, loadProfileStore, MAX_STICKERS, PROFILES_KEY, type ChildProfile, type ProfileStore } from './profiles';
import { MAX_REVIEW_ITEMS, REVIEW_GAPS, REVIEW_KEY_PATTERN } from './review';
import { GAME_CATALOG, PAGE_IDS, STAGE_LIST, type GameId } from './stages';
import { THEME_KEY, type ThemeMode } from './theme';

const APP_ID = 'the-kids-quietly';
const THEMES: readonly ThemeMode[] = ['paper', 'bedtime', 'eink', 'auto'];
const SOUNDS: readonly SoundMode[] = ['on', 'soft', 'off'];

export interface Backup {
  app: typeof APP_ID;
  version: typeof MASTERY_VERSION;
  exportedAt: string;
  profiles: ProfileStore;
  mastery: MasteryStore;
  theme?: ThemeMode;
  sound?: SoundMode;
  language?: Lang;
}

export function createBackup(): Backup {
  return {
    app: APP_ID,
    version: MASTERY_VERSION,
    exportedAt: new Date().toISOString(),
    profiles: loadProfileStore(),
    mastery: loadStore(),
    theme: THEMES.find((t) => t === localStorage.getItem(THEME_KEY)),
    sound: SOUNDS.find((s) => s === localStorage.getItem(SOUND_KEY)),
    language: getLang(),
  };
}

/** Phones offer the share sheet (save to Files, send on); elsewhere, and if that is unavailable, download. */
export async function saveBackup(): Promise<void> {
  const now = new Date();
  const day = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
  const name = `the-kids-quietly-backup-${day}.json`;
  const file = new File([JSON.stringify(createBackup(), null, 2)], name, { type: 'application/json' });

  if (window.matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return;
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return; // closed by the grown-up
    }
  }

  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  // Some browsers read the file after the click returns.
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

type Loose = Record<string, unknown>;
const isObject = (v: unknown): v is Loose => typeof v === 'object' && v !== null && !Array.isArray(v);
const wholeNumber = (v: unknown, max = 1_000_000) =>
  typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(max, Math.floor(v))) : 0;

function readProfile(raw: unknown): ChildProfile | null {
  if (!isObject(raw)) return null;
  const { id, name, avatar, stage } = raw;
  if (typeof id !== 'string' || !/^[a-z0-9-]{1,64}$/i.test(id)) return null;
  const known = STAGE_LIST.find((s) => s.id === stage);
  if (!known) return null;
  return {
    id,
    name: (typeof name === 'string' && name.trim().slice(0, 40)) || 'Little Explorer',
    avatar: AVATARS.find((a) => a.id === avatar)?.id ?? 'fox',
    stage: known.id,
    speechEnabled: raw.speechEnabled !== false,
    sessionRoundLimit: wholeNumber(raw.sessionRoundLimit, 100),
    sessionMinutes: wholeNumber(raw.sessionMinutes, 120),
    ...(raw.limitChosen === true && { limitChosen: true }),
    hiddenGames: PAGE_IDS.filter((g) => Array.isArray(raw.hiddenGames) && raw.hiddenGames.includes(g)),
    stickers: Array.isArray(raw.stickers)
      ? raw.stickers.filter((s): s is string => typeof s === 'string').slice(-MAX_STICKERS)
      : [],
  };
}

function readRecord(raw: unknown, maxTier: number): MasteryRecord | null {
  if (!isObject(raw) || typeof raw.tier !== 'number') return null;
  const tier = (v: unknown) => Math.max(1, wholeNumber(v, maxTier));
  const record: MasteryRecord = {
    tier: tier(raw.tier),
    smoothStreak: wholeNumber(raw.smoothStreak),
    roundsCompleted: wholeNumber(raw.roundsCompleted),
  };
  if (Array.isArray(raw.recent)) {
    record.recent = raw.recent
      .filter(isObject)
      .slice(-RECENT_ROUNDS_KEPT)
      .map((r) => ({ tier: tier(r.tier), misses: wholeNumber(r.misses) }));
  }
  if (Array.isArray(raw.review)) {
    record.review = raw.review
      .filter(isObject)
      .filter((i) => typeof i.key === 'string' && REVIEW_KEY_PATTERN.test(i.key))
      .slice(-MAX_REVIEW_ITEMS)
      .map((i) => ({
        tier: tier(i.tier),
        key: i.key as string,
        step: wholeNumber(i.step, REVIEW_GAPS.length - 1),
        last: wholeNumber(i.last, record.roundsCompleted),
      }));
  }
  if (Array.isArray(raw.passed)) {
    record.passed = [...new Set(raw.passed.map(tier))].sort((a, b) => a - b);
  }
  if (Array.isArray(raw.taught)) record.taught = [...new Set(raw.taught.map(tier))].sort((a, b) => a - b);
  if (typeof raw.chosen === 'number') record.chosen = tier(raw.chosen);
  if (typeof raw.atLevel === 'number') record.atLevel = wholeNumber(raw.atLevel, record.roundsCompleted);
  if (typeof raw.lastReview === 'number') record.lastReview = wholeNumber(raw.lastReview, record.roundsCompleted);
  if (typeof raw.lastPlayed === 'number' && raw.lastPlayed > 0) record.lastPlayed = raw.lastPlayed;
  return record;
}

/** Reads a backup file, keeping only what this app understands. Null when it is not one of ours. */
export function parseBackup(text: string): Backup | null {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return null;
  }
  if (!isObject(raw) || raw.app !== APP_ID || !isObject(raw.profiles)) return null;
  const version = [1, 2, 3, 4, 5, 6, MASTERY_VERSION].find((v) => v === raw.version);
  if (!version) return null;

  const listed = Array.isArray(raw.profiles.profiles) ? raw.profiles.profiles : [];
  const byId = new Map<string, ChildProfile>();
  for (const item of listed) {
    const profile = readProfile(item);
    if (profile && !byId.has(profile.id)) byId.set(profile.id, profile);
  }
  const profiles = [...byId.values()];
  if (profiles.length === 0) return null;

  const mastery: MasteryStore = {};
  const rawMastery = isObject(raw.mastery) ? raw.mastery : {};
  for (const { id } of profiles) {
    const rawGames = rawMastery[id];
    if (!isObject(rawGames)) continue;
    const games: Partial<Record<GameId, MasteryRecord>> = {};
    for (const game of GAME_CATALOG) {
      const record = readRecord(rawGames[game.id], game.maxTier);
      if (record) games[game.id] = record;
    }
    mastery[id] = games;
  }

  const activeId = profiles.find((p) => p.id === (raw.profiles as Loose).activeId)?.id ?? profiles[0].id;
  return {
    app: APP_ID,
    version: MASTERY_VERSION,
    exportedAt: typeof raw.exportedAt === 'string' ? raw.exportedAt : '',
    profiles: { activeId, profiles },
    mastery: migrateFrom(version, mastery),
    theme: THEMES.find((t) => t === raw.theme),
    sound: SOUNDS.find((s) => s === raw.sound),
    language: LANGUAGES.find((l) => l.id === raw.language)?.id,
  };
}

/** Replaces everything on this device. If any part cannot be saved, puts the old data back. */
export function restoreBackup(backup: Backup): boolean {
  const next: [string, string | undefined][] = [
    [PROFILES_KEY, JSON.stringify(backup.profiles)],
    [MASTERY_KEY, JSON.stringify(backup.mastery)],
    [THEME_KEY, backup.theme],
    [SOUND_KEY, backup.sound],
  ];
  try {
    const before = next.map(([key]) => [key, localStorage.getItem(key)] as const);
    try {
      for (const [key, value] of next) if (value !== undefined) localStorage.setItem(key, value);
    } catch {
      for (const [key, value] of before) {
        if (value === null) localStorage.removeItem(key);
        else localStorage.setItem(key, value);
      }
      return false;
    }
  } catch {
    return false;
  }
  window.dispatchEvent(new Event('tkq-profiles-changed'));
  return true;
}
