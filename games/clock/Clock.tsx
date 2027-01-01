import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { useStillPage } from '../../shared/stillPage';
import { addMinutes, handAngles, sayTime, type ClockTime } from './engine';
import { moveHand, nearestHand, type Hand } from './teach';

interface ClockFaceProps {
  time: ClockTime;
  /** The minutes round the outside: nothing, room for them, or the numbers themselves. */
  minutes?: 'room' | 'shown';
  /** A small mark for every minute, and a long hand that reaches them. */
  marks?: boolean;
  /** The hand being talked about. The other one fades. */
  hand?: Hand;
  /** Shades how far round the long hand has gone. */
  sweep?: boolean;
  /** A faint hand where it should go. */
  ghost?: { hand: Hand; time: ClockTime };
}

export function ClockFace({ time, minutes, marks, hand, sweep, ghost }: ClockFaceProps) {
  const angles = handAngles(time);
  const end = (angles.minute * Math.PI) / 180;
  const faded = (h: Hand) => (hand && hand !== h ? 0.22 : 1);
  const tip = (h: Hand) => (h === 'hour' ? 33 : marks ? 11 : 23.5);
  return (
    <svg viewBox={minutes ? '-13 -13 126 126' : '0 0 100 100'} className="clock-face" aria-hidden="true">
      {minutes === 'shown' &&
        Array.from({ length: 12 }, (_, i) => {
          const a = ((i + 1) * Math.PI) / 6;
          return (
            <text
              key={i}
              x={50 + Math.sin(a) * 55.5}
              y={50 - Math.cos(a) * 55.5}
              textAnchor="middle"
              dominantBaseline="central"
              fontSize="9"
              fontWeight="700"
              fill="var(--game-accent)"
            >
              {((i + 1) % 12) * 5}
            </text>
          );
        })}
      <circle cx="50" cy="50" r="46" fill="var(--bg-elevated)" stroke="currentColor" strokeWidth="4" />
      {sweep && angles.minute > 0 && (
        <path
          d={`M50 50V6A44 44 0 ${angles.minute > 180 ? 1 : 0} 1 ${50 + Math.sin(end) * 44} ${50 - Math.cos(end) * 44}Z`}
          fill="var(--game-accent)"
          opacity="0.25"
        />
      )}
      {marks &&
        Array.from({ length: 60 }, (_, i) => (
          <line key={i} x1="50" y1="6" x2="50" y2={i % 5 ? 9.5 : 12} stroke="currentColor" strokeWidth={i % 5 ? 0.9 : 1.8} transform={`rotate(${i * 6} 50 50)`} />
        ))}
      {Array.from({ length: 12 }, (_, i) => {
        const a = ((i + 1) * Math.PI) / 6;
        return (
          <text
            key={i}
            x={50 + Math.sin(a) * (marks ? 31.5 : 36)}
            y={50 - Math.cos(a) * (marks ? 31.5 : 36)}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize="11"
            fontWeight="800"
            fill="currentColor"
          >
            {i + 1}
          </text>
        );
      })}
      {ghost && (
        <line
          x1="50"
          y1="50"
          x2="50"
          y2={tip(ghost.hand)}
          stroke="var(--game-accent)"
          strokeWidth="5"
          strokeDasharray="5 4"
          transform={`rotate(${handAngles(ghost.time)[ghost.hand]} 50 50)`}
        />
      )}
      {/* Short thick hour hand, long thin minute hand */}
      <line x1="50" y1="50" x2="50" y2={tip('hour')} stroke="var(--game-accent)" strokeWidth="7" strokeLinecap="round" opacity={faded('hour')} transform={`rotate(${angles.hour} 50 50)`} />
      <line x1="50" y1="50" x2="50" y2={tip('minute')} stroke="currentColor" strokeWidth={marks ? 1.8 : 3.2} strokeLinecap="round" opacity={faded('minute')} transform={`rotate(${angles.minute} 50 50)`} />
      <circle cx="50" cy="50" r="4.5" fill="currentColor" />
    </svg>
  );
}

