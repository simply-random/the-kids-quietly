import type { ReactNode } from 'react';
import type { PageRef, StoryId } from './stories';

/** Every picture is a 160 × 120 box, drawn by us. People stand with their feet at (x, y). */
const INK = '#2c2a29';

type Face = 'happy' | 'joy' | 'sad' | 'worried' | 'angry' | 'scared' | 'cold' | 'sleepy' | 'asleep' | 'away';
type Who = 'mia' | 'leo' | 'mom' | 'dad' | 'grandma';

const LOOKS: Record<Who, { skin: string; shirt: string; size: number; back?: ReactNode; hair: ReactNode }> = {
  mia: {
    skin: '#b98055',
    shirt: '#eab308',
    size: 1,
    back: (
      <>
        <circle cx="-12" cy="-55" r="7" fill="#3a2a22" />
        <circle cx="12" cy="-55" r="7" fill="#3a2a22" />
      </>
    ),
    hair: <path d="M-13-46C-13-64 13-64 13-46C8-54-8-54-13-46Z" fill="#3a2a22" />,
  },
  leo: {
    skin: '#f6d3aa',
    shirt: '#5b8def',
    size: 1,
    hair: <path d="M-13-46C-15-65 15-65 13-46L9-52L4-50L-1-54L-6-50Z" fill="#a05a2c" />,
  },
  mom: {
    skin: '#f6d3aa',
    shirt: '#d9779b',
    size: 1.3,
    back: <path d="M-14-46C-16-66 16-66 14-46L15-32H-15Z" fill="#a05a2c" />,
    hair: <path d="M-13-46C-13-64 13-64 13-46C6-50-2-56-13-46Z" fill="#a05a2c" />,
  },
  dad: {
    skin: '#b98055',
    shirt: '#3d9970',
    size: 1.3,
    hair: <path d="M-13-47C-14-64 14-64 13-47C8-55-8-55-13-47Z" fill="#3a2a22" />,
  },
  grandma: {
    skin: '#f6d3aa',
    shirt: '#8a5fc4',
    size: 1.25,
    back: <circle cx="0" cy="-62" r="6" fill="#d5d3d0" />,
    hair: <path d="M-13-45C-14-63 14-63 13-45C8-54-8-54-13-45Z" fill="#d5d3d0" />,
  },
};

const eyes = (
  <>
    <circle cx="-5" cy="-45" r="1.6" fill={INK} stroke="none" />
    <circle cx="5" cy="-45" r="1.6" fill={INK} stroke="none" />
  </>
);
const shut = <path d="M-8-45Q-5-42-2-45M2-45Q5-42 8-45" fill="none" />;

const FACES: Record<Face, ReactNode> = {
  happy: <>{eyes}<path d="M-5-40Q0-35 5-40" fill="none" /></>,
  joy: <><path d="M-8-44Q-5-48-2-44M2-44Q5-48 8-44" fill="none" /><path d="M-5-41H5Q0-33-5-41Z" fill="#fff" /></>,
  sad: <>{eyes}<path d="M-8-50L-3-51.5M8-50L3-51.5M-5-37Q0-42 5-37" fill="none" /><path d="M7-42Q10.5-37 7-36Q3.5-37 7-42Z" fill="#8fc3ee" strokeWidth="0.8" /></>,
  worried: <>{eyes}<path d="M-8-49L-3-51.5M8-49L3-51.5M-4-38Q0-41 4-38" fill="none" /></>,
  angry: <>{eyes}<path d="M-9-51L-2-48M9-51L2-48M-5-37Q0-42 5-37" fill="none" strokeWidth="2.2" /></>,
  scared: (
    <>
      <circle cx="-5" cy="-46" r="3" fill="#fff" />
      <circle cx="5" cy="-46" r="3" fill="#fff" />
      <circle cx="-5" cy="-46" r="1.3" fill={INK} stroke="none" />
      <circle cx="5" cy="-46" r="1.3" fill={INK} stroke="none" />
      <ellipse cx="0" cy="-38" rx="2.5" ry="3" fill={INK} />
    </>
  ),
  cold: <>{eyes}<path d="M-8-50L-3-51.5M8-50L3-51.5M-6-38L-4-40L-2-38L0-40L2-38L4-40L6-38" fill="none" /></>,
  sleepy: <><path d="M-8-45H-2M2-45H8" fill="none" strokeWidth="2" /><ellipse cx="0" cy="-38" rx="3.5" ry="3" fill={INK} /></>,
  // Seen from behind: hair all over.
  away: null,
  asleep: <>{shut}<path d="M-3-39Q0-37 3-39" fill="none" /></>,
};

/** Hands, measured from the feet: [left], [right]. */
type Hands = readonly [readonly [number, number], readonly [number, number]];
const DOWN: Hands = [[-13, -15], [13, -15]];
const UP: Hands = [[-17, -52], [17, -52]];
const RIGHT: Hands = [[-13, -15], [20, -28]];
const LEFT: Hands = [[-20, -28], [13, -15]];

