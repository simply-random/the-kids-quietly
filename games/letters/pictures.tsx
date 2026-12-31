import type { ReactNode } from 'react';
import type { ItemId } from './engine';

const ITEM_ART: Record<ItemId, ReactNode> = {
  cup: (
    <>
      <path d="M32 19 H36 A6 6 0 0 1 36 32 H32" fill="none" strokeWidth="3" />
      <path d="M9 14 H33 V31 A9 9 0 0 1 24 40 H18 A9 9 0 0 1 9 31 Z" fill="#5b8def" />
    </>
  ),
  hat: (
    <>
      <path d="M14 8 H34 V33 H14 Z" fill="#6b7fa3" />
      <path d="M14 25 H34 V32 H14 Z" fill="#e07a5f" />
      <rect x="4" y="32" width="40" height="7" rx="3.5" fill="#6b7fa3" />
    </>
  ),
  key: (
    <>
      <path d="M22 21 H44 V31 H38 V27 H34 V31 H29 V27 H22 Z" fill="#eab308" />
      <circle cx="14" cy="24" r="10" fill="#eab308" />
      <circle cx="12" cy="24" r="3.5" fill="var(--bg-elevated)" />
    </>
  ),
  egg: <path d="M24 5 C33 5 39 19 39 28 A15 15 0 0 1 9 28 C9 19 15 5 24 5 Z" fill="#f7e3c5" />,
  bus: (
    <>
      <rect x="4" y="11" width="40" height="25" rx="5" fill="#eab308" />
      <path d="M9 16 H17 V24 H9 Z M20 16 H28 V24 H20 Z M31 16 H39 V24 H31 Z" fill="#dcecff" />
      <circle cx="14" cy="37" r="5" fill="#6f6860" />
      <circle cx="34" cy="37" r="5" fill="#6f6860" />
    </>
  ),
  ball: (
    <>
      <circle cx="24" cy="24" r="18" fill="#5b8def" />
      <path d="M24 6 C14 14 14 34 24 42 C34 34 34 14 24 6 Z" fill="#eab308" />
    </>
  ),
  book: (
    <>
      <path d="M24 13 C18 8 10 8 4 10 V38 C10 36 18 36 24 41 C30 36 38 36 44 38 V10 C38 8 30 8 24 13 Z" fill="#e07a5f" />
      <path d="M24 13 V41 M9 17 C13 16 16 17 19 19 M9 24 C13 23 16 24 19 26 M39 17 C35 16 32 17 29 19 M39 24 C35 23 32 24 29 26" fill="none" />
    </>
  ),
  kite: (
    <>
      <path d="M24 35 C18 39 30 42 24 47" fill="none" />
      <polygon points="24,3 39,18 24,36 9,18" fill="#d9779b" />
      <path d="M24 3 V36 M9 18 H39" />
    </>
  ),
  bell: (
    <>
      <circle cx="24" cy="39" r="4.5" fill="#b07d62" />
      <path d="M24 6 C14 6 13 16 13 24 C13 30 8 32 8 37 H40 C40 32 35 30 35 24 C35 16 34 6 24 6 Z" fill="#eab308" />
    </>
  ),
  cake: (
    <>
      <path d="M24 5 C28 9 26 12 24 12 C22 12 20 9 24 5 Z" fill="#f2a65a" />
      <rect x="22" y="12" width="4" height="10" fill="#5b8def" />
      <rect x="6" y="22" width="36" height="20" rx="3" fill="#f7e3c5" />
      <path d="M6 25 A3 3 0 0 1 9 22 H39 A3 3 0 0 1 42 25 V29 C38 34 34 34 30 29 C26 34 22 34 18 29 C14 34 10 34 6 29 Z" fill="#d9779b" />
    </>
  ),
  boat: (
    <>
      <polygon points="26,5 41,28 26,28" fill="#f7e3c5" />
      <polygon points="21,11 8,28 21,28" fill="#e07a5f" />
      <path d="M5 32 H43 L36 42 H12 Z" fill="#b07d62" />
      <path d="M23.5 4 V32" strokeWidth="3" />
    </>
  ),
  door: (
    <>
      <rect x="11" y="4" width="26" height="40" rx="2" fill="#b07d62" />
      <path d="M16 9 H32 V21 H16 Z M16 26 H32 V39 H16 Z" fill="none" />
      <circle cx="33.5" cy="24" r="1.8" fill="#eab308" />
    </>
  ),
  lamp: (
    <>
      <path d="M24 24 V39" strokeWidth="4" />
      <path d="M16 6 H32 L40 25 H8 Z" fill="#eab308" />
      <rect x="13" y="38" width="22" height="5" rx="2.5" fill="#6b7fa3" />
    </>
  ),
  drum: (
    <>
      <path d="M7 15 V34 A17 7 0 0 0 41 34 V15" fill="#e07a5f" />
      <path d="M7 19 L15 39 L24 22 L33 39 L41 19" fill="none" />
      <ellipse cx="24" cy="15" rx="17" ry="7" fill="#f7e3c5" />
    </>
  ),
  house: (
    <>
      <path d="M24 5 L44 23 H38 V43 H10 V23 H4 Z" fill="#e07a5f" />
      <path d="M20 43 V31 H28 V43 Z" fill="#b07d62" />
    </>
  ),
};

export function ItemSvg({ id, size }: { id: ItemId; size: number }) {
  return (
    <svg
      viewBox="0 0 48 48"
      width={size}
      height={size}
      stroke="currentColor"
      strokeWidth="2"
      strokeLinejoin="round"
      strokeLinecap="round"
      aria-hidden="true"
    >
      {ITEM_ART[id]}
    </svg>
  );
}
