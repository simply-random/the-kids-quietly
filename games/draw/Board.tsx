import { useRef, type PointerEvent, type ReactNode } from 'react';
import { useStillPage } from '../../shared/stillPage';
import { WordPictureSvg } from '../../shared/WordPictures';
import { heading, NOT_YET, type DrawRound } from './engine';
import { WRITING_LINES, type Pt, type Stroke } from './paths';

const toPoints = (s: Stroke) => s.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');

/** A dot, such as the one on an i, needs two points to be drawn. */
function Line({ stroke, className, width }: { stroke: Stroke; className: string; width: number }) {
  const points = stroke.length === 1 ? [stroke[0], [stroke[0][0] + 0.1, stroke[0][1]] as Pt] : stroke;
  return <polyline points={toPoints(points)} className={className} strokeWidth={width} />;
}

const ROAD_WIDTH: Record<DrawRound['kind'], number> = { road: 46, shape: 30, picture: 0, letter: 28, character: 26 };

interface BoardProps {
  round: DrawRound;
  /** The stroke being drawn; past the last one when all are done. */
  current: number;
  at: number;
  /** Where the example dot is, when showing how. */
  demo: number | null;
  /** Draws the eye back to where the line goes on. */
  nudge: boolean;
  label: string;
  onPoint: (kind: 'down' | 'move' | 'up', p: Pt) => void;
}

export function Board({ round, current, at, demo, nudge, label, onPoint }: BoardProps) {
  const ref = useRef<SVGSVGElement | null>(null);
  /** Only the first finger draws; a resting palm does nothing. */
  const pointer = useRef<number | null>(null);
  useStillPage(ref);

  const toBox = (e: PointerEvent): Pt => {
    const box = ref.current!.getBoundingClientRect();
    return [((e.clientX - box.left) * 300) / box.width, ((e.clientY - box.top) * 300) / box.height];
  };
  const lift = (e: PointerEvent) => {
    if (pointer.current !== e.pointerId) return;
    pointer.current = null;
    onPoint('up', toBox(e));
  };

  const { strokes, kind, parts, trip } = round;
  const stroke: Stroke | undefined = strokes[current];
  const road = ROAD_WIDTH[kind];
  const here = stroke?.[Math.max(0, at)];
  const art = (picture: NonNullable<typeof trip>['from'], [x, y]: Pt, size: number): ReactNode => (
    <g transform={`translate(${x - size / 2} ${y - size / 2})`}>
      <WordPictureSvg picture={picture} size={size} />
    </g>
  );
  let drawn = 0;

  return (
    <svg
      ref={ref}
      viewBox="0 0 300 300"
      className={`draw-board draw-board--${kind}`}
      role="img"
      aria-label={label}
      onPointerDown={(e) => {
        if (pointer.current !== null) return;
        pointer.current = e.pointerId;
        try {
          ref.current?.setPointerCapture(e.pointerId);
        } catch {
          // The finger is already gone.
        }
        onPoint('down', toBox(e));
      }}
      onPointerMove={(e) => {
        if (pointer.current === e.pointerId) onPoint('move', toBox(e));
      }}
      onPointerUp={lift}
      onPointerCancel={lift}
    >
      {kind === 'letter' &&
        WRITING_LINES.map((y, i) => (
          <line key={y} x1="30" x2="270" y1={y} y2={y} className="draw-rule" strokeDasharray={i === 1 ? '6 8' : undefined} />
        ))}

      {parts?.map((part, i) => {
        const done = !part.missing || drawn < current;
        if (part.missing) drawn++;
        return (
          <g key={i}>
            {done && part.fill && <polygon points={toPoints(part.line)} fill={part.fill} />}
            <Line stroke={part.line} className={done ? 'draw-ink' : 'draw-dots'} width={5} />
          </g>
        );
      })}

      {/* All the edges first, so that crossing roads open into each other. */}
      {road > 0 && strokes.map((s, i) => <Line key={i} stroke={s} className="draw-edge" width={road + 4} />)}
      {road > 0 && strokes.map((s, i) => <Line key={i} stroke={s} className="draw-road" width={road} />)}
      {road > 0 && stroke && <Line stroke={stroke} className="draw-middle" width={3} />}
      {road > 0 && strokes.slice(0, current).map((s, i) => <Line key={i} stroke={s} className="draw-done" width={road * 0.62} />)}
      {stroke && at !== NOT_YET && (
        <Line stroke={stroke.slice(0, at + 1)} className="draw-done" width={road > 0 ? road * 0.62 : 9} />
      )}

      {trip && art(trip.to, strokes[0][strokes[0].length - 1], 56)}
      {trip && !stroke && art(trip.from, strokes[0][strokes[0].length - 1], 44)}
      {stroke && here && demo === null && (
        <g className={nudge ? 'draw-start is-nudge' : 'draw-start'}>
          {trip ? (
            art(trip.from, here, 56)
          ) : (
            <g className="draw-arrow" transform={`translate(${here[0]} ${here[1]}) rotate(${heading(stroke, at)})`}>
              <circle r="15" />
              {stroke.length > 1 && <path d="M-6 0 H6 M1 -5 L6 0 L1 5" />}
            </g>
          )}
        </g>
      )}
      {stroke && demo !== null && (
        <g className="draw-demo" transform={`translate(${stroke[demo][0]} ${stroke[demo][1]})`}>
          <circle r="17" />
        </g>
      )}
    </svg>
  );
}
