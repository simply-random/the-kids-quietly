import { useEffect, useRef, useState } from 'react';
import { closeDialog, openDialog } from './dialog';
import { t } from './i18n';
import { KidIcon } from './Icons';

interface ParentGateProps {
  open: boolean;
  onUnlock: () => void;
  onClose: () => void;
}

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'];

/** A times table with a two-digit answer: quick for a grown-up, and too hard to tap by chance. */
export function makeGateQuestion(previous?: string): { sum: string; answer: string } {
  const a = Math.floor(Math.random() * 7) + 3; // 3..9
  const b = Math.floor(Math.random() * 4) + 6; // 6..9
  const sum = `${a} × ${b}`;
  return sum === previous ? makeGateQuestion(previous) : { sum, answer: String(a * b) };
}

export function ParentGate({ open, onUnlock, onClose }: ParentGateProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const [question, setQuestion] = useState(() => makeGateQuestion());
  const [typed, setTyped] = useState('');
  const [missed, setMissed] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      setQuestion((q) => makeGateQuestion(q.sum));
      setTyped('');
      setMissed(false);
      openDialog(dialog);
    } else if (!open && dialog.open) {
      closeDialog(dialog);
    }
  }, [open]);

  const press = (digit: string) => {
    const next = typed + digit;
    if (next.length < question.answer.length) {
      setTyped(next);
      setMissed(false);
      return;
    }
    setTyped('');
    if (next === question.answer) {
      onUnlock();
    } else {
      setMissed(true);
      setQuestion(makeGateQuestion(question.sum));
    }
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
      onKeyDown={(e) => {
        if (/^\d$/.test(e.key)) press(e.key);
        else if (e.key === 'Backspace') setTyped('');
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
        <p style={{ margin: 0, color: 'var(--ink-muted)', lineHeight: 1.45 }} role="status">
          {missed ? t('Not quite. Try this one:') : t('Type the answer:')}
        </p>
        <p className="gate-sum" aria-live="polite">
          {question.sum} = <span>{typed || '?'}</span>
        </p>
        <div className="gate-keys">
          {KEYS.map((key) => (
            <button key={key} type="button" className="gate-key" onClick={() => press(key)}>
              {key}
            </button>
          ))}
        </div>
      </div>
    </dialog>
  );
}
