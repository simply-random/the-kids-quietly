import type { ReactNode } from 'react';
import { kidSfx } from './audio';
import { t } from './i18n';
import { KidIcon } from './Icons';

interface LessonProps {
  /** What is being said now. */
  say: string;
  step: number;
  steps: number;
  /** Left out while the child still has something to do. */
  onNext?: () => void;
  onSkip: () => void;
  children: ReactNode;
}

/** A short demonstration before a new idea: one picture at a time, never scored, and easy to leave. */
export function Lesson({ say, step, steps, onNext, onSkip, children }: LessonProps) {
  const last = step === steps - 1;
  return (
    <section className="teach-lesson" aria-label={t('Show me')}>
      <p className="teach-say" role="status">
        {say}
      </p>
      {children}
      <div className="teach-row">
        <button type="button" className="tkq-btn" onClick={onSkip} style={{ visibility: last && onNext ? 'hidden' : 'visible' }}>
          {t('Skip')}
        </button>
        <span className="teach-dots" aria-hidden="true">
          {Array.from({ length: steps }, (_, i) => (
            <span key={i} className={i <= step ? 'is-on' : ''} />
          ))}
        </span>
        <button
          type="button"
          className={`tkq-btn tkq-btn--primary teach-next${onNext ? ' is-hint-pulse' : ''}`}
          disabled={!onNext}
          onClick={() => {
            kidSfx.tap();
            onNext?.();
          }}
        >
          {last ? t('Let’s play') : t('Next')}
          <KidIcon name="play" size={20} />
        </button>
      </div>
    </section>
  );
}
