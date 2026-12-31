import { useEffect, useRef, useState } from 'react';

interface ParentGateProps {
  open: boolean;
  onUnlock: () => void;
  onClose: () => void;
}

const HOLD_MS = 1400;

export function ParentGate({ open, onUnlock, onClose }: ParentGateProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const [progress, setProgress] = useState(0);
  const timerRef = useRef<number | null>(null);
  const startedRef = useRef<number>(0);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      setProgress(0);
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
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
        <h2>Grown-Ups Only</h2>
        <button type="button" className="tkq-btn" onClick={onClose} aria-label="Close">
          ✕
        </button>
      </div>
      <div className="tkq-dialog-body">
        <p style={{ margin: 0, color: 'var(--ink-muted)', lineHeight: 1.45 }}>
          Press and hold the button below for a moment to open Parent Corner.
        </p>
        <button
          type="button"
          className="gate-hold-btn"
          onPointerDown={startHold}
          onPointerUp={stopHold}
          onPointerLeave={stopHold}
          onPointerCancel={stopHold}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onUnlock();
            }
          }}
        >
          <span className="gate-hold-fill" style={{ width: `${progress}%` }} />
          <span className="gate-hold-label">
            {progress > 0 ? 'Keep holding…' : 'Hold to Unlock'}
          </span>
        </button>
      </div>
    </dialog>
  );
}
