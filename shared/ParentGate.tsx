import { useEffect, useRef, useState } from 'react';
import { closeDialog, openDialog } from './dialog';
import { t } from './i18n';
import { KidIcon } from './Icons';

interface ParentGateProps {
  open: boolean;
  onUnlock: () => void;
  onClose: () => void;
}

const HOLD_MS = 1400;

interface MathChallenge {
  a: number;
  b: number;
  answer: number;
  options: number[];
}

function makeMathChallenge(): MathChallenge {
  const a = Math.floor(Math.random() * 5) + 3; // 3..7
  const b = Math.floor(Math.random() * 4) + 2; // 2..5
  const answer = a + b;
  const set = new Set<number>([answer, answer + 2, Math.max(2, answer - 1)]);
  const options = [...set].sort((x, y) => x - y);
  return { a, b, answer, options };
}

export function ParentGate({ open, onUnlock, onClose }: ParentGateProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const [progress, setProgress] = useState(0);
  const [math, setMath] = useState<MathChallenge>(() => makeMathChallenge());
  const timerRef = useRef<number | null>(null);
  const startedRef = useRef<number>(0);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      setProgress(0);
      setMath(makeMathChallenge());
      openDialog(dialog);
    } else if (!open && dialog.open) {
      closeDialog(dialog);
    }
  }, [open]);

  const stopHold = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setProgress(0);
  };

  useEffect(() => stopHold, [open]);

  const startHold = () => {
    stopHold();
    startedRef.current = Date.now();
    timerRef.current = window.setInterval(() => {
      const pct = Math.min(100, ((Date.now() - startedRef.current) / HOLD_MS) * 100);
      setProgress(pct);
      if (pct >= 100) {
        stopHold();
        onUnlock();
      }
    }, 30);
  };

  return (
    <dialog
      ref={dialogRef}
      className="tkq-dialog"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
    >
      <div className="tkq-dialog-head">
        <h2>
          <KidIcon name="lock" size={20} />
          {t('Grown-Ups Only')}
        </h2>
        <button type="button" className="tkq-btn" onClick={onClose} aria-label={t('Close')}>
          <KidIcon name="close" size={18} />
        </button>
      </div>
      <div className="tkq-dialog-body">
        <p style={{ margin: 0, color: 'var(--ink-muted)', lineHeight: 1.45 }}>
          {t('Tap the answer to {sum}:', { sum: `${math.a} + ${math.b}` })}
        </p>
        <div className="gate-math-row">
          {math.options.map((opt) => (
            <button
              key={opt}
              type="button"
              className="gate-math-btn"
              onClick={() => {
                if (opt === math.answer) {
                  onUnlock();
                } else {
                  setMath(makeMathChallenge());
                }
              }}
            >
              {opt}
            </button>
          ))}
        </div>

        <div className="gate-divider">{t('or')}</div>

        <button
          type="button"
          className="gate-hold-btn"
          onPointerDown={startHold}
          onPointerUp={stopHold}
          onPointerLeave={stopHold}
          onPointerCancel={stopHold}
          onContextMenu={(e) => e.preventDefault()}
        >
          <span className="gate-hold-fill" style={{ width: `${progress}%` }} />
          <span className="gate-hold-label">
            {progress > 0 ? t('Keep holding…') : t('Hold to Unlock')}
          </span>
        </button>
      </div>
    </dialog>
  );
}
