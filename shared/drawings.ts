/** Free drawings a child chose to keep, as lines rather than images, on this device only. */
export type Spot = readonly [x: number, y: number];

export interface Mark {
  color: string;
  /** Part of the paper's width, so a drawing keeps its looks when the screen turns. */
  width: number;
  points: Spot[];
}

export interface Drawing {
  id: string;
  /** The paper's height for a width of 1. */
  tall: number;
  marks: readonly Mark[];
}

export const DRAWINGS_KEY = 'the-kids-quietly-drawings-v1';
/** A few, so choosing stays part of it. */
export const MAX_DRAWINGS = 6;
/** For everyone together. Browsers allow about 5 million, and levels and stickers need their share. */
export const MAX_SAVED_LENGTH = 1_500_000;

type Store = Record<string, Drawing[]>;

const isSpot = (p: unknown): p is Spot => Array.isArray(p) && p.length === 2 && p.every((n) => Number.isFinite(n));
const isMark = (m: Mark | null): m is Mark =>
  !!m && typeof m.color === 'string' && Number.isFinite(m.width) && Array.isArray(m.points) && m.points.every(isSpot);
const isDrawing = (d: Drawing | null): d is Drawing =>
  !!d && typeof d.id === 'string' && Number.isFinite(d.tall) && d.tall > 0 && Array.isArray(d.marks) && d.marks.every(isMark);

function loadAll(): Store {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(DRAWINGS_KEY) ?? '{}');
    if (!raw || typeof raw !== 'object') return {};
    return Object.fromEntries(
      Object.entries(raw).map(([id, list]) => [id, Array.isArray(list) ? list.filter(isDrawing).slice(0, MAX_DRAWINGS) : []]),
    );
  } catch {
    return {};
  }
}

function saveAll(store: Store): boolean {
  const text = JSON.stringify(store);
  if (text.length > MAX_SAVED_LENGTH) return false;
  try {
    localStorage.setItem(DRAWINGS_KEY, text);
    return true;
  } catch {
    return false;
  }
}

/** Leaves out points too close together to see, and digits that do not show. */
export function slim(mark: Mark): Mark {
  const round = (n: number) => Math.round(n * 1000) / 1000;
  const points: Spot[] = [];
  mark.points.forEach(([x, y], i) => {
    const last = points.at(-1);
    if (last && i < mark.points.length - 1 && Math.hypot(x - last[0], y - last[1]) < 0.004) return;
    points.push([round(x), round(y)]);
  });
  return { ...mark, points };
}

/** Newest first. */
export const loadDrawings = (profileId: string): Drawing[] => loadAll()[profileId] ?? [];

/** False when there is no room. `children` are the profiles on this device; anyone else's are dropped. */
export function keepDrawing(profileId: string, marks: readonly Mark[], tall: number, children: readonly string[]): boolean {
  const store = Object.fromEntries(Object.entries(loadAll()).filter(([id]) => children.includes(id)));
  const mine = store[profileId] ?? [];
  if (mine.length >= MAX_DRAWINGS) return false;
  const taken = mine.map((d) => Number(d.id));
  const id = String(Math.max(0, ...taken) + 1);
  return saveAll({ ...store, [profileId]: [{ id, tall, marks: marks.map(slim) }, ...mine] });
}

export function throwAway(profileId: string, drawingId: string): void {
  const store = loadAll();
  saveAll({ ...store, [profileId]: (store[profileId] ?? []).filter((d) => d.id !== drawingId) });
}

export function forgetDrawings(profileId: string): void {
  const store = loadAll();
  delete store[profileId];
  saveAll(store);
}