function Head({ who, face }: { who: Who; face: Face }) {
  const look = LOOKS[who];
  return (
    <>
      {look.back}
      <circle cx="0" cy="-45" r="13" fill={look.skin} />
      {face === 'away' ? <circle cx="0" cy="-46" r="13" fill={who === 'mia' ? '#3a2a22' : '#a05a2c'} /> : look.hair}
      {FACES[face]}
    </>
  );
}

interface PersonProps {
  who: Who;
  x: number;
  y?: number;
  face?: Face;
  hands?: Hands;
  legs?: 'stand' | 'run' | 'sit';
  lean?: number;
  bandage?: boolean;
  scrape?: boolean;
}

function Person({ who, x, y = 108, face = 'happy', hands = DOWN, legs = 'stand', lean = 0, bandage, scrape }: PersonProps) {
  const look = LOOKS[who];
  const limbs = { stand: 'M-5-14V0M5-14V0', run: 'M-4-14L-14-4L-19-8M4-14L13-8L10 0', sit: 'M-5-12L-8-2H6M5-12L9-5H20' }[legs];
  const knee = legs === 'sit' ? [12, -6] : legs === 'run' ? [13, -8] : [5, -8];
  return (
    <g transform={`translate(${x} ${y}) scale(${look.size}) rotate(${lean})`}>
      <path d={limbs} fill="none" strokeWidth="7" />
      <path d={limbs} fill="none" stroke="#6b7fa3" strokeWidth="4" />
      {scrape && <circle cx={knee[0]} cy={knee[1]} r="3.5" fill="#d64545" />}
      {bandage && <rect x={knee[0] - 4.5} y={knee[1] - 3} width="9" height="6" rx="2" fill="#fff" />}
      {hands.map(([hx, hy], i) => (
        <g key={i}>
          <path d={`M${i ? 7 : -7}-28L${hx} ${hy}`} fill="none" strokeWidth="6.5" />
          <path d={`M${i ? 7 : -7}-28L${hx} ${hy}`} fill="none" stroke={look.skin} strokeWidth="3.6" />
        </g>
      ))}
      <path d="M-8-33H8L11-12H-11Z" fill={look.shirt} />
      <Head who={who} face={face} />
    </g>
  );
}

// Places
const Park = ({ sky = '#dceffa' }: { sky?: string }) => (
  <g stroke="none">
    <rect width="160" height="120" fill={sky} />
    <path d="M0 88Q40 78 80 86T160 84V120H0Z" fill="#a9d391" />
  </g>
);
const Room = ({ wall = '#fbeed8' }: { wall?: string }) => (
  <g stroke="none">
    <rect width="160" height="120" fill={wall} />
    <rect y="92" width="160" height="28" fill="#d9b48a" />
  </g>
);
const NIGHT_WALL = '#cfd3ea';

