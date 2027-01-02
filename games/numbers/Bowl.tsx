import { useState } from 'react';
import { kidSfx, speakCalm } from '../../shared/audio';
import type { PlayProps } from '../../shared/Game';
import { t } from '../../shared/i18n';
import { AvatarSvg, KidIcon } from '../../shared/Icons';
import { checkCount, MAX_TREATS, type NumbersRound, type TreatKind } from './engine';

export function TreatSvg({ kind, size = 34 }: { kind: TreatKind; size?: number }) {
  return (
    <svg viewBox="0 0 40 40" width={size} height={size} aria-hidden="true">
      {kind === 'berry' && (
        <g>
          <path d="M20 35 C11 31 8 22 10 15 C12 11 16 10 20 11 C24 10 28 11 30 15 C32 22 29 31 20 35 Z" fill="#e07a5f" stroke="currentColor" strokeWidth="2.2" />
          <path d="M15 11 L20 6 L25 11" fill="none" stroke="#3d9970" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      )}
      {kind === 'apple' && (
        <g>
          <circle cx="20" cy="23" r="12" fill="#e05a47" stroke="currentColor" strokeWidth="2.2" />
          <path d="M20 11 V6 M20 8 Q26 5 27 10" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
        </g>
      )}
      {kind === 'star' && (
        <polygon
          points="20,4 24.5,15 36,15 26.8,22 30.2,34 20,26.8 9.8,34 13.2,22 4,15 15.5,15"
          fill="#eab308"
          stroke="currentColor"
          strokeWidth="2.2"
        />
      )}
      {kind === 'acorn' && (
        <g>
          <path d="M11 18 H29 C29 28 24 34 20 35 C16 34 11 28 11 18 Z" fill="#b07d62" stroke="currentColor" strokeWidth="2.2" />
          <path d="M9 18 C9 12 14 9 20 9 C26 9 31 12 31 18 Z" fill="#6f4e37" stroke="currentColor" strokeWidth="2.2" />
          <path d="M20 9 V5" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
        </g>
      )}
    </svg>
  );
}

/** A bowl to fill one by one. The child says when it is done. */
export function Bowl({ round, solved, glow, wobble, watching, at, speech, onChoose }: PlayProps<NumbersRound> & { speech: boolean }) {
  const [filled, setCount] = useState(round.starting);
  const count = at ?? filled;

  const addOne = () => {
    if (solved || watching) return;
    if (count >= MAX_TREATS) return kidSfx.gentleNudge();
    setCount(count + 1);
    kidSfx.step(count);
    speakCalm(String(count + 1), speech);
  };
  const removeOne = () => {
    if (solved || count <= round.starting) return;
    setCount(count - 1);
    kidSfx.tap();
  };
  const target = glow && !solved ? checkCount(round, count) : null;

  return (
    <div className={`numbers-card${wobble !== null ? ' is-wobble' : ''}`}>
      <div className="numbers-header">
        <div className="numbers-animal" aria-hidden="true">
          <AvatarSvg id={round.animalId} size={64} />
        </div>
        <div className="numbers-target-badge">
          <span className="numbers-target-num">
            {round.mode === 'balance' ? `${round.leftSumLabel}` : round.target}
          </span>
          {round.mode !== 'balance' && (
            <div className="numbers-dots" aria-hidden="true">
              {Array.from({ length: round.target }, (_, i) => (
                <span key={i} className={`numbers-dot${i < count ? ' is-on' : ''}`} />
              ))}
            </div>
          )}
          {round.mode === 'balance' && (
            <span style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--ink-muted)', marginTop: 4 }}>
              {round.starting} + {count - round.starting} = {count}
            </span>
          )}
        </div>
      </div>

      <div className="numbers-bowl" aria-label={t('{n} treats in the bowl', { n: count })}>
        {count === 0 ? (
          <span style={{ color: 'var(--ink-muted)', fontWeight: 700 }}>{t('Tap + below')}</span>
        ) : (
          Array.from({ length: count }, (_, i) => (
            <span key={i} className="numbers-berry" aria-hidden="true">
              <TreatSvg kind={round.treatKind} size={36} />
            </span>
          ))
        )}
      </div>

      <div className="numbers-actions">
        {count > round.starting && (
          <button
            type="button"
            className={`numbers-minus-btn${target === 'over' ? ' is-hint-pulse' : ''}`}
            onClick={removeOne}
            aria-label={t('Remove one treat')}
          >
            −
          </button>
        )}
        <button
          type="button"
          className={`numbers-tap-btn${target === 'under' ? ' is-hint-pulse' : ''}`}
          onClick={addOne}
          aria-label={t('Add one treat')}
        >
          <span>+</span>
          <TreatSvg kind={round.treatKind} size={30} />
        </button>
        <button
          type="button"
          className={`numbers-done-btn${target === 'match' ? ' is-hint-pulse' : ''}`}
          onClick={() => onChoose(String(count))}
          disabled={count === round.starting || solved}
          aria-label={t('Done')}
        >
          <KidIcon name="check" size={34} />
        </button>
      </div>
    </div>
  );
}
