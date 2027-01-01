import type { ReactNode } from 'react';
import { AvatarSvg, StickerSvg, type StickerId } from './Icons';
import type { AvatarId } from './profiles';

/** Everyday things drawn below. In Letters & Words the id is also the word. */
export type ItemId =
  | 'cup'
  | 'hat'
  | 'key'
  | 'egg'
  | 'bus'
  | 'ball'
  | 'book'
  | 'kite'
  | 'bell'
  | 'cake'
  | 'boat'
  | 'door'
  | 'lamp'
  | 'drum'
  | 'house'
  | 'cat'
  | 'mountain'
  | 'fire'
  | 'water'
  | 'rain'
  | 'cloud'
  | 'umbrella'
  | 'person'
  | 'mouth'
  | 'hand'
  | 'cow'
  | 'sheep'
  | 'horse'
  | 'bird'
  | 'bug'
  | 'eye'
  | 'ear'
  | 'field'
  | 'bamboo'
  | 'rice'
  | 'melon';

export type WordPicture =
  | { set: 'sticker'; id: StickerId }
  | { set: 'animal'; id: AvatarId }
  | { set: 'item'; id: ItemId };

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
  cat: (
    <>
      <path d="M8 6 L18 13 H30 L40 6 V26 C40 36 33 42 24 42 C15 42 8 36 8 26 Z" fill="#f2a65a" />
      <path d="M22 28 H26 L24 30.5 Z M24 31 V33 M24 33 C22 36 19 35 18.5 33.5 M24 33 C26 36 29 35 29.5 33.5 M3 27 L12 29 M3 34 L12 32.5 M45 27 L36 29 M45 34 L36 32.5" fill="none" />
      <circle cx="17" cy="23" r="1.6" fill="currentColor" />
      <circle cx="31" cy="23" r="1.6" fill="currentColor" />
    </>
  ),
  mountain: (
    <>
      <polygon points="33,16 46,41 20,41" fill="#8fa9c9" />
      <polygon points="18,6 35,41 2,41" fill="#6b7fa3" />
      <path d="M18 6 L24 18.5 L20 16.5 L17 20 L14 16.5 L11.8 18.8 Z" fill="#ffffff" />
    </>
  ),
  fire: (
    <>
      <path d="M25 4 C27 13 38 18 38 30 A14 14 0 0 1 10 30 C10 23 14 20 16 14 C18 17 19 18 20 20 C23 16 25 11 25 4 Z" fill="#e07a5f" />
      <path d="M25 23 C26 28 31 30 31 36 A7 7 0 0 1 17 36 C17 31 23 29 25 23 Z" fill="#eab308" />
    </>
  ),
  water: (
    <>
      <path d="M24 4 C30 14 38 22 38 30 A14 14 0 0 1 10 30 C10 22 18 14 24 4 Z" fill="#5b8def" />
      <path d="M17 30 A7 7 0 0 0 23 37" fill="none" stroke="#dcecff" strokeWidth="3" />
    </>
  ),
  rain: (
    <>
      <path d="M14 28 A8 8 0 0 1 13 12 A11 11 0 0 1 33 10 A9 9 0 0 1 36 28 Z" fill="#8fa9c9" />
      <path d="M15 33 L12 42 M24 33 L21 42 M33 33 L30 42" stroke="#5b8def" strokeWidth="4" />
    </>
  ),
  cloud: <path transform="translate(0 5)" d="M14 28 A8 8 0 0 1 13 12 A11 11 0 0 1 33 10 A9 9 0 0 1 36 28 Z" fill="#dcecff" />,
  umbrella: (
    <>
      <path d="M24 6 V38 A5 5 0 0 1 14 38" fill="none" strokeWidth="3" />
      <path d="M4 26 A20 19 0 0 1 44 26 C40 22 35 22 31 26 C27 22 21 22 17 26 C13 22 8 22 4 26 Z" fill="#d9779b" />
    </>
  ),
  person: (
    <>
      <path d="M17 32 L13 45 H20 L24 36 L28 45 H35 L31 32 Z" fill="#6b7fa3" />
      <path d="M18 19 H30 L39 31 L35 34 L31 29 V35 H17 V29 L13 34 L9 31 Z" fill="#5b8def" />
      <circle cx="24" cy="11" r="8" fill="#f7d9a8" />
      <path d="M21 13.5 C22.5 15.5 25.5 15.5 27 13.5 M21 9.5 V10 M27 9.5 V10" fill="none" />
    </>
  ),
  mouth: (
    <>
      <path d="M3 22 C10 12 18 9 24 14 C30 9 38 12 45 22 C38 36 32 41 24 41 C16 41 10 36 3 22 Z" fill="#d9779b" />
      <path d="M9 22 C18 18 30 18 39 22 C34 31 30 34 24 34 C18 34 14 31 9 22 Z" fill="#7a2e3a" />
      <path d="M14 20.4 C20 18.6 28 18.6 34 20.4 V25 H14 Z" fill="#ffffff" />
    </>
  ),
  hand: (
    <>
      <path d="M10 28 V13 A3 3 0 0 1 16 13 V24 V8 A3 3 0 0 1 22 8 V23 V7 A3 3 0 0 1 28 7 V24 V11 A3 3 0 0 1 34 11 V28 L38 23 A3.2 3.2 0 0 1 43 27 L36 38 C33 43 29 45 24 45 C15 45 10 40 10 32 Z" fill="#f7d9a8" />
    </>
  ),
  cow: (
    <>
      <path d="M14 13 C8 12 7 7 9 3 C11 8 15 8 19 10 Z M34 13 C40 12 41 7 39 3 C37 8 33 8 29 10 Z" fill="#f7e3c5" />
      <path d="M12 17 C5 14 2 18 3 22 C7 24 11 23 13 21 Z M36 17 C43 14 46 18 45 22 C41 24 37 23 35 21 Z" fill="#b07d62" />
      <path d="M24 9 C32 9 37 14 36 22 L33 36 H15 L12 22 C11 14 16 9 24 9 Z" fill="#ffffff" />
      <path d="M25 9 C32 9 37 14 36 22 L35 27 C27 27 24 18 25 9 Z" fill="#b07d62" />
      <ellipse cx="24" cy="36" rx="13" ry="8" fill="#eeb4c4" />
      <path d="M19 35 V36.5 M29 35 V36.5" strokeWidth="3" />
      <circle cx="18" cy="21" r="1.8" fill="currentColor" />
      <circle cx="30" cy="21" r="1.8" fill="currentColor" />
    </>
  ),
  sheep: (
    <>
      <path d="M19 34 V44 M34 34 V44" strokeWidth="4" />
      <path d="M14 36 A7 7 0 0 1 10 25 A7 7 0 0 1 15 13 A8 8 0 0 1 28 10 A8 8 0 0 1 40 17 A8 8 0 0 1 43 30 A7 7 0 0 1 35 37 A8 8 0 0 1 24 38 A7 7 0 0 1 14 36 Z" fill="#fbf6ea" />
      <path d="M6 17 C9 15 15 15 18 17 C18 26 16 31 12 31 C8 31 6 26 6 17 Z" fill="#b9a58c" />
      <path d="M6 18 L2 21 M18 18 L22 21" strokeWidth="3" />
      <path d="M10 21 V21.5 M14 21 V21.5" strokeWidth="3" />
    </>
  ),
  horse: (
    <>
      <path d="M17 44 C18 35 17 31 14 30 L8 33 C4 33 2 28 5 25 L15 12 L16 4 L22 10 C34 12 42 24 42 44 Z" fill="#b07d62" />
      <path d="M22 10 C34 12 42 24 42 44 H34 C34 29 30 19 19 13 Z" fill="#6f6860" />
      <circle cx="17.5" cy="18.5" r="1.8" fill="currentColor" />
      <path d="M7.5 27 V27.5" strokeWidth="3" />
    </>
  ),
  bird: (
    <>
      <path d="M19 36 V44 M26 36 V44" strokeWidth="3" />
      <path d="M10 14 L2 18 L9 21 Z" fill="#eab308" />
      <path d="M8 19 C8 11 14 7 20 8 C28 9 30 17 34 22 L46 25 L36 32 C30 40 12 40 9 28 Z" fill="#5b8def" />
      <path d="M19 22 C25 20 32 24 33 28 C28 33 20 31 19 22 Z" fill="#dcecff" />
      <circle cx="15" cy="15" r="1.8" fill="currentColor" />
    </>
  ),
  bug: (
    <>
      <path d="M9 15 L5 7 M14 15 L17 7" fill="none" />
      <circle cx="40" cy="33" r="6" fill="#7fae62" />
      <circle cx="33" cy="29" r="7" fill="#a5cc85" />
      <circle cx="25" cy="31" r="7" fill="#7fae62" />
      <circle cx="18" cy="29" r="7" fill="#a5cc85" />
      <circle cx="11" cy="23" r="9" fill="#7fae62" />
      <path d="M8 21 V21.5 M14 21 V21.5" strokeWidth="3" />
      <path d="M8 26 C10 28 12 28 14 26" fill="none" />
    </>
  ),
  eye: (
    <>
      <path d="M10 14 L7 9 M18 10 L16.5 5 M30 10 L31.5 5 M38 14 L41 9" />
      <path d="M3 25 C12 10 36 10 45 25 C36 40 12 40 3 25 Z" fill="#ffffff" />
      <circle cx="24" cy="25" r="9" fill="#5b8def" />
      <circle cx="24" cy="25" r="4" fill="currentColor" />
    </>
  ),
  ear: (
    <>
      <path d="M12 20 C11 9 19 4 27 4 C37 4 41 13 37 22 C34 29 31 30 30 36 C29 44 19 46 16 39 C14 34 13 28 12 20 Z" fill="#f7d9a8" />
      <path d="M18 19 C18 12 23 10 27 11 C32 12 32 19 28 22 C24 25 27 28 24 31 C22 33 20 32 19 30" fill="none" />
    </>
  ),
  field: (
    <>
      <rect x="5" y="5" width="38" height="38" rx="3" fill="#a5cc85" />
      <path d="M24 5 H40 A3 3 0 0 1 43 8 V24 H24 Z M5 24 H24 V43 H8 A3 3 0 0 1 5 40 Z" fill="#eab308" />
      <path d="M24 5 V43 M5 24 H43" strokeWidth="3" />
      <path d="M11 11 V18 M18 11 V18 M30 30 V37 M37 30 V37 M30 11 V18 M37 11 V18 M11 30 V37 M18 30 V37" />
    </>
  ),
  bamboo: (
    <>
      <path d="M13 3 H20 V45 H13 Z M28 3 H35 V45 H28 Z" fill="#7fae62" />
      <path d="M12 16 H21 M12 30 H21 M27 11 H36 M27 25 H36 M27 38 H36" strokeWidth="3" />
      <path d="M13 16 C7 15 3 18 2 24 C8 24 12 21 13 16 Z M35 11 C41 10 45 13 46 19 C40 19 36 16 35 11 Z M35 25 C41 24 45 27 46 33 C40 33 36 30 35 25 Z" fill="#a5cc85" />
    </>
  ),
  rice: (
    <>
      <path d="M8 25 C8 15 15 9 24 9 C33 9 40 15 40 25 Z" fill="#ffffff" />
      <path d="M17 18 L19 16 M25 14 L27 15 M31 20 L33 19 M23 21 H25" fill="none" />
      <path d="M4 25 H44 C44 34 38 40 32 42 H16 C10 40 4 34 4 25 Z" fill="#5b8def" />
    </>
  ),
  melon: (
    <>
      <path d="M24 9 C24 5 27 3 31 4" fill="none" strokeWidth="3" />
      <circle cx="24" cy="27" r="18" fill="#a5cc85" />
      <path d="M24 9 C19 20 19 34 24 45 C29 34 29 20 24 9 Z M15 11.5 C8 20 8 34 15 42.5 C12 32 12 22 15 11.5 Z M33 11.5 C40 20 40 34 33 42.5 C36 32 36 22 33 11.5 Z" fill="#4f7f3a" />
    </>
  ),
};

function ItemSvg({ id, size }: { id: ItemId; size: number }) {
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

export function WordPictureSvg({ picture, size }: { picture: WordPicture; size: number }) {
  if (picture.set === 'sticker') return <StickerSvg id={picture.id} size={size} />;
  if (picture.set === 'animal') return <AvatarSvg id={picture.id} size={size} />;
  return <ItemSvg id={picture.id} size={size} />;
}
