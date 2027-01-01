import { useEffect, useRef, useState } from 'react';
import { kidSfx } from '../../shared/audio';
import { closeDialog, openDialog } from '../../shared/dialog';
import { MAX_DRAWINGS, type Drawing } from '../../shared/drawings';
import { t } from '../../shared/i18n';
import { KidIcon } from '../../shared/Icons';
import { paint, PAPER } from './sheet';

function Small({ drawing }: { drawing: Drawing }) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const width = 260;
  useEffect(() => {
    const ctx = ref.current?.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = PAPER;
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    for (const mark of drawing.marks) paint(ctx, width, mark);
  }, [drawing]);
  return <canvas ref={ref} width={width} height={Math.round(width * drawing.tall)} aria-hidden="true" />;
}

interface KeptProps {
  open: boolean;
  drawings: readonly Drawing[];
  /** There is something new on the paper. */
  canKeep: boolean;
  /** False when it could not be saved. */
  onKeep: () => boolean;
  onOpen: (drawing: Drawing) => void;
  onThrowAway: (drawing: Drawing) => void;
  onClose: () => void;
}

/** The drawings a child has kept. */
export function Kept({ open, drawings, canKeep, onKeep, onOpen, onThrowAway, onClose }: KeptProps) {
  const ref = useRef<HTMLDialogElement | null>(null);
  /** The drawing about to be thrown away, until that is confirmed. */
  const [leaving, setLeaving] = useState<string | null>(null);
  const [noRoom, setNoRoom] = useState(false);
  const full = drawings.length >= MAX_DRAWINGS;

  useEffect(() => {
    const dlg = ref.current;
    if (!dlg) return;
    setLeaving(null);
    setNoRoom(false);
    if (open && !dlg.open) openDialog(dlg);
    else if (!open && dlg.open) closeDialog(dlg);
  }, [open]);

  return (
    <dialog
      ref={ref}
      className="tkq-dialog"
      aria-label={t('My drawings')}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
    >
      <div className="tkq-dialog-head">
        <h2>{t('My drawings')}</h2>
        <button type="button" className="tkq-btn" onClick={onClose} aria-label={t('Close')}>
          <KidIcon name="close" size={18} />
        </button>
      </div>
      <div className="tkq-dialog-body">
        {canKeep && !full && (
          <button
            type="button"
            className="tkq-btn tkq-btn--primary"
            onClick={() => {
              const kept = onKeep();
              setNoRoom(!kept);
              if (kept) kidSfx.celebrate();
            }}
          >
            {t('Keep this drawing')}
          </button>
        )}
        {(noRoom || (canKeep && full)) && (
          <p className="paint-note" role="status">
            {t('No room left. Throw one away to keep another.')}
          </p>
        )}
        {drawings.length === 0 && !canKeep && <p className="paint-note">{t('Draw something first, then keep it here.')}</p>}
        <ul className="paint-kept">
          {drawings.map((d, i) => (
            <li key={d.id}>
              <button
                type="button"
                className="paint-kept-open"
                disabled={leaving === d.id}
                aria-label={t('Open drawing {n}', { n: i + 1 })}
                onClick={() => {
                  kidSfx.tap();
                  onOpen(d);
                }}
              >
                <Small drawing={d} />
              </button>
              {leaving === d.id ? (
                <div className="paint-kept-ask">
                  <button
                    type="button"
                    className="tkq-btn tkq-btn--danger"
                    onClick={() => {
                      setLeaving(null);
                      setNoRoom(false);
                      onThrowAway(d);
                    }}
                  >
                    {t('Throw away')}
                  </button>
                  <button type="button" className="tkq-btn" onClick={() => setLeaving(null)}>
                    {t('Keep')}
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  className="paint-kept-bin"
                  aria-label={t('Throw away drawing {n}', { n: i + 1 })}
                  onClick={() => {
                    kidSfx.tap();
                    setLeaving(d.id);
                  }}
                >
                  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M4 7H20 M9 7V4H15V7 M6 7L7 20H17L18 7 M10 11V16 M14 11V16" />
                  </svg>
                </button>
              )}
            </li>
          ))}
        </ul>
      </div>
    </dialog>
  );
}
