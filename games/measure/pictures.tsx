import { RULER, type CoinId, type Thing } from './engine';

/** One cm or one block, in drawing units. */
const UNIT = 20;
/** Room at each end for the ruler's rounded edge and its 0. */
const MARGIN = 10;
const INK = 'currentColor';

/** Exactly `length` units long from end to end, outline included. */
function ThingShape({ thing, x, y, length }: { thing: Thing; x: number; y: number; length: number }) {
  const left = x + 1;
  const right = x + length * UNIT - 1;
  const line = { stroke: INK, strokeWidth: 2, strokeLinejoin: 'round' } as const;
  if (thing === 'ribbon') {
    return <path d={`M${left} ${y + 3}H${right}V${y + 21}H${left}z`} fill="#d9779b" {...line} />;
  }
  if (thing === 'brush') {
    return (
      <>
        <rect x={left} y={y + 8} width={right - left - 24} height="8" rx="4" fill="#5b8def" {...line} />
        <rect x={right - 27} y={y + 5} width="9" height="14" fill="#d5d8dc" {...line} />
        <path d={`M${right - 18} ${y + 4}H${right}V${y + 20}H${right - 18}z`} fill="#8a5a33" {...line} />
      </>
    );
  }
  return (
    <>
      <path d={`M${right - 16} ${y + 3}L${right} ${y + 12}L${right - 16} ${y + 21}z`} fill="#f3dcb8" {...line} />
      <path d={`M${right - 6} ${y + 8.5}L${right} ${y + 12}L${right - 6} ${y + 15.5}z`} fill={INK} />
      <rect x={left + 8} y={y + 3} width={right - left - 24} height="18" fill="#eab308" {...line} />
      <rect x={left} y={y + 3} width="8" height="18" fill="#e07a5f" {...line} />
    </>
  );
}

const WIDTH = RULER * UNIT + MARGIN * 2;

/** All lengths are drawn to the same scale, so they can be compared. */
export function ThingAlone({ thing, length }: { thing: Thing; length: number }) {
  return (
    <svg viewBox={`0 0 ${WIDTH} 24`} className="measure-thing" aria-hidden="true">
      <ThingShape thing={thing} x={MARGIN} y={0} length={length} />
    </svg>
  );
}

export function ThingOnBlocks({ thing, length, counted }: { thing: Thing; length: number; counted: boolean }) {
  return (
    <svg viewBox={`0 0 ${WIDTH} 54`} className="measure-thing" aria-hidden="true">
      <ThingShape thing={thing} x={MARGIN} y={0} length={length} />
      {Array.from({ length }, (_, i) => (
        <g key={i}>
          <rect x={MARGIN + i * UNIT + 1} y="30" width={UNIT - 2} height={UNIT - 2} rx="3" fill={i % 2 ? '#9fd3a8' : '#f6d77a'} stroke={INK} strokeWidth="1.5" />
          {counted && (
            <text x={MARGIN + (i + 0.5) * UNIT} y="43.5" textAnchor="middle" fontSize="12" fontWeight="800" fill="#2c2a29">
              {i + 1}
            </text>
          )}
        </g>
      ))}
    </svg>
  );
}

/** `counted` numbers the spaces under the thing, as help. */
export function ThingOnRuler({ thing, start, length, counted }: { thing: Thing; start: number; length: number; counted: boolean }) {
  const at = (cm: number) => MARGIN + cm * UNIT;
  return (
    <svg viewBox={`0 0 ${WIDTH} 82`} className="measure-thing" aria-hidden="true">
      <ThingShape thing={thing} x={at(start)} y={0} length={length} />
      <path d={`M${at(start)} 24V42M${at(start + length)} 24V42`} stroke={INK} strokeWidth="1.5" strokeDasharray="3 3" />
      {counted &&
        Array.from({ length }, (_, i) => (
          <text key={i} x={at(start + i + 0.5)} y="38" textAnchor="middle" fontSize="11" fontWeight="800" fill="var(--game-accent)">
            {i + 1}
          </text>
        ))}
      <rect x="1" y="42" width={WIDTH - 2} height="38" rx="5" fill="#f9e7a8" stroke={INK} strokeWidth="2" />
      {Array.from({ length: RULER + 1 }, (_, cm) => (
        <g key={cm}>
          <path d={`M${at(cm)} 42v12`} stroke="#2c2a29" strokeWidth="2" />
          <text x={at(cm)} y="68" textAnchor="middle" fontSize="12" fontWeight="700" fill="#2c2a29">
            {cm}
          </text>
        </g>
      ))}
    </svg>
  );
}