// Things
const Sun = ({ x = 138, y = 20, low }: { x?: number; y?: number; low?: boolean }) => (
  <circle cx={x} cy={y} r={low ? 15 : 11} fill={low ? '#f08a4b' : '#f6c945'} />
);
const Cloud = ({ x, y, dark }: { x: number; y: number; dark?: boolean }) => (
  <path d="M-20 8A9 9 0 0 1-15-7A13 13 0 0 1 9-9A9 9 0 0 1 20 8Z" transform={`translate(${x} ${y})`} fill={dark ? '#8d96a3' : '#fff'} />
);
const Rain = ({ x = 0, y = 0, w = 160, h = 110 }: { x?: number; y?: number; w?: number; h?: number }) => {
  const drops: string[] = [];
  for (let row = 0; row * 18 + 8 < h; row++) for (let at = (row % 2) * 8 + 6; at < w; at += 17) drops.push(`M${x + at} ${y + row * 18 + 2}l-3 7`);
  return <path d={drops.join('')} fill="none" stroke="#4a86c5" strokeWidth="2" />;
};
const Tree = ({ x, y = 96 }: { x: number; y?: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <rect x="-4" y="-28" width="8" height="28" fill="#a0672c" />
    <circle cx="0" cy="-42" r="21" fill="#5fa657" />
  </g>
);
const Teddy = ({ x, y, size = 1 }: { x: number; y: number; size?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${size})`} fill="#c98a4b">
    <circle cx="-6" cy="-22" r="3.5" />
    <circle cx="6" cy="-22" r="3.5" />
    <ellipse cx="-7" cy="-9" rx="3" ry="4.5" />
    <ellipse cx="7" cy="-9" rx="3" ry="4.5" />
    <ellipse cx="0" cy="-6" rx="7" ry="8" />
    <circle cx="0" cy="-17" r="8" />
    <circle cx="-3" cy="-18" r="1" fill={INK} stroke="none" />
    <circle cx="3" cy="-18" r="1" fill={INK} stroke="none" />
    <ellipse cx="0" cy="-14" rx="3" ry="2.2" fill="#f3dcb8" />
  </g>
);
/** A thought or a wish, with a small picture in it. */
const Bubble = ({ x, y, say, children }: { x: number; y: number; say?: 'left' | 'right'; children: ReactNode }) => (
  <g transform={`translate(${x} ${y})`}>
    {say ? (
      <path d={say === 'left' ? 'M-14 10L-22 20L-4 14Z' : 'M14 10L22 20L4 14Z'} fill="#fff" />
    ) : (
      <>
        <circle cx="-17" cy="16" r="3" fill="#fff" />
        <circle cx="-22" cy="23" r="2" fill="#fff" />
      </>
    )}
    <ellipse rx="21" ry="16" fill="#fff" />
    {children}
  </g>
);
const Block = ({ x, y, color, turn = 0 }: { x: number; y: number; color: number; turn?: number }) => (
  <rect x="-7" y="-7" width="14" height="14" rx="2" fill={['#e07a5f', '#5b8def', '#eab308', '#3d9970', '#8a5fc4'][color % 5]} transform={`translate(${x} ${y}) rotate(${turn})`} />
);
const Tower = ({ x, y = 108, tall }: { x: number; y?: number; tall: number }) => (
  <>{Array.from({ length: tall }, (_, i) => <Block key={i} x={x + (i % 2 ? 1.5 : -1)} y={y - 7 - i * 14} color={i} />)}</>
);
const Ball = ({ x, y = 102 }: { x: number; y?: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <circle r="8" fill="#e07a5f" />
    <path d="M-8 0Q0-5 8 0M0-8Q-4 0 0 8" fill="none" />
  </g>
);
const Bench = ({ x, y = 108 }: { x: number; y?: number }) => (
  <g transform={`translate(${x} ${y})`} fill="#c08a52">
    <path d="M-24-14V0M24-14V0" fill="none" strokeWidth="4" />
    <rect x="-30" y="-36" width="60" height="7" rx="2" />
    <path d="M-24-30V-14M24-30V-14" fill="none" />
    <rect x="-30" y="-18" width="60" height="6" rx="2" />
  </g>
);
function Window({ x, sky, children }: { x: number; sky: string; children?: ReactNode }) {
  return (
    <g transform={`translate(${x} 12)`}>
      <rect width="42" height="38" rx="2" fill={sky} />
      {children}
      <path d="M21 0V38M0 19H42" fill="none" stroke="#fff" strokeWidth="3" />
      <rect width="42" height="38" rx="2" fill="none" strokeWidth="2.5" />
    </g>
  );
}
const Moon = ({ x, y }: { x: number; y: number }) => (
  <path d="M4-9A9.5 9.5 0 1 0 9 4A8 8 0 0 1 4-9Z" transform={`translate(${x} ${y})`} fill="#f6e08a" />
);

/** A bed from the side, its pillow on the left. Whoever is in it lies under the blanket. */
function Bed({ x = 30, children, high }: { x?: number; children?: ReactNode; high?: boolean }) {
  return (
    <g transform={`translate(${x} 0)`}>
      <path d="M4 60V112M116 78V112" fill="none" strokeWidth="6" />
      <rect x="4" y="88" width="112" height="14" fill="#fff" />
      <rect x="8" y="76" width="36" height="14" rx="6" fill="#fff" />
      {children}
      <path d={high ? 'M26 76Q60 66 116 80V100H26Z' : 'M40 82Q70 70 116 80V100H40Z'} fill="#7fa7d9" />
    </g>
  );
}
/** Just a head on the pillow. */
const InBed = ({ who, face }: { who: Who; face: Face }) => (
  <g transform="translate(27 72) rotate(-35) translate(0 45)">
    <Head who={who} face={face} />
  </g>
);

const SwingFrame = () => <path d="M62 108L74 18H134L146 108M74 18L86 108M134 18L122 108" fill="none" stroke="#8d6a3f" strokeWidth="4" />;
/** The seat and whoever is on it, swung by `angle` from the bar above. */
const Swinging = ({ who, angle, face }: { who: 'mia' | 'leo'; angle: number; face: Face }) => (
  <g transform={`rotate(${angle} 104 18)`}>
    <Person who={who} x={104} y={96} face={face} legs="sit" hands={[[-11, -48], [11, -48]]} />
    <path d="M101 18L93 82M107 18L115 82" fill="none" strokeWidth="2" />
    <rect x="89" y="82" width="30" height="5" rx="2" fill="#e07a5f" />
  </g>
);

const Umbrella = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d="M0-4V54" fill="none" strokeWidth="2.5" />
    <path d="M-42 4A42 34 0 0 1 42 4Q32-3 21 4Q10-3 0 4Q-10-3-21 4Q-32-3-42 4Z" fill="#d64545" />
  </g>
);
const Table = ({ x = 80, y = 84, w = 60 }: { x?: number; y?: number; w?: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d={`M${-w / 2 + 6} 2V26M${w / 2 - 6} 2V26`} fill="none" strokeWidth="4" />
    <rect x={-w / 2} y="-3" width={w} height="7" rx="2" fill="#c08a52" />
  </g>
);
const Cake = ({ x, y, candles }: { x: number; y: number; candles?: 'lit' | 'out' }) => (
  <g transform={`translate(${x} ${y})`}>
    {candles && <path d="M-8-22V-14M0-22V-14M8-22V-14" fill="none" stroke="#5b8def" strokeWidth="2.5" />}
    {candles === 'lit' && <path d="M-8-30Q-4-24-8-22Q-12-24-8-30ZM0-30Q4-24 0-22Q-4-24 0-30ZM8-30Q12-24 8-22Q4-24 8-30Z" fill="#f6a945" strokeWidth="1" />}
    {candles === 'out' && <path d="M-8-25q-3-3 0-6M0-25q-3-3 0-6M8-25q-3-3 0-6" fill="none" stroke="#8d96a3" />}
    <rect x="-16" y="-14" width="32" height="14" rx="2" fill="#f0b7c8" />
    <path d="M-16-10Q-12-4-8-10Q-4-4 0-10Q4-4 8-10Q12-4 16-10V-14H-16Z" fill="#fff" />
  </g>
);
const Present = ({ x, y, size = 1, color = '#3d9970' }: { x: number; y: number; size?: number; color?: string }) => (
  <g transform={`translate(${x} ${y}) scale(${size})`}>
    <rect x="-11" y="-18" width="22" height="18" rx="1.5" fill={color} />
    <path d="M0-18V0M-11-10H11" fill="none" stroke="#f6c945" strokeWidth="3.5" />
    <path d="M0-18Q-10-28-9-19ZM0-18Q10-28 9-19Z" fill="#f6c945" />
  </g>
);
const Balloon = ({ x, y, color }: { x: number; y: number; color: string }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d="M0 11Q4 20 0 32" fill="none" />
    <ellipse rx="8" ry="10.5" fill={color} />
  </g>
);
const Mug = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d="M5-7Q11-7 10-3T5 0" fill="none" />
    <path d="M-6-9H6V2H-6Z" fill="#e07a5f" />
    <path d="M-3-13q-2-3 0-6M3-13q-2-3 0-6" fill="none" stroke="#8d96a3" />
  </g>
);
const Sandwich = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d="M-9 5L0-7L9 5Z" fill="#f3dcb8" />
    <path d="M-7 2H7" stroke="#5fa657" strokeWidth="2.5" />
  </g>
);
const LunchBox = ({ x, y, open }: { x: number; y: number; open?: boolean }) => (
  <g transform={`translate(${x} ${y})`}>
    {open ? <path d="M-15-14L-19-28H11L15-14Z" fill="#f2a08c" /> : <path d="M-5-17V-22H5V-17" fill="none" strokeWidth="2.5" />}
    <rect x="-15" y={open ? -14 : -17} width="30" height={open ? 14 : 17} rx="3" fill="#e07a5f" />
    {!open && <path d="M-15-9H15M-3-11H3V-6H-3Z" fill="#f6c945" />}
  </g>
);

function Puppy({ x, y = 106, muddy, wet, size = 1 }: { x: number; y?: number; muddy?: boolean; wet?: boolean; size?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`} fill="#f1e2c8">
      <path d="M-18-14Q-28-20-25-29" fill="none" strokeWidth="6" />
      <path d="M-18-14Q-28-20-25-29" fill="none" stroke="#f1e2c8" strokeWidth="3" />
      <path d="M-13-6V0M-6-6V0M6-6V0M13-6V0" fill="none" strokeWidth="6" />
      <ellipse cx="0" cy="-14" rx="19" ry="10" />
      <circle cx="18" cy="-27" r="11" />
      <ellipse cx="10" cy="-28" rx="4" ry="8" fill="#a0672c" transform="rotate(18 10 -28)" />
      <circle cx="20" cy="-30" r="1.5" fill={INK} stroke="none" />
      <circle cx="28" cy="-26" r="2.2" fill={INK} />
      <path d="M21-21Q24-19 27-22" fill="none" />
      {muddy && (
        <g fill="#7a5230" stroke="none">
          <circle cx="-9" cy="-16" r="5" />
          <circle cx="3" cy="-11" r="4.5" />
          <circle cx="9" cy="-19" r="3" />
          <circle cx="17" cy="-36" r="3.5" />
          <circle cx="23" cy="-20" r="2.5" />
        </g>
      )}
      {wet && <path d="M-22-36l-5-7M-8-34l-2-9M4-40l1-9M30-42l6-7M36-28l9-2M34-14l8 4M-30-14l-9 1M-28-26l-9-4" fill="none" stroke="#4a86c5" strokeWidth="3" />}
    </g>
  );
}
const Suds = ({ at }: { at: readonly (readonly [number, number, number])[] }) => (
  <>{at.map(([x, y, r]) => <circle key={`${x}-${y}`} cx={x} cy={y} r={r} fill="#fff" stroke="#8fb8dc" />)}</>
);
const Tub = ({ x, children }: { x: number; children?: ReactNode }) => (
  <g transform={`translate(${x} 0)`}>
    {children}
    <path d="M-38 80H38L32 110H-32Z" fill="#9cc7ea" />
  </g>
);
const Tap = ({ x, on }: { x: number; on?: boolean }) => (
  <g transform={`translate(${x} 108)`}>
    <path d="M-6 0V-46Q-6-54-14-54H-22V-46H-16V0Z" fill="#b9c0c8" />
    <path d="M-13-54V-60M-18-60H-8" fill="none" strokeWidth="3" />
    {on && <path d="M-19-44V-24" fill="none" stroke="#4a86c5" strokeWidth="4" />}
    <rect x="-32" y="-8" width="34" height="8" rx="2" fill="#8d96a3" />
  </g>
);
const Bottle = ({ x, y, turn = 0, full }: { x: number; y: number; turn?: number; full?: boolean }) => (
  <g transform={`translate(${x} ${y}) rotate(${turn})`}>
    <rect x="-3" y="-13" width="6" height="5" fill="#5b8def" />
    <rect x="-5.5" y="-9" width="11" height="18" rx="2.5" fill="#fff" />
    {full && <rect x="-4.5" y="-3" width="9" height="11" rx="2" fill="#7fb6e6" stroke="none" />}
  </g>
);
const Bag = ({ x, y = 108, color }: { x: number; y?: number; color: string }) => <rect x={x - 7} y={y - 33} width="14" height="19" rx="5" fill={color} />;
const House = ({ x }: { x: number }) => (
  <g transform={`translate(${x} 100)`}>
    <rect x="-28" y="-50" width="56" height="50" fill="#f3dcb8" />
    <path d="M-35-50L0-80L35-50Z" fill="#d9694f" />
    <rect x="-9" y="-28" width="18" height="28" fill="#8d6a3f" />
  </g>
);
const School = () => (
  <g transform="translate(106 100)">
    <path d="M0-90V-66" fill="none" />
    <path d="M0-90L16-85L0-80Z" fill="#5b8def" />
    <rect x="-46" y="-50" width="92" height="50" fill="#e8927c" />
    <path d="M-24-50L0-70L24-50Z" fill="#d9694f" />
    <rect x="-12" y="-30" width="24" height="30" fill="#8d6a3f" />
    <path d="M0-30V0" fill="none" />
    <rect x="-38" y="-38" width="16" height="15" fill="#dceffa" />
    <rect x="22" y="-38" width="16" height="15" fill="#dceffa" />
  </g>
);
const Hill = ({ top }: { top?: boolean }) => (
  <g>
    <rect width="160" height="120" fill="#dceffa" stroke="none" />
    <path d={top ? 'M-10 124Q10 92 50 92H170V124Z' : 'M-10 124L150 42Q160 38 170 40V124Z'} fill="#a9d391" stroke="none" />
  </g>
);

