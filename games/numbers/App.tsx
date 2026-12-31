import { useCallback, useEffect, useState } from 'react';
import { kidSfx, speakCalm } from '../../shared/audio';
import { AvatarSvg } from '../../shared/Icons';
import { KidShell } from '../../shared/KidShell';
import { getInitialTier, recordRoundCompletion, setManualTier } from '../../shared/mastery';
import { awardSticker, useProfiles } from '../../shared/profiles';
import { incrementSessionRound } from '../../shared/session';
import { generateNumbersRound, isRoundBalanced, type NumbersRound, type TreatKind } from './engine';

function TreatSvg({ kind, size = 34 }: { kind: TreatKind; size?: number }) {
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

export function NumbersApp() {
  const { active } = useProfiles();
  const [tier, setTier] = useState<number>(() =>
    getInitialTier(active.id, active.stage, 'numbers', active.tierOverrides.numbers),
  );
  const [round, setRound] = useState<NumbersRound>(() => generateNumbersRound(tier));
  const [count, setCount] = useState<number>(() => round.starting);
  const [solved, setSolved] = useState(false);
  const [misses, setMisses] = useState(0);
  const [wobble, setWobble] = useState(false);
  const [sticker, setSticker] = useState<string | null>(null);
  const [sessionTick, setSessionTick] = useState(0);

  const startFresh = useCallback(
    (nextTier: number) => {
      const next = generateNumbersRound(nextTier);
      setRound(next);
      setCount(next.starting);
      setSolved(false);
      setMisses(0);
      setWobble(false);
      setSticker(null);
      speakCalm(next.spokenPrompt, active.speechEnabled);
    },
    [active.speechEnabled],
  );

  useEffect(() => {
    speakCalm(round.spokenPrompt, active.speechEnabled);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const completeRound = (finalMisses: number) => {
    setSolved(true);
    kidSfx.celebrate();
    const earned = awardSticker(active.id);
    setSticker(earned);
    incrementSessionRound(active.id);
    setSessionTick((t) => t + 1);
    const res = recordRoundCompletion(active.id, active.stage, 'numbers', finalMisses);
    setTier(res.next.tier);
    window.setTimeout(() => startFresh(res.next.tier), 1300);
  };

  const addOne = () => {
    if (solved) return;
    const nextCount = count + 1;
    if (nextCount > round.target) {
      kidSfx.gentleNudge();
      setMisses((m) => m + 1);
      setWobble(true);
      window.setTimeout(() => setWobble(false), 360);
      return;
    }
    setCount(nextCount);
    kidSfx.step(nextCount - 1);
    if (round.mode === 'count') {
      speakCalm(String(nextCount), active.speechEnabled);
    }
    if (isRoundBalanced(round, nextCount)) {
      completeRound(misses);
    }
  };

  const removeOne = () => {
    if (solved || count <= round.starting) return;
    setCount((c) => c - 1);
    kidSfx.tap();
  };

  return (
    <KidShell
      gameId="numbers"
      tier={tier}
      onTierChange={(nextTier) => {
        setTier(nextTier);
        setManualTier(active.id, 'numbers', nextTier);
        startFresh(nextTier);
      }}
      onRestart={() => startFresh(tier)}
      onHint={() => {
        const remaining = round.target - count;
        if (remaining > 0) {
          speakCalm(`${remaining} more to go`, active.speechEnabled);
        }
      }}
      celebrationSticker={sticker}
      sessionTick={sessionTick}
    >
      <div className={`numbers-card${wobble ? ' is-wobble' : ''}`}>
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

        <div className="numbers-bowl" aria-label={`${count} treats in the bowl`}>
          {count === 0 ? (
            <span style={{ color: 'var(--ink-muted)', fontWeight: 700 }}>Tap + below</span>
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
              className="numbers-minus-btn"
              onClick={removeOne}
              aria-label="Remove one treat"
            >
              −
            </button>
          )}
          <button
            type="button"
            className="numbers-tap-btn"
            onClick={addOne}
            aria-label="Add one treat"
          >
            <span>+</span>
            <TreatSvg kind={round.treatKind} size={30} />
          </button>
        </div>
      </div>
    </KidShell>
  );
}
