import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { kidSfx } from '../../shared/audio';
import { keepDrawing, loadDrawings, throwAway, type Mark, type Spot } from '../../shared/drawings';
import { CalmEnding, TimeLeft, useCalmSession } from '../../shared/CalmEnding';
import { t, useLang } from '../../shared/i18n';
import { KidIcon } from '../../shared/Icons';
import { getHubHref } from '../../shared/KidShell';
import { useProfiles } from '../../shared/profiles';
import { registerOfflineSW, reloadWhenRestored } from '../../shared/pwa';
import { FREE_DRAWING } from '../../shared/stages';
import { useStillPage } from '../../shared/stillPage';
import { useTheme } from '../../shared/theme';
import { Kept } from './Kept';
import { COLORS, paint, SIZES, visible, type Step } from './sheet';

/** Paper and crayons, not a game: nothing is right or wrong, or counted. A drawing stays only if the child keeps it. */
export function PaintApp() {
  useTheme();
  useLang();
  const [color, setColor] = useState<(typeof COLORS)[number]>(COLORS[0]);
  const [size, setSize] = useState<(typeof SIZES)[number]>(SIZES[1]);
  const [steps, setSteps] = useState<readonly Step[]>([]);
  const { store, active } = useProfiles();
  const { over, restart } = useCalmSession(active, false);
  const [keptOpen, setKeptOpen] = useState(false);
  const [drawings, setDrawings] = useState(() => loadDrawings(active.id));
  /** The paper as it was last kept or opened, so the same drawing is not kept twice. */
  const [keptSteps, setKeptSteps] = useState<readonly Step[] | null>(null);
  const canvas = useRef<HTMLCanvasElement | null>(null);
  /** Lines being drawn now, one for each finger. */
  const drawing = useRef(new Map<number, Mark>());
  useStillPage(canvas);
  const canKeep = visible(steps).length > 0 && steps !== keptSteps;

  const title = t('Free Drawing');
  useEffect(() => {
    registerOfflineSW('game');
    reloadWhenRestored();
  }, []);
  useEffect(() => {
    document.title = `${title} — The Kids, Quietly`;
  }, [title]);

  const redraw = useCallback(() => {
    const el = canvas.current;
    const ctx = el?.getContext('2d');
    if (!el || !ctx) return;
    const { width, height } = el.getBoundingClientRect();
    const dense = Math.min(2, window.devicePixelRatio || 1);
    el.width = Math.round(width * dense);
    el.height = Math.round(height * dense);
    for (const mark of visible(steps)) paint(ctx, el.width, mark);
    drawing.current.forEach((mark) => paint(ctx, el.width, mark));
  }, [steps]);

  useEffect(() => {
    redraw();
    window.addEventListener('resize', redraw);
    return () => window.removeEventListener('resize', redraw);
  }, [redraw]);

  const spot = (e: PointerEvent): Spot => {
    const box = canvas.current!.getBoundingClientRect();
    return [(e.clientX - box.left) / box.width, (e.clientY - box.top) / box.width];
  };
  const extend = (e: PointerEvent) => {
    const mark = drawing.current.get(e.pointerId);
    const ctx = canvas.current?.getContext('2d');
    if (!mark || !ctx) return;
    mark.points.push(spot(e));
    paint(ctx, canvas.current!.width, mark, mark.points.length - 1);
  };
  const lift = (e: PointerEvent) => {
    const mark = drawing.current.get(e.pointerId);
    if (!mark) return;
    drawing.current.delete(e.pointerId);
    setSteps((all) => [...all, mark]);
  };

  return (
    <div className="kid-shell paint" style={{ '--game-accent': FREE_DRAWING.accent } as CSSProperties}>
      <header className="kid-topbar">
        <div className="kid-topbar-left">
          <a href={getHubHref()} className="kid-icon-btn" aria-label={t('Home page')} title={t('Home page')}>
            <KidIcon name="home" size={26} />
          </a>
          <h1 className="kid-title">{title}</h1>
        </div>
        <div className="kid-topbar-right">
          <button
            type="button"
            className="kid-icon-btn"
            onClick={() => {
              kidSfx.tap();
              setDrawings(loadDrawings(active.id));
              setKeptOpen(true);
            }}
            aria-label={t('My drawings')}
            title={t('My drawings')}
          >
            <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M7 3H21V16H7Z M17 20H3V8 M7 14L12 9L15 12L17 10L21 14" />
            </svg>
          </button>
          <button
            type="button"
            className="kid-icon-btn"
            disabled={steps.length === 0}
            onClick={() => {
              kidSfx.tap();
              setSteps(steps.slice(0, -1));
            }}
            aria-label={t('Undo')}
            title={t('Undo')}
          >
            <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M8 5L3 10L8 15 M3 10H15A5 5 0 0 1 15 20H11" />
            </svg>
          </button>
          <button
            type="button"
            className="kid-icon-btn kid-icon-btn--accent"
            disabled={visible(steps).length === 0}
            onClick={() => {
              kidSfx.tap();
              setSteps([...steps, []]);
            }}
            aria-label={t('New paper')}
            title={t('New paper')}
          >
            <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M6 3H14L19 8V21H6Z M14 3V8H19 M12.5 11.5V17.5 M9.5 14.5H15.5" />
            </svg>
          </button>
        </div>
      </header>

      <TimeLeft child={active} />
      <canvas
        ref={canvas}
        className="paint-paper"
        aria-label={t('Paper to draw on')}
        onPointerDown={(e) => {
          try {
            canvas.current?.setPointerCapture(e.pointerId);
          } catch {
            // The finger is already gone.
          }
          drawing.current.set(e.pointerId, { color: color.value, width: size.width * (color.id === 'eraser' ? 2 : 1), points: [] });
          extend(e);
        }}
        onPointerMove={extend}
        onPointerUp={lift}
        onPointerCancel={lift}
      />

      <div className="paint-tools">
        <div className="paint-row" role="group" aria-label={t('Colors')}>
          {COLORS.map((c) => (
            <button
              key={c.id}
              type="button"
              className={`paint-color paint-color--${c.id}`}
              style={{ backgroundColor: c.value }}
              aria-pressed={c.id === color.id}
              aria-label={t(c.name)}
              title={t(c.name)}
              onClick={() => {
                kidSfx.tap();
                setColor(c);
              }}
            >
              {c.id === 'eraser' && (
                <svg viewBox="0 0 24 24" width="26" height="26" stroke="#2c2a29" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
                  <path d="M9 20L3 14L13 4L21 12L13 20Z" fill="#eeb4c4" />
                  <path d="M8 9L16 17L13 20H9L3 14Z" fill="#ffffff" />
                </svg>
              )}
            </button>
          ))}
        </div>
        <div className="paint-row" role="group" aria-label={t('Line size')}>
          {SIZES.map((s) => (
            <button
              key={s.id}
              type="button"
              className="paint-size"
              aria-pressed={s.id === size.id}
              aria-label={t(s.name)}
              title={t(s.name)}
              onClick={() => {
                kidSfx.tap();
                setSize(s);
              }}
            >
              <svg viewBox="0 0 40 24" width="40" height="24" aria-hidden="true">
                <path d="M6 15C14 3 24 23 34 9" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth={s.id === 'thin' ? 3 : 8} />
              </svg>
            </button>
          ))}
        </div>
      </div>

      {over && (
        <CalmEnding child={active} hubHref={getHubHref()} onRestart={restart}>
          {canKeep && (
            <button type="button" className="tkq-btn" style={{ width: '100%' }} onClick={() => setKeptOpen(true)}>
              {t('Keep this drawing')}
            </button>
          )}
        </CalmEnding>
      )}
      <Kept
        open={keptOpen}
        drawings={drawings}
        canKeep={canKeep}
        onKeep={() => {
          const box = canvas.current!.getBoundingClientRect();
          const kept = keepDrawing(active.id, visible(steps), box.height / box.width, store.profiles.map((p) => p.id));
          if (kept) {
            setKeptSteps(steps);
            setDrawings(loadDrawings(active.id));
          }
          return kept;
        }}
        onOpen={(d) => {
          const next = [...steps, d.marks];
          setSteps(next);
          setKeptSteps(next);
          setKeptOpen(false);
        }}
        onThrowAway={(d) => {
          throwAway(active.id, d.id);
          setDrawings(loadDrawings(active.id));
        }}
        onClose={() => setKeptOpen(false)}
      />
    </div>
  );
}
