import { useCallback, useEffect, useState } from 'react';
import { STICKER_IDS } from './Icons';
import { t } from './i18n';
import type { PageId, StageId } from './stages';

export const PROFILES_KEY = 'the-kids-quietly-profiles-v1';

export type AvatarId = 'fox' | 'bear' | 'owl' | 'turtle' | 'bunny' | 'whale';

export const AVATARS: readonly { id: AvatarId; emoji: string; label: string; color: string }[] = [
  { id: 'fox', emoji: '🦊', label: 'Fox', color: '#e07a5f' },
  { id: 'bear', emoji: '🐻', label: 'Bear', color: '#b07d62' },
  { id: 'owl', emoji: '🦉', label: 'Owl', color: '#6b7fa3' },
  { id: 'turtle', emoji: '🐢', label: 'Turtle', color: '#3d9970' },
  { id: 'bunny', emoji: '🐰', label: 'Bunny', color: '#d9779b' },
  { id: 'whale', emoji: '🐳', label: 'Whale', color: '#4a90d9' },
];

export interface ChildProfile {
  id: string;
  name: string;
  avatar: AvatarId;
  stage: StageId;
  speechEnabled: boolean;
  /** Rounds before a session ends calmly (0 = unlimited). */
  sessionRoundLimit: number;
  /** Minutes before a session ends calmly, instead of rounds (0 = go by rounds). */
  sessionMinutes: number;
  /** A grown-up picked the limit. Without this, 0 is only the old default, not a choice. */
  limitChosen?: boolean;
  /** Cards a parent has taken off the home page. */
  hiddenGames: PageId[];
  /** Collected sticker emojis earned from completing rounds. */
  stickers: string[];
}

export interface ProfileStore {
  activeId: string;
  profiles: ChildProfile[];
}

export const MAX_STICKERS = 500;
export const DEFAULT_ROUND_LIMIT = 5;

const DEFAULT_PROFILE: ChildProfile = {
  id: 'child-1',
  name: 'Little Explorer',
  avatar: 'fox',
  stage: 'early',
  speechEnabled: true,
  sessionRoundLimit: DEFAULT_ROUND_LIMIT,
  sessionMinutes: 0,
  hiddenGames: [],
  stickers: [],
};

const DEFAULT_NAMES = ['Little Explorer', 'New Explorer'] as const;

/** A child who was never named goes by the default name in the app's language. */
export function childName(profile: ChildProfile): string {
  const unnamed = DEFAULT_NAMES.find((n) => n === profile.name);
  return unnamed ? t(unnamed) : profile.name;
}

export function loadProfileStore(): ProfileStore {
  try {
    const raw = localStorage.getItem(PROFILES_KEY);
    if (!raw) return { activeId: DEFAULT_PROFILE.id, profiles: [DEFAULT_PROFILE] };
    const parsed = JSON.parse(raw) as Partial<ProfileStore>;
    if (!Array.isArray(parsed.profiles) || parsed.profiles.length === 0) {
      return { activeId: DEFAULT_PROFILE.id, profiles: [DEFAULT_PROFILE] };
    }
    const profiles = parsed.profiles.map((p) => ({
      ...DEFAULT_PROFILE,
      ...p,
      sessionRoundLimit: p.limitChosen || p.sessionRoundLimit ? p.sessionRoundLimit : DEFAULT_ROUND_LIMIT,
      hiddenGames: Array.isArray(p.hiddenGames) ? p.hiddenGames : [],
      stickers: Array.isArray(p.stickers) ? p.stickers : [],
    }));
    const activeId = profiles.some((p) => p.id === parsed.activeId) ? (parsed.activeId as string) : profiles[0].id;
    return { activeId, profiles };
  } catch {
    return { activeId: DEFAULT_PROFILE.id, profiles: [DEFAULT_PROFILE] };
  }
}

export function saveProfileStore(store: ProfileStore): void {
  try {
    localStorage.setItem(PROFILES_KEY, JSON.stringify(store));
    window.dispatchEvent(new Event('tkq-profiles-changed'));
  } catch {
    // ignore storage errors
  }
}

export function getActiveProfile(store: ProfileStore = loadProfileStore()): ChildProfile {
  return store.profiles.find((p) => p.id === store.activeId) ?? store.profiles[0] ?? DEFAULT_PROFILE;
}

export function awardSticker(profileId?: string): string {
  const store = loadProfileStore();
  const targetId = profileId ?? store.activeId;
  const profile = store.profiles.find((p) => p.id === targetId);
  // Follow on from the last sticker, so the kinds keep changing even once the jar is full.
  const last = STICKER_IDS.findIndex((s) => s === profile?.stickers.at(-1));
  const nextSticker = STICKER_IDS[(last + 1) % STICKER_IDS.length];
  const nextStore: ProfileStore = {
    ...store,
    profiles: store.profiles.map((p) =>
      p.id === targetId ? { ...p, stickers: [...p.stickers, nextSticker].slice(-MAX_STICKERS) } : p,
    ),
  };
  saveProfileStore(nextStore);
  return nextSticker;
}

export function useProfiles() {
  const [store, setStore] = useState<ProfileStore>(() => loadProfileStore());

  useEffect(() => {
    const sync = () => setStore(loadProfileStore());
    window.addEventListener('storage', sync);
    window.addEventListener('tkq-profiles-changed', sync);
    return () => {
      window.removeEventListener('storage', sync);
      window.removeEventListener('tkq-profiles-changed', sync);
    };
  }, []);

  const active = getActiveProfile(store);

  const updateActive = useCallback((patch: Partial<ChildProfile>) => {
    const cur = loadProfileStore();
    const next: ProfileStore = {
      ...cur,
      profiles: cur.profiles.map((p) => (p.id === cur.activeId ? { ...p, ...patch } : p)),
    };
    saveProfileStore(next);
    setStore(next);
  }, []);

  const switchProfile = useCallback((id: string) => {
    const cur = loadProfileStore();
    if (!cur.profiles.some((p) => p.id === id)) return;
    const next = { ...cur, activeId: id };
    saveProfileStore(next);
    setStore(next);
  }, []);

  const addProfile = useCallback((name: string, avatar: AvatarId, stage: StageId) => {
    const cur = loadProfileStore();
    const id = `child-${Date.now()}`;
    const created: ChildProfile = {
      ...DEFAULT_PROFILE,
      id,
      name: name.trim() || 'New Explorer',
      avatar,
      stage,
    };
    const next: ProfileStore = {
      activeId: id,
      profiles: [...cur.profiles, created],
    };
    saveProfileStore(next);
    setStore(next);
  }, []);

  const deleteProfile = useCallback((id: string) => {
    const cur = loadProfileStore();
    if (cur.profiles.length <= 1) return;
    const remaining = cur.profiles.filter((p) => p.id !== id);
    const next: ProfileStore = {
      activeId: cur.activeId === id ? remaining[0].id : cur.activeId,
      profiles: remaining,
    };
    saveProfileStore(next);
    setStore(next);
  }, []);

  return { store, active, updateActive, switchProfile, addProfile, deleteProfile };
}