/** Our own plain drawing, not a copy of a real bill: what matters is the number. */
export function BillPicture({ dollars }: { dollars: number }) {
  return (
    <svg viewBox="0 0 100 46" width="70" height="32" aria-hidden="true">
      <rect x="1.5" y="1.5" width="97" height="43" rx="4" fill="#cfe3cd" stroke="#2c2a29" strokeWidth="3" />
      <rect x="7" y="7" width="86" height="32" rx="2" fill="none" stroke="#5d8a5e" strokeWidth="1.5" />
      <circle cx="50" cy="23" r="17" fill="#eef5ec" stroke="#5d8a5e" strokeWidth="1.5" />
      <text x="50" y="23.5" textAnchor="middle" dominantBaseline="central" fontSize="19" fontWeight="800" fill="#2c2a29">
        ${dollars}
      </text>
    </svg>
  );
}

/** Real widths in tenths of a millimetre, so the dime is the smallest, as in a child's hand. */
const COIN_WIDTHS: Record<CoinId, number> = { penny: 190, nickel: 212, dime: 179, quarter: 243 };

/** Our own simple drawings of the backs: shield, domed house, torch and eagle. */
const COIN_BACKS: Record<CoinId, string> = {
  penny: 'M36 32h28v20c0 9-6 14-14 18c-8-4-14-9-14-18zM36 42h28M43 42v22M50 42v28M57 42v22',
  nickel: 'M26 68h48M30 68V52h40v16M26 52h48L50 42zM40 44a10 10 0 0 1 20 0M38 68V52M46 68V52M54 68V52M62 68V52',
  dime: 'M46 46h8l-2 28h-4zM50 46c-8-6-4-12 0-18c4 6 8 12 0 18M36 70c-6-10-6-20-2-28M64 70c6-10 6-20 2-28M31 60l-5-4M30 50l-5-5M69 60l5-4M70 50l5-5',
  quarter: 'M50 38c-10-8-22-8-30-2c4 12 14 18 24 18l-4 16h20l-4-16c10 0 20-6 24-18c-8-6-20-6-30 2zM50 38c-4-4-3-10 2-10c4 0 5 3 7 5l-5 2M46 70v5M54 70v5',
};

export function CoinPicture({ coin, size = 68 }: { coin: CoinId; /** Width of a quarter. */ size?: number }) {
  const width = (size * COIN_WIDTHS[coin]) / COIN_WIDTHS.quarter;
  const copper = coin === 'penny';
  // Dimes and quarters have ridged edges; pennies and nickels are smooth.
  const ridged = coin === 'dime' || coin === 'quarter';
  return (
    <svg viewBox="0 0 100 100" width={width} height={width} aria-hidden="true">
      <circle cx="50" cy="50" r="47" fill={copper ? '#c98a5a' : '#d5d8dc'} stroke="#2c2a29" strokeWidth="4" strokeDasharray={ridged ? '3 2' : undefined} />
      <circle cx="50" cy="50" r="40" fill="none" stroke="#2c2a29" strokeWidth="1.5" opacity="0.6" />
      <path d={COIN_BACKS[coin]} fill={copper ? '#dba67c' : '#eef0f2'} stroke="#2c2a29" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}
