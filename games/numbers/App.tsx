import { useCallback, useEffect, useRef, useState } from 'react';
import { kidSfx, speakCalm } from '../../shared/audio';
import { t } from '../../shared/i18n';
import { AvatarSvg, KidIcon } from '../../shared/Icons';
import { KidShell } from '../../shared/KidShell';
import { getInitialTier, nextReview, recordRoundCompletion, setManualTier } from '../../shared/mastery';
import { awardSticker, useProfiles } from '../../shared/profiles';
import { incrementSessionRound } from '../../shared/session';
import { STAGES } from '../../shared/stages';
import {
  checkCount,
  countHint,
  generateNumbersRound,
  MAX_TREATS,
  type NumbersRound,
  type TreatKind,
} from './engine';
import { QuizView } from './QuizView';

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

/** Something due to come back if there is any, otherwise a fresh round. */
function nextRound(profileId: string, tier: number, previous?: NumbersRound): NumbersRound {
  const due = nextReview(profileId, 'numbers', tier, previous?.key);
  return generateNumbersRound(due?.tier ?? tier, Math.random, due?.key);
}

export function NumbersApp() {
  const { active } = useProfiles();
  const stageCfg = STAGES[active.stage];
  const [tier, setTier] = useState<number>(() =>
    getInitialTier(active.id, active.stage, 'numbers'),
  );
  const [round, setRound] = useState<NumbersRound>(() => nextRound(active.id, tier));
  const [count, setCount] = useState<number>(() => round.starting);
  const [solved, setSolved] = useState(false);
  const [misses, setMisses] = useState(0);
  const [wobble, setWobble] = useState(false);
  const [wrongChoice, setWrongChoice] = useState<string | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [sticker, setSticker] = useState<string | null>(null);
  const [sessionTick, setSessionTick] = useState(0);
  const nextTimer = useRef<number | undefined>(undefined);
  /** A grown-up or child asked for a hint this round. */
  const helped = useRef(false);

  useEffect(() => () => window.clearTimeout(nextTimer.current), []);

  const startFresh = useCallback(
    (nextTier: number, previous: NumbersRound) => {
      helped.current = false;
      // Starting early must cancel the round already queued after a celebration.
      window.clearTimeout(nextTimer.current);
      const next = nextRound(active.id, nextTier, previous);
      setRound(next);
      setCount(next.starting);
      setSolved(false);
      setMisses(0);
      setWobble(false);
      setWrongChoice(null);
      setShowHint(false);
      setSticker(null);
      speakCalm(next.spokenPrompt, active.speechEnabled);
    },
    [active.id, active.speechEnabled],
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
    setSessionTick((n) => n + 1);
    const res = recordRoundCompletion(active.id, active.stage, 'numbers', finalMisses, {
      tier: round.tier,
      key: round.key,
      stumbled: finalMisses > 0 || helped.current,
      pickOne: round.mode === 'quiz',
    });
    setTier(res.next.tier);
    nextTimer.current = window.setTimeout(() => startFresh(res.next.tier, round), round.mode === 'quiz' ? 1800 : 1300);
  };

  const addOne = () => {
    if (solved) return;
    const nextCount = count + 1;
    if (nextCount > MAX_TREATS) {
      kidSfx.gentleNudge();
      return;
    }
    setCount(nextCount);
    setShowHint(false);
    kidSfx.step(nextCount - 1);
    if (round.mode === 'count') {
      speakCalm(String(nextCount), active.speechEnabled);
    }
  };

  const removeOne = () => {
    if (solved || count <= round.starting) return;
    setCount((c) => c - 1);
    setShowHint(false);
    kidSfx.tap();
  };

  const giveHint = () => {
    helped.current = true;
    setShowHint(true);
    if (round.mode === 'quiz') return;
    speakCalm(countHint(round, count), active.speechEnabled);
  };

  const submitCount = () => {
    if (solved || count === round.starting) return;
    if (checkCount(round, count) === 'match') {
      completeRound(misses);
      return;
    }
    kidSfx.gentleNudge();
    const nextMisses = misses + 1;
    setMisses(nextMisses);
    setWobble(true);
    window.setTimeout(() => setWobble(false), 360);
    if (nextMisses >= stageCfg.hintAfterMisses) giveHint();
  };

  const chooseAnswer = (choice: string) => {
    if (solved) return;
    if (choice === round.quiz?.answer) {
      completeRound(misses);
      return;
    }
    kidSfx.gentleNudge();
    const nextMisses = misses + 1;
    setMisses(nextMisses);
    setWrongChoice(choice);
    window.setTimeout(() => setWrongChoice(null), 360);
    // The hint shows by itself, but only an asked-for one counts as help: the miss already does.
    if (nextMisses >= stageCfg.hintAfterMisses) setShowHint(true);
  };

  const hintTarget = showHint && !solved ? checkCount(round, count) : null;

  return (
    <KidShell
      gameId="numbers"
      tier={tier}
      onTierChange={(nextTier) => {
        setTier(nextTier);
        setManualTier(active.id, 'numbers', nextTier);
        startFresh(nextTier, round);
      }}
      onRestart={() => startFresh(tier, round)}
      onHint={giveHint}
      spokenPrompt={round.spokenPrompt}
      celebrationSticker={sticker}
      sessionTick={sessionTick}
    >
      {round.quiz ? (
        <QuizView
          quiz={round.quiz}
          treat={<TreatSvg kind={round.treatKind} size={24} />}
          solved={solved}
          showHint={showHint}
          wobble={wrongChoice}
          onChoose={chooseAnswer}
        />
      ) : (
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
              className={`numbers-minus-btn${hintTarget === 'over' ? ' is-hint-pulse' : ''}`}
              onClick={removeOne}
              aria-label={t('Remove one treat')}
            >
              −
            </button>
          )}
          <button
            type="button"
            className={`numbers-tap-btn${hintTarget === 'under' ? ' is-hint-pulse' : ''}`}
            onClick={addOne}
            aria-label={t('Add one treat')}
          >
            <span>+</span>
            <TreatSvg kind={round.treatKind} size={30} />
          </button>
          <button
            type="button"
            className={`numbers-done-btn${hintTarget === 'match' ? ' is-hint-pulse' : ''}`}
            onClick={submitCount}
            disabled={count === round.starting}
            aria-label={t('Done')}
          >
            <KidIcon name="check" size={34} />
          </button>
        </div>
      </div>
      )}
    </KidShell>
  );
}
