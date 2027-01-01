import type { ReactNode } from 'react';
import { WordPictureSvg, type ItemId } from '../../shared/WordPictures';
import type { GoodId } from './engine';

/** Things without a shared picture, in the same style. */
const DRAWN: Partial<Record<GoodId, ReactNode>> = {
  balloon: (
    <>
      <path d="M24 34 C20 39 28 41 24 47" fill="none" />
      <path d="M24 3 C34 3 38 11 38 17 C38 25 31 31 24 32 C17 31 10 25 10 17 C10 11 14 3 24 3 Z" fill="#e07a5f" />
      <path d="M24 32 L20 37 H28 Z" fill="#e07a5f" />
      <path d="M17 15 C17 11 19 9 22 8" fill="none" />
    </>
  ),
  candy: (
    <>
      <path d="M14 24 L3 15 V33 Z M34 24 L45 15 V33 Z" fill="#f2a65a" />
      <circle cx="24" cy="24" r="12" fill="#d9779b" />
      <path d="M17 15 C22 20 22 28 17 33 M25 12 C30 20 30 28 25 36" fill="none" />
    </>
  ),
  bread: (
    <>
      <path d="M10 42 V24 C3 21 4 8 15 8 H33 C44 8 45 21 38 24 V42 Z" fill="#c98a4b" />
      <path d="M15 37 V21 C10 19 11 13 16 13 H32 C37 13 38 19 33 21 V37 Z" fill="#f7e3c5" />
    </>
  ),
  coat: (
    <>
      <path d="M17 5 L7 11 L3 35 H11 L13 23 V44 H35 V23 L37 35 H45 L41 11 L31 5 Z" fill="#5b8def" />
      <path d="M17 5 L24 13 L31 5 M24 13 V44 M17 34 H20 M28 34 H31" fill="none" />
      <circle cx="27.5" cy="20" r="1.3" fill="currentColor" />
      <circle cx="27.5" cy="28" r="1.3" fill="currentColor" />
    </>
  ),
  shoes: (
    <>
      <path d="M8 6 H20 V14 C25 18 32 18 33 24 V27 H8 Z" fill="#8fa9c9" />
      <path d="M14 20 H26 V29 C31 33 43 32 44 39 V40 H14 Z" fill="#3d9970" />
      <path d="M13 39 H45 V44 H13 Z" fill="#f7e3c5" />
      <path d="M27 31 L31 28 M31 33 L35 30" fill="none" />
    </>
  ),
  soap: (
    <>
      <rect x="4" y="23" width="40" height="20" rx="8" fill="#9fd3a8" />
      <rect x="12" y="29" width="24" height="8" rx="4" fill="none" />
      <circle cx="15" cy="13" r="5" fill="#dcecff" />
      <circle cx="27" cy="9" r="4" fill="#dcecff" />
      <circle cx="35" cy="16" r="3" fill="#dcecff" />
    </>
  ),
};

export function GoodPicture({ good, size }: { good: GoodId; size: number }) {
  const drawn = DRAWN[good];
  if (!drawn) return <WordPictureSvg picture={{ set: 'item', id: good as ItemId }} size={size} />;
  return (
    <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      {drawn}
    </svg>
  );
}

/** Whether a thing has its own drawing here; the rest use the shared ones. */
export const isDrawnHere = (good: GoodId): boolean => !!DRAWN[good];

/** A play coin, worth one, unlike any real coin. */
export function PlayCoin({ size }: { size: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">
      <circle cx="12" cy="12" r="10.5" fill="#f2c84b" stroke="#2c2a29" strokeWidth="2" />
      <path d="M12 6l1.8 3.8 4.2.5-3.1 2.8.8 4.1L12 15.1l-3.7 2.1.8-4.1L6 10.3l4.2-.5z" fill="#fff3c4" stroke="#2c2a29" strokeWidth="1" strokeLinejoin="round" />
    </svg>
  );
}

export function PencilPack({ count }: { count: number }) {
  return (
    <svg viewBox="0 0 78 54" width="78" height="54" aria-hidden="true" stroke="#2c2a29" strokeWidth="1.5" strokeLinejoin="round">
      {Array.from({ length: count }, (_, i) => (
        <g key={i} transform={`translate(${39 - count * 6 + i * 12} 2)`}>
          <path d="M1 12 L6 1 L11 12 Z" fill="#f3dcb8" />
          <rect x="1" y="12" width="10" height="31" fill="#eab308" />
          <rect x="1" y="43" width="10" height="7" fill="#e07a5f" />
        </g>
      ))}
    </svg>
  );
}
