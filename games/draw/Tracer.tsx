import { useEffect, useRef, useState } from 'react';
import { kidSfx } from '../../shared/audio';
import { Board } from './Board';
import { follow, isAstray, isDone, NOT_YET, type DrawRound } from './engine';
import type { Pt } from './paths';
import type { Traced } from './teach';

const DEMO_STEPS = 24;
const DEMO_MS = 70;

interface TracerProps {
  round: DrawRound;
  /** Shows the whole drawing finished, or keeps still for an example. */
  solved: boolean;
  watching: boolean;
  /** Each time this changes to something above 0, a ring shows the way: one stroke, or all of them in an example. */
  demoNo: number;
  onTraced: (traced: Traced) => void;
}

/** A drawing to trace, and a ring that shows how. */
export function Tracer({ round, solved, watching, demoNo, onTraced }: TracerProps) {
  /** Kept in a ref as well, because a finger moves several times between two renders. */
  const place = useRef({ current: 0, at: NOT_YET });
  const [{ current, at }, showPlace] = useState(place.current);
  const [demo, setDemo] = useState<number | null>(null);
  const [nudge, setNudge] = useState(false);
  const finger = useRef<Pt | null>(null);
  const astray = useRef(false);
  const nudgeTimer = useRef<number | undefined>(undefined);
  const demoTimer = useRef<number | undefined>(undefined);

  useEffect(
    () => () => {
      window.clearTimeout(nudgeTimer.current);
      window.clearInterval(demoTimer.current);
    },
    [],
  );

  const moveTo = (next: { current: number; at: number }) => {
    place.current = next;
    showPlace(next);
  };

  /** A ring runs along the line to be drawn next. */
  const showHow = () => {
    const stroke = round.strokes[place.current.current];
    if (!stroke) return;
    window.clearInterval(demoTimer.current);
    let step = 0;
    const from = Math.max(0, place.current.at);
    setDemo(from);
    demoTimer.current = window.setInterval(() => {
      step++;
      if (step > DEMO_STEPS) {
        window.clearInterval(demoTimer.current);
        setDemo(null);
        if (watching) {
          moveTo({ current: place.current.current + 1, at: NOT_YET });
          showHow();
        }
      } else {
        const now = Math.round(from + ((stroke.length - 1 - from) * step) / DEMO_STEPS);
        setDemo(now);
        if (watching) moveTo({ current: place.current.current, at: now });
      }
    }, DEMO_MS);
  };
  useEffect(() => {
    if (demoNo > 0) showHow();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [demoNo]);

  const pointAgain = (traced: Traced) => {
    setNudge(true);
    window.clearTimeout(nudgeTimer.current);
    nudgeTimer.current = window.setTimeout(() => setNudge(false), 700);
    onTraced(traced);
  };

  const handlePoint = (kind: 'down' | 'move' | 'up', p: Pt) => {
    if (watching) return;
    const { current: n, at: before } = place.current;
    const stroke = round.strokes[n];
    if (kind === 'up' || !stroke) {
      finger.current = null;
      return;
    }
    if (kind === 'down' && demo !== null) {
      window.clearInterval(demoTimer.current);
      setDemo(null);
    }
    const now = follow(stroke, before, finger.current ?? p, p, round.reach);
    finger.current = p;

    if (now !== before) {
      astray.current = false;
      if (!isDone(stroke, now)) return moveTo({ current: n, at: now });
      moveTo({ current: n + 1, at: NOT_YET });
      if (n + 1 === round.strokes.length) onTraced('done');
      else kidSfx.step(n);
      return;
    }
    if (kind === 'down') {
      astray.current = isAstray(stroke, before, p, round.reach);
      if (astray.current) pointAgain('lost');
    } else if (before !== NOT_YET && !astray.current && isAstray(stroke, before, p, round.reach)) {
      // Counted once each time the finger leaves.
      astray.current = true;
      pointAgain('away');
    }
  };

  return <Board round={round} current={solved ? round.strokes.length : current} at={at} demo={demo} nudge={nudge} label={round.prompt} onPoint={handlePoint} />;
}
