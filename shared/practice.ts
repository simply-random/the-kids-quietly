import { getGameMeta, type GameId } from './stages';

/**
 * A level opened from the All levels page, as in numbers/#level=5. Rounds played this way leave the
 * child's own level, history and missed items alone. It is kept in the address after "#", so it
 * survives a reload and the offline copy of the page still matches.
 */
export function practiceTier(gameId: GameId): number | null {
  const level = Number(/^#level=(\d{1,2})$/.exec(globalThis.location?.hash ?? '')?.[1]);
  return level >= 1 && level <= getGameMeta(gameId).maxTier ? level : null;
}

export const practiceHash = (tier: number): string => `#level=${tier}`;

/** Moves to another level without leaving practice. */
export function setPracticeTier(tier: number): void {
  history.replaceState(null, '', practiceHash(tier));
}

/** The home page address that opens the All levels page, for ages that need no grown-up check. */
export const ALL_LEVELS_HASH = '#levels';
