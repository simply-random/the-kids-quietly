import type { AvatarId } from './profiles';

export type UiIconName =
  | 'home'
  | 'replay'
  | 'hint'
  | 'soundOn'
  | 'soundSoft'
  | 'soundOff'
  | 'lock'
  | 'jar'
  | 'moon'
  | 'sparkle'
  | 'music'
  | 'piano'
  | 'play'
  | 'train'
  | 'close'
  | 'check'
  | 'turn';

export function KidIcon({ name, size = 24 }: { name: UiIconName; size?: number }) {
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 2.2,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
  };

  switch (name) {
    case 'home':
      return (
        <svg {...common}>
          <path d="M3 10.5L12 3l9 7.5" />
          <path d="M5.5 9.5V20h13V9.5" />
          <path d="M10 20v-5.5h4V20" />
        </svg>
      );
    case 'replay':
      return (
        <svg {...common}>
          <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
          <path d="M3 3v5h5" />
        </svg>
      );
    case 'hint':
      return (
        <svg {...common}>
          <path d="M9 18h6" />
          <path d="M10 21h4" />
          <path d="M12 3a6 6 0 0 0-3.5 10.9c.7.5 1 1.2 1 2.1h5c0-.9.3-1.6 1-2.1A6 6 0 0 0 12 3Z" />
        </svg>
      );
    case 'soundOn':
      return (
        <svg {...common}>
          <path d="M4 9v6h4l5 4V5L8 9H4Z" />
          <path d="M16.5 8.5a5 5 0 0 1 0 7" />
          <path d="M19.5 6a8.5 8.5 0 0 1 0 12" />
        </svg>
      );
    case 'soundSoft':
      return (
        <svg {...common}>
          <path d="M4 9v6h4l5 4V5L8 9H4Z" />
          <path d="M16.5 8.5a5 5 0 0 1 0 7" />
        </svg>
      );
    case 'soundOff':
      return (
        <svg {...common}>
          <path d="M4 9v6h4l5 4V5L8 9H4Z" />
          <path d="M16.5 9.5l5 5" />
          <path d="M21.5 9.5l-5 5" />
        </svg>
      );
    case 'lock':
      return (
        <svg {...common}>
          <rect x="5" y="11" width="14" height="10" rx="2.5" />
          <path d="M8 11V7.5a4 4 0 0 1 8 0V11" />
        </svg>
      );
    case 'jar':
      return (
        <svg {...common}>
          <rect x="7" y="3" width="10" height="3" rx="1" />
          <path d="M6 8.5C6 7 7 6 8.5 6h7C17 6 18 7 18 8.5V19a2.5 2.5 0 0 1-2.5 2.5h-7A2.5 2.5 0 0 1 6 19V8.5Z" />
          <polygon points="12,10 13.3,12.7 16.2,13 14,15 14.6,17.8 12,16.4 9.4,17.8 10,15 7.8,13 10.7,12.7" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'moon':
      return (
        <svg {...common}>
          <path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5Z" />
        </svg>
      );
    case 'sparkle':
      return (
        <svg {...common}>
          <path d="M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2 2-6Z" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'music':
      return (
        <svg {...common}>
          <path d="M9 18V6l11-2v12" />
          <circle cx="6.5" cy="18" r="2.5" />
          <circle cx="17.5" cy="16" r="2.5" />
        </svg>
      );
    case 'piano':
      return (
        <svg {...common}>
          <rect x="3" y="5" width="18" height="14" rx="2.5" />
          <path d="M8 5v8" />
          <path d="M12 5v8" />
          <path d="M16 5v8" />
          <path d="M9 13v6" />
          <path d="M15 13v6" />
        </svg>
      );
    case 'play':
      return (
        <svg {...common}>
          <polygon points="7,5 19,12 7,19" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'train':
      return (
        <svg {...common}>
          <rect x="3" y="7" width="15" height="10" rx="2.5" />
          <path d="M18 11h3v6h-3" />
          <path d="M7 7V4h4v3" />
          <circle cx="7" cy="19" r="2" />
          <circle cx="15" cy="19" r="2" />
        </svg>
      );
    case 'turn':
      return (
        <svg {...common}>
          <path d="M21 12a9 9 0 1 1-3-6.7L21 8" />
          <path d="M21 3v5h-5" />
        </svg>
      );
    case 'check':
      return (
        <svg {...common} strokeWidth={3}>
          <path d="M5 12.5l4.5 4.5L19 7.5" />
        </svg>
      );
    case 'close':
      return (
        <svg {...common}>
          <path d="M6 6l12 12" />
          <path d="M18 6l-12 12" />
        </svg>
      );
  }
}

export function AvatarSvg({ id, size = 30 }: { id: AvatarId; size?: number }) {
  return (
    <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
      {id === 'fox' && (
        <g>
          <polygon points="8,10 18,18 10,24" fill="#e07a5f" stroke="currentColor" strokeWidth="2" />
          <polygon points="40,10 30,18 38,24" fill="#e07a5f" stroke="currentColor" strokeWidth="2" />
          <polygon points="24,40 10,20 38,20" fill="#e07a5f" stroke="currentColor" strokeWidth="2" />
          <circle cx="19" cy="25" r="2.2" fill="currentColor" />
          <circle cx="29" cy="25" r="2.2" fill="currentColor" />
          <circle cx="24" cy="34" r="2.5" fill="currentColor" />
        </g>
      )}
      {id === 'bear' && (
        <g>
          <circle cx="13" cy="14" r="6" fill="#b07d62" stroke="currentColor" strokeWidth="2" />
          <circle cx="35" cy="14" r="6" fill="#b07d62" stroke="currentColor" strokeWidth="2" />
          <circle cx="24" cy="26" r="14" fill="#b07d62" stroke="currentColor" strokeWidth="2" />
          <circle cx="19" cy="24" r="2" fill="currentColor" />
          <circle cx="29" cy="24" r="2" fill="currentColor" />
          <ellipse cx="24" cy="30" rx="4" ry="3" fill="#ffffff" stroke="currentColor" strokeWidth="1.6" />
        </g>
      )}
      {id === 'owl' && (
        <g>
          <ellipse cx="24" cy="26" rx="14" ry="15" fill="#6b7fa3" stroke="currentColor" strokeWidth="2" />
          <circle cx="18" cy="22" r="5" fill="#ffffff" stroke="currentColor" strokeWidth="2" />
          <circle cx="30" cy="22" r="5" fill="#ffffff" stroke="currentColor" strokeWidth="2" />
          <circle cx="18" cy="22" r="2" fill="currentColor" />
          <circle cx="30" cy="22" r="2" fill="currentColor" />
          <polygon points="24,26 21,31 27,31" fill="#eab308" stroke="currentColor" strokeWidth="1.5" />
        </g>
      )}
      {id === 'turtle' && (
        <g>
          <ellipse cx="24" cy="26" rx="15" ry="11" fill="#3d9970" stroke="currentColor" strokeWidth="2" />
          <circle cx="40" cy="24" r="5" fill="#82c9a5" stroke="currentColor" strokeWidth="2" />
          <circle cx="41" cy="23" r="1.4" fill="currentColor" />
          <path d="M16 26h16M24 16v20" stroke="currentColor" strokeWidth="1.5" />
        </g>
      )}
      {id === 'bunny' && (
        <g>
          <ellipse cx="18" cy="12" rx="4" ry="10" fill="#d9779b" stroke="currentColor" strokeWidth="2" />
          <ellipse cx="30" cy="12" rx="4" ry="10" fill="#d9779b" stroke="currentColor" strokeWidth="2" />
          <circle cx="24" cy="30" r="12" fill="#f3c6d7" stroke="currentColor" strokeWidth="2" />
          <circle cx="20" cy="28" r="2" fill="currentColor" />
          <circle cx="28" cy="28" r="2" fill="currentColor" />
          <circle cx="24" cy="32" r="2" fill="currentColor" />
        </g>
      )}
      {id === 'whale' && (
        <g>
          <path d="M8 28 C8 18 18 14 28 16 C36 18 40 24 40 30 H12 C9 30 8 29 8 28 Z" fill="#5b8def" stroke="currentColor" strokeWidth="2" />
          <circle cx="17" cy="24" r="2" fill="currentColor" />
          <path d="M24 14v-5M21 10l3-2 3 2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" fill="none" />
        </g>
      )}
    </svg>
  );
}

export type StickerId =
  | 'star'
  | 'sun'
  | 'flower'
  | 'rocket'
  | 'heart'
  | 'moon'
  | 'fish'
  | 'tree'
  | 'crown'
  | 'leaf';

export const STICKER_IDS: readonly StickerId[] = [
  'star',
  'sun',
  'flower',
  'rocket',
  'heart',
  'moon',
  'fish',
  'tree',
  'crown',
  'leaf',
];

export function StickerSvg({ id, size = 34 }: { id: string; size?: number }) {
  const known = STICKER_IDS.includes(id as StickerId) ? (id as StickerId) : 'star';
  return (
    <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
      {known === 'star' && (
        <polygon points="24,5 29,18 43,18 32,26 36,40 24,31 12,40 16,26 5,18 19,18" fill="#eab308" stroke="currentColor" strokeWidth="2" />
      )}
      {known === 'sun' && (
        <g>
          <circle cx="24" cy="24" r="10" fill="#f2a65a" stroke="currentColor" strokeWidth="2" />
          <path d="M24 4v6M24 38v6M4 24h6M38 24h6M10 10l4 4M34 34l4 4M38 10l-4 4M14 34l-4 4" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      )}
      {known === 'flower' && (
        <g>
          <circle cx="24" cy="13" r="6" fill="#d9779b" stroke="currentColor" strokeWidth="2" />
          <circle cx="24" cy="35" r="6" fill="#d9779b" stroke="currentColor" strokeWidth="2" />
          <circle cx="13" cy="24" r="6" fill="#d9779b" stroke="currentColor" strokeWidth="2" />
          <circle cx="35" cy="24" r="6" fill="#d9779b" stroke="currentColor" strokeWidth="2" />
          <circle cx="24" cy="24" r="6" fill="#eab308" stroke="currentColor" strokeWidth="2" />
        </g>
      )}
      {known === 'rocket' && (
        <path d="M24 5 C31 12 33 22 33 33 L39 39 H30 L24 43 L18 39 H9 L15 33 C15 22 17 12 24 5 Z" fill="#5b8def" stroke="currentColor" strokeWidth="2" />
      )}
      {known === 'heart' && (
        <path d="M24 40 C11 31 7 22 7 16 A9 9 0 0 1 24 13 A9 9 0 0 1 41 16 C41 22 37 31 24 40 Z" fill="#e07a5f" stroke="currentColor" strokeWidth="2" />
      )}
      {known === 'moon' && (
        <path d="M32 7 A17 17 0 1 0 32 41 A21 21 0 0 1 32 7 Z" fill="#9b72cf" stroke="currentColor" strokeWidth="2" />
      )}
      {known === 'fish' && (
        <path d="M6 24 C12 12 27 12 34 21 L42 14 V34 L34 27 C27 36 12 36 6 24 Z" fill="#45a29e" stroke="currentColor" strokeWidth="2" />
      )}
      {known === 'tree' && (
        <g>
          <polygon points="24,6 39,25 31,25 40,37 8,37 17,25 9,25" fill="#3d9970" stroke="currentColor" strokeWidth="2" />
          <rect x="20" y="37" width="8" height="6" fill="#b07d62" stroke="currentColor" strokeWidth="2" />
        </g>
      )}
      {known === 'crown' && (
        <polygon points="7,36 10,14 19,24 24,11 29,24 38,14 41,36" fill="#eab308" stroke="currentColor" strokeWidth="2" />
      )}
      {known === 'leaf' && (
        <g>
          <path d="M10 38 C10 18 22 8 38 10 C40 26 30 38 10 38 Z" fill="#3d9970" stroke="currentColor" strokeWidth="2" />
          <path d="M10 38 L32 16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </g>
      )}
    </svg>
  );
}