const total = (t: ClockTime) => (t.hour % 12) * 60 + t.minute;
/** E-readers flash on every change, and some people ask for less motion: there the hands jump. */
const isStill = () =>
  document.documentElement.dataset.theme === 'eink' || !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** A clock whose hands turn forward to a new time, the short one creeping along as on a real clock. */
export function MovingClock({ moving, ...face }: ClockFaceProps & { moving: boolean }) {
  const { time } = face;
  const [shown, setShown] = useState(time);
  const from = useRef(time);

  useEffect(() => {
    const start = from.current;
    const way = (total(time) - total(start) + 720) % 720;
    from.current = time;
    if (!moving || way === 0 || isStill()) {
      setShown(time);
      return;
    }
    const began = Date.now();
    const lasts = Math.min(2800, 700 + way * 30);
    const timer = window.setInterval(() => {
      const part = Math.min(1, (Date.now() - began) / lasts);
      const eased = part < 0.5 ? 2 * part * part : 1 - 2 * (1 - part) * (1 - part);
      setShown(part === 1 ? time : addMinutes(start, way * eased));
      if (part === 1) window.clearInterval(timer);
    }, 33);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [time.hour, time.minute, moving]);

  return <ClockFace {...face} time={moving ? shown : time} />;
}

interface TurnClockProps extends ClockFaceProps {
  label: string;
  /** The hand that turns. Left out, it is the one nearest the finger. */
  turns?: Hand;
  snap: number;
  stayInHour?: boolean;
  onMove: (time: ClockTime) => void;
  /** The finger has let go. */
  onLeave: (time: ClockTime) => void;
}

/** A clock to turn by dragging, tapping where the hand should go, or with the arrow keys. */
export function TurnClock({ label, turns, snap, stayInHour, onMove, onLeave, ...face }: TurnClockProps) {
  const { time } = face;
  const ref = useRef<HTMLDivElement | null>(null);
  const held = useRef<{ hand: Hand; id: number; time: ClockTime } | null>(null);
  useStillPage(ref);

  const spot = (e: PointerEvent) => {
    const box = ref.current!.getBoundingClientRect();
    const x = e.clientX - box.left - box.width / 2;
    const y = e.clientY - box.top - box.height / 2;
    return { degrees: (Math.atan2(x, -y) * 180) / Math.PI, distance: (Math.hypot(x, y) / box.width) * (face.minutes ? 126 : 100) };
  };
  const follow = (e: PointerEvent) => {
    const now = held.current;
    if (!now || now.id !== e.pointerId) return;
    const { degrees, distance } = spot(e);
    // In the very middle every direction is the same.
    if (distance < 6) return;
    now.time = moveHand(now.time, now.hand, degrees, snap, stayInHour);
    onMove(now.time);
  };
  const leave = (e: PointerEvent) => {
    const now = held.current;
    if (!now || now.id !== e.pointerId) return;
    held.current = null;
    onLeave(now.time);
  };
  const press = (e: KeyboardEvent) => {
    const way = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : 0;
    if (!way) return;
    e.preventDefault();
    const step = addMinutes(time, way * (turns === 'hour' ? 60 : snap));
    const next = stayInHour && turns !== 'hour' ? { ...step, hour: time.hour } : step;
    onMove(next);
    onLeave(next);
  };

  return (
    <div
      ref={ref}
      className="clock-turn"
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={719}
      aria-valuenow={total(time)}
      aria-valuetext={sayTime(time)}
      onKeyDown={press}
      onPointerDown={(e) => {
        if (held.current) return;
        try {
          ref.current?.setPointerCapture(e.pointerId);
        } catch {
          // The finger is already gone.
        }
        const { degrees, distance } = spot(e);
        held.current = { hand: turns ?? nearestHand(time, degrees, distance), id: e.pointerId, time };
        follow(e);
      }}
      onPointerMove={follow}
      onPointerUp={leave}
      onPointerCancel={leave}
    >
      <ClockFace {...face} />
    </div>
  );
}
