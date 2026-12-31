import { useCallback, useEffect, useState } from 'react';
import { kidSfx, speakCalm } from '../../shared/audio';
import { KidShell } from '../../shared/KidShell';
import { getInitialTier, recordRoundCompletion, setManualTier } from '../../shared/mastery';
import { awardSticker, useProfiles } from '../../shared/profiles';
import { incrementSessionRound } from '../../shared/session';
import { generateNumbersRound, isRoundBalanced, type NumbersRound } from './engine';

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
            {round.animalEmoji}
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
            <span style={{ color: 'var(--ink-muted)', fontWeight: 700 }}>Tap below to add treats</span>
          ) : (
            Array.from({ length: count }, (_, i) => (
              <span key={i} className="numbers-berry" aria-hidden="true">
                {round.berryEmoji}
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
            <span>{round.berryEmoji}</span>
          </button>
        </div>
      </div>
    </KidShell>
  );
}