const PAGES: Record<StoryId, readonly [ReactNode, ReactNode, ReactNode, ReactNode]> = {
  teddy: [
    <>
      <Room wall={NIGHT_WALL} />
      <Window x={106} sky="#2f3b66"><Moon x={11} y={11} /></Window>
      <Bed x={42} />
      <Person who="mia" x={26} face="worried" hands={[[-16, -32], [16, -32]]} />
      <Bubble x={66} y={24}><Teddy x={0} y={13} size={0.9} /></Bubble>
    </>,
    <>
      <Room wall={NIGHT_WALL} />
      <g transform="translate(36 -18)">
        <Bed x={4} />
      </g>
      <path d="M46 84H152V100H46Z" fill="#4a4358" />
      <path d="M78 97l5-3M110 96l6-2M132 97l3-4" fill="none" stroke="#8d86a0" />
      <Person who="mia" x={24} y={110} face="sad" legs="sit" hands={[[-10, -14], [18, -16]]} />
    </>,
    <>
      <Room wall={NIGHT_WALL} />
      <path d="M58 82H106L100 110H64Z" fill="#e3c48f" />
      <path d="M62 82Q70 70 80 78Q92 68 102 82Z" fill="#d9779b" />
      <path d="M62 91H102M64 100H100" fill="none" />
      <Person who="dad" x={126} hands={[[-20, -52], [13, -15]]} />
      <Teddy x={97} y={46} />
      <Person who="mia" x={32} face="joy" hands={UP} />
    </>,
    <>
      <Room wall={NIGHT_WALL} />
      <Window x={102} sky="#2f3b66"><Moon x={11} y={11} /></Window>
      <Bed x={20}><InBed who="mia" face="asleep" /><g transform="translate(54 84) rotate(-24)"><Teddy x={0} y={6} /></g></Bed>
    </>,
  ],
  swing: [
    <>
      <Park /><SwingFrame /><Swinging who="leo" angle={-24} face="joy" />
      <Person who="mia" x={26} face="worried" />
    </>,
    <>
      <Park /><SwingFrame /><Swinging who="leo" angle={0} face="happy" />
      <Person who="mia" x={26} hands={RIGHT} />
      <Bubble x={46} y={24} say="left">
        <path d="M-8-9V6M8-9V6M-10 6H10" fill="none" strokeWidth="2.5" />
        <path d="M-12-9H12" strokeWidth="3.5" />
      </Bubble>
    </>,
    <>
      <Park /><SwingFrame /><Swinging who="mia" angle={0} face="happy" />
      <Person who="leo" x={34} hands={RIGHT} />
    </>,
    <>
      <Park /><SwingFrame /><Swinging who="mia" angle={-30} face="joy" />
      <Person who="leo" x={30} hands={[[16, -36], [20, -30]]} />
    </>,
  ],
  tower: [
    <><Room /><Tower x={100} tall={5} /><Person who="mia" x={56} face="joy" hands={UP} /></>,
    <>
      <Room />
      <Person who="leo" x={54} face="scared" legs="run" hands={[[-17, -38], [18, -36]]} lean={10} />
      <Block x={86} y={101} color={0} /><Block x={92} y={80} color={1} turn={25} /><Block x={80} y={56} color={2} turn={-30} />
      <Block x={102} y={46} color={3} turn={50} /><Block x={106} y={100} color={4} turn={15} />
      <path d="M72 42l-5-6M90 34v-8M114 38l6-6" fill="none" strokeWidth="2.5" />
      <Person who="mia" x={134} face="angry" hands={[[-15, -14], [15, -14]]} />
    </>,
    <>
      <Room />
      <Person who="leo" x={40} y={110} legs="sit" hands={[[-10, -14], [21, -26]]} />
      <Block x={64} y={82} color={2} />
      <Block x={80} y={103} color={0} /><Block x={96} y={103} color={1} turn={12} /><Block x={88} y={90} color={3} turn={-8} />
      <Person who="mia" x={126} hands={LEFT} /><Block x={104} y={74} color={4} />
    </>,
    <><Room /><Tower x={80} tall={7} /><Person who="leo" x={38} face="joy" hands={UP} /><Person who="mia" x={122} face="joy" hands={UP} /></>,
  ],
  knee: [
    <>
      <Park /><Sun /><Tree x={130} />
      <Person who="leo" x={66} face="joy" legs="run" hands={[[-18, -32], [17, -34]]} lean={8} />
      <path d="M36 66H22M38 80H18M36 94H24" fill="none" strokeWidth="2.5" />
    </>,
    <>
      <Park /><Tree x={142} />
      <ellipse cx="96" cy="110" rx="7" ry="4" fill="#9a9a94" />
      <Person who="leo" x={58} y={110} face="sad" legs="sit" hands={[[-10, -14], [12, -12]]} scrape />
      <Person who="mia" x={118} face="worried" hands={LEFT} />
    </>,
    <>
      <Room /><Bench x={52} />
      <Person who="leo" x={48} y={98} legs="sit" bandage />
      <Person who="grandma" x={108} hands={[[-22, -20], [13, -15]]} />
      <rect x="124" y="92" width="26" height="18" rx="3" fill="#fff" /><path d="M137 96V106M132 101H142" stroke="#d64545" strokeWidth="4" />
    </>,
    <>
      <Park /><Sun /><Tree x={24} />
      <Person who="leo" x={74} face="joy" hands={[[-18, -34], [18, -34]]} bandage /><Ball x={108} y={94} />
      <path d="M94 92H86M96 102H88" fill="none" strokeWidth="2.5" />
    </>,
  ],
  rain: [
    <><Park /><Tree x={24} /><Cloud x={112} y={26} dark /><Person who="mia" x={74} /></>,
    <>
      <Park sky="#c3cdd8" /><Cloud x={40} y={18} dark /><Cloud x={84} y={14} dark /><Cloud x={128} y={19} dark />
      <Rain y={28} h={80} />
      <Person who="mia" x={80} face="cold" hands={[[7, -22], [-7, -20]]} />
      <path d="M56 62q-4 5 0 10t0 10M104 62q4 5 0 10t0 10" fill="none" strokeWidth="2.5" />
      <ellipse cx="80" cy="112" rx="28" ry="4" fill="#8fc3ee" />
    </>,
    <>
      <Park sky="#c3cdd8" /><Rain h={108} />
      <path d="M38 50Q40 20 80 20T122 50L126 112H34Z" fill="#c3cdd8" stroke="none" />
      <path d="M34 92H126V112H34Z" fill="#a9d391" stroke="none" />
      <Umbrella x={80} y={38} />
      <Person who="leo" x={62} hands={[[-13, -15], [17, -24]]} /><Person who="mia" x={102} />
    </>,
    <>
      <Room /><Window x={59} sky="#aebccb"><Rain w={42} h={38} /></Window>
      <Person who="leo" x={34} hands={RIGHT} /><Person who="mia" x={126} face="joy" hands={LEFT} />
      <Table w={46} /><Mug x={68} y={78} /><Mug x={90} y={78} />
    </>,
  ],
  birthday: [
    <>
      <Room wall="#e6f1e6" /><Person who="mom" x={44} y={110} hands={[[-13, -15], [22, -22]]} />
      <Table x={102} w={76} /><Cake x={92} y={81} />
      <path d="M116 72H136Q134 81 126 81T116 72Z" fill="#5b8def" /><path d="M128 72L138 56" strokeWidth="3" />
    </>,
    <>
      <Room wall="#e6f1e6" />
      <Balloon x={74} y={24} color="#e07a5f" /><Balloon x={92} y={20} color="#5b8def" />
      <Person who="leo" x={42} y={96} face="joy" hands={UP} /><path d="M30 106H54M34 111H50" fill="none" strokeWidth="2" />
      <Person who="mia" x={124} hands={[[-18, -24], [-4, -20]]} /><Present x={100} y={94} size={1.3} />
    </>,
    <>
      <Room wall="#e6f1e6" />
      <Balloon x={22} y={22} color="#e07a5f" /><Balloon x={138} y={22} color="#5b8def" />
      <Person who="leo" x={42} /><path d="M58 64h8M58 69h10" fill="none" stroke="#8d96a3" strokeWidth="2" />
      <Table x={92} w={54} /><Cake x={90} y={81} candles="lit" />
      <Person who="mia" x={138} face="joy" />
    </>,
    <>
      <Park /><House x={40} /><Person who="leo" x={66} hands={[[-13, -15], [18, -50]]} />
      <Person who="mia" x={124} hands={[[-18, -50], [14, -24]]} /><Balloon x={139} y={52} color="#e07a5f" />
      <path d="M84 40q-4-4 0-8M104 40q4-4 0-8" fill="none" strokeWidth="2" />
    </>,
  ],
  storm: [
    <>
      <Room wall={NIGHT_WALL} /><Window x={102} sky="#56648c"><Rain w={42} h={38} /></Window>
      <Bed x={20}><InBed who="leo" face="happy" /></Bed>
    </>,
    <>
      <Room wall="#b3b8d6" />
      <Window x={102} sky="#3a4263"><path d="M24 2L12 20H21L15 36L32 15H23L30 2Z" fill="#f6e08a" /></Window>
      <path d="M96 14l-8-5M94 30H84M96 46l-8 5" fill="none" strokeWidth="3" />
      <Bed x={20} high><InBed who="leo" face="scared" /></Bed>
    </>,
    <>
      <Room wall={NIGHT_WALL} /><Window x={112} sky="#56648c"><Rain w={42} h={38} /></Window>
      <Bed x={8}><InBed who="leo" face="worried" /></Bed>
      <Person who="mom" x={92} y={112} hands={[[-26, -26], [13, -15]]} />
      <circle cx="56" cy="79" r="4" fill="#f6d3aa" />
    </>,
    <>
      <Room wall={NIGHT_WALL} /><Window x={102} sky="#2f3b66"><Moon x={11} y={11} /></Window>
      <Bed x={20}><InBed who="leo" face="asleep" /></Bed>
      <path d="M62 50h8l-8 8h8M76 36h6l-6 6h6" fill="none" strokeWidth="2" />
    </>,
  ],
  picnic: [
    <><Hill /><Sun x={24} /><Bag x={28} y={106} color="#e07a5f" /><Person who="mia" x={36} y={106} /><Bag x={80} y={74} color="#5b8def" /><Person who="dad" x={94} y={80} hands={[[-20, -18], [13, -15]]} /></>,
    <>
      <Hill top /><Sun /><Person who="dad" x={112} y={106} />
      <Person who="mia" x={50} y={106} face="worried" hands={[[4, -18], [-4, -18]]} />
      <path d="M34 82q-4 4 0 8M66 82q4 4 0 8" fill="none" strokeWidth="2" />
      <Bubble x={78} y={22}><g transform="scale(1.4)"><Sandwich x={0} y={1} /></g></Bubble>
    </>,
    <>
      <Hill top /><Sun /><Person who="dad" x={120} y={108} />
      <Person who="mia" x={50} y={106} face="worried" legs="sit" hands={[[10, -24], [22, -26]]} />
      <LunchBox x={76} y={102} />
      <path d="M66 68l-4-7M76 66v-8M86 68l4-7" fill="none" strokeWidth="2.5" />
    </>,
    <>
      <Hill top /><Sun />
      <Person who="mia" x={36} y={108} face="joy" legs="sit" hands={[[-10, -14], [18, -30]]} /><Sandwich x={57} y={76} />
      <LunchBox x={82} y={110} open />
      <Person who="dad" x={124} y={110} face="joy" hands={[[-18, -30], [13, -15]]} /><Sandwich x={99} y={70} />
    </>,
  ],
  ball: [
    <><Park /><Tree x={132} /><Bench x={60} /><Person who="leo" x={58} y={98} face="sad" legs="sit" /></>,
    <><Park /><Bench x={42} /><Person who="leo" x={40} y={98} legs="sit" /><Person who="mia" x={116} hands={LEFT} /><Ball x={93} y={76} /></>,
    <>
      <Park /><Sun /><Person who="leo" x={34} face="joy" legs="run" hands={[[-18, -32], [17, -36]]} />
      <Ball x={80} y={84} /><path d="M64 92q4-4 6-6M62 84h6" fill="none" strokeWidth="2.5" />
      <Person who="mia" x={126} face="joy" hands={UP} />
    </>,
    <>
      <Park sky="#fbd3a6" /><Sun x={136} y={74} low /><path d="M110 84Q135 80 160 84V100H110Z" fill="#a9d391" stroke="none" />
      <Tree x={30} y={100} />
      <Person who="leo" x={64} y={110} face="sleepy" legs="sit" hands={[[-10, -14], [9, -44]]} />
      <Person who="mia" x={104} y={110} face="sleepy" legs="sit" /><Ball x={142} y={106} />
    </>,
  ],
  puppy: [
    <>
      <Park /><ellipse cx="82" cy="104" rx="54" ry="11" fill="#7a5230" />
      <Puppy x={76} y={102} size={1.5} muddy />
      <g fill="#7a5230" stroke="none"><circle cx="24" cy="76" r="4" /><circle cx="36" cy="62" r="3" /><circle cx="134" cy="70" r="4" /><circle cx="122" cy="52" r="3" /></g>
    </>,
    <>
      <Room wall="#e1eef5" />
      <Tub x={102}><Puppy x={-4} y={86} size={1.150} /></Tub>
      <Suds at={[[76, 80, 6], [88, 77, 7], [102, 80, 6], [116, 78, 7], [128, 81, 5], [92, 62, 5], [136, 50, 4], [70, 46, 4]]} />
      <Person who="leo" x={38} hands={[[18, -36], [22, -28]]} />
    </>,
    <>
      <Room wall="#e1eef5" /><Puppy x={102} y={108} size={1.2} wet />
      <Person who="leo" x={34} face="scared" hands={[[-16, -50], [15, -50]]} />
      <path d="M56 52l-7 1M58 64l-7 2M56 78l-7 3" fill="none" stroke="#4a86c5" strokeWidth="3" />
      <ellipse cx="100" cy="112" rx="38" ry="4" fill="#8fc3ee" />
    </>,
    <>
      <Room wall="#e1eef5" /><Puppy x={100} y={110} size={1.2} />
      <path d="M76 84Q96 74 114 86L118 106H74Z" fill="#f2a08c" /><path d="M76 99H117" fill="none" stroke="#fff" strokeWidth="3" />
      <Person who="leo" x={48} face="joy" hands={[[18, -24], [26, -22]]} />
      <path d="M136 38l2 5 5 2-5 2-2 5-2-5-5-2 5-2ZM66 28l1.5 4 4 1.5-4 1.5-1.5 4-1.5-4-4-1.5 4-1.500Z" fill="#f6e08a" />
    </>,
  ],
  thirsty: [
    <><Park sky="#fdf0c4" /><Sun x={128} y={26} low /><Tree x={22} /><Person who="mia" x={80} face="joy" legs="run" hands={[[-18, -34], [17, -36]]} /></>,
    <>
      <Park sky="#fdf0c4" /><Sun x={24} y={24} low />
      <Person who="mia" x={70} face="worried" hands={[[-13, -15], [21, -38]]} /><Bottle x={97} y={74} turn={160} />
      <path d="M102 92v5" fill="none" stroke="#4a86c5" strokeWidth="3" />
    </>,
    <>
      <Park sky="#fdf0c4" /><Tap x={138} /><Person who="leo" x={104} />
      <Person who="mia" x={38} face="worried" hands={RIGHT} /><Bottle x={60} y={76} />
    </>,
    <>
      <Park sky="#fdf0c4" /><Tap x={124} on />
      <Person who="mia" x={74} face="joy" hands={[[-13, -15], [15, -34]]} /><Bottle x={92} y={68} turn={-35} full />
      <Person who="leo" x={28} />
    </>,
  ],
  shoes: [
    <><Park /><House x={34} /><Bag x={74} color="#e07a5f" /><Person who="leo" x={84} /><Bag x={118} color="#8a5fc4" /><Person who="mia" x={128} /></>,
    <>
      <Park />
      <Bag x={32} y={104} color="#e07a5f" /><Person who="leo" x={42} y={110} face="worried" legs="sit" hands={[[-10, -14], [18, -44]]} />
      <path d="M60 104q5-7 9-1M60 106q7 4 11 2" fill="none" stroke="#d64545" strokeWidth="2.5" />
      <Person who="mia" x={132} y={98} face="away" /><rect x="123" y="64" width="18" height="21" rx="5" fill="#8a5fc4" />
    </>,
    <>
      <Park />
      <Bag x={50} y={104} color="#e07a5f" /><Person who="leo" x={60} y={110} legs="sit" hands={[[12, -12], [19, -10]]} />
      <Bag x={118} color="#8a5fc4" /><Person who="mia" x={108} hands={LEFT} />
    </>,
    <><Park /><School /><Bag x={18} color="#8a5fc4" /><Person who="mia" x={28} hands={RIGHT} /><Person who="leo" x={66} hands={LEFT} face="joy" /></>,
  ],
};

export function StoryPicture({ page: [story, page], label }: { page: PageRef; label?: string }) {
  return (
    <svg
      viewBox="0 0 160 120"
      className="story-picture"
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      stroke={INK}
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {PAGES[story][page]}
    </svg>
  );
}
