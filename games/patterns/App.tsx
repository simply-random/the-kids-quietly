import { useCallback, useEffect, useRef, useState } from 'react';
import { kidSfx, speakCalm } from '../../shared/audio';
import { t, tx } from '../../shared/i18n';
import { KidIcon } from '../../shared/Icons';
import { KidShell } from '../../shared/KidShell';
import { getInitialTier, nextReview, recordRoundCompletion, setManualTier } from '../../shared/mastery';
import { awardSticker, useProfiles } from '../../shared/profiles';
import { incrementSessionRound } from '../../shared/session';
import { STAGES } from '../../shared/stages';
import {
  generatePatternRound,
  isCorrectPatternChoice,
  type PatternRound,
  type PatternToken,
} from './engine';

function TokenGlyph({ token, size = 46 }: { token: PatternToken; size?: number }) {
  if (token.label) {
    return (
      <div
        style={{
          width: size + 8,
          height: size + 8,
          borderRadius: 14,
          background: token.color,
          display: 'grid',
          placeItems: 'center',
        }}
      >
        <span className="pattern-num-label">{token.label}</span>
      </div>
    );
  }

  return (
    <svg viewBox="0 0 60 60" width={size} height={size} aria-hidden="true">
      {token.shape === 'circle' && <circle cx="30" cy="30" r="22" fill={token.color} stroke="currentColor" strokeWidth="2.5" />}
      {token.shape === 'square' && <rect x="8" y="8" width="44" height="44" rx="10" fill={token.color} stroke="currentColor" strokeWidth="2.5" />}
      {token.shape === 'triangle' && <polygon points="30,6 54,52 6,52" fill={token.color} stroke="currentColor" strokeWidth="2.5" />}
      {token.shape === 'diamond' && <polygon points="30,5 55,30 30,55 5,30" fill={token.color} stroke="currentColor" strokeWidth="2.5" />}
      {token.shape === 'star' && (
        <polygon
          points="30,5 37,22 55,22 40,33 46,51 30,40 14,51 20,33 5,22 23,22"
          fill={token.color}
          stroke="currentColor"
          strokeWidth="2.5"
        />
      )}
    </svg>
  );
}

/** Something due to come back if there is any, otherwise a fresh round. */
function nextRound(profileId: string, tier: number, previous?: PatternRound): PatternRound {
  const due = nextReview(profileId, 'patterns', tier, previous?.key);
  return generatePatternRound(due?.tier ?? tier, Math.random, due?.key);
}

export function PatternsApp() {
  const { active } = useProfiles();
  const stageCfg = STAGES[active.stage];

  const [tier, setTier] = useState<number>(() =>
    getInitialTier(active.id, active.stage, 'patterns'),
  );
  const [round, setRound] = useState<PatternRound>(() => nextRound(active.id, tier));
  const [solved, setSolved] = useState(false);
  const [misses, setMisses] = useState(0);
  const [wobbleId, setWobbleId] = useState<string | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [sticker, setSticker] = useState<string | null>(null);
  const [sessionTick, setSessionTick] = useState(0);
  const nextTimer = useRef<number | undefined>(undefined);
  /** A grown-up or child asked for a hint this round. */
  const helped = useRef(false);

  useEffect(() => () => window.clearTimeout(nextTimer.current), []);

  const startFresh = useCallback(
    (nextTier: number, previous: PatternRound) => {
      helped.current = false;
      // Starting early must cancel the round already queued after a celebration.
      window.clearTimeout(nextTimer.current);
      const next = nextRound(active.id, nextTier, previous);
      setRound(next);
      setSolved(false);
      setMisses(0);
      setWobbleId(null);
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

  const handleChoice = (choice: PatternToken) => {
    if (solved) return;
    if (isCorrectPatternChoice(round, choice.id)) {
      setSolved(true);
      kidSfx.celebrate();
      const earned = awardSticker(active.id);
      setSticker(earned);
      incrementSessionRound(active.id);
      setSessionTick((n) => n + 1);
      const res = recordRoundCompletion(active.id, active.stage, 'patterns', misses, {
        tier: round.tier,
        key: round.key,
        stumbled: misses > 0 || helped.current,
        pickOne: true,
      });
      setTier(res.next.tier);
      nextTimer.current = window.setTimeout(() => {
        startFresh(res.next.tier, round);
      }, 1250);
    } else {
      kidSfx.gentleNudge();
      const nextMisses = misses + 1;
      setMisses(nextMisses);
      setWobbleId(choice.id);
      if (nextMisses >= stageCfg.hintAfterMisses) {
        setShowHint(true);
      }
      window.setTimeout(() => setWobbleId(null), 360);
    }
  };

  const gap = round.gap ?? round.sequence.length;
  const cars = round.sequence.map((tok, i) => (
    <div key={`${tok.id}-${i}`} className="train-car">
      <TokenGlyph token={tok} />
    </div>
  ));

  return (
    <KidShell
      gameId="patterns"
      tier={tier}
      onTierChange={(nextTier) => {
        setTier(nextTier);
        setManualTier(active.id, 'patterns', nextTier);
        startFresh(nextTier, round);
      }}
      onRestart={() => startFresh(tier, round)}
      onHint={() => {
        helped.current = true;
        setShowHint(true);
      }}
      spokenPrompt={round.spokenPrompt}
      celebrationSticker={sticker}
      sessionTick={sessionTick}
    >
      <div className="train-track" aria-label={t('Pattern sequence')}>
        <span style={{ display: 'inline-flex', alignItems: 'center' }} aria-hidden="true">
          <KidIcon name="train" size={38} />
        </span>
        {cars.slice(0, gap)}
        <div className={`train-car ${solved ? 'train-car--solved' : 'train-car--slot'}`}>
          {solved ? (
            <TokenGlyph token={round.answer} />
          ) : (
            <span style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--game-accent)' }}>?</span>
          )}
        </div>
        {cars.slice(gap)}
      </div>

      <div className="train-choices" role="group" aria-label={t('Choices')}>
        {round.choices.map((choice) => {
          const isHinted = showHint && choice.id === round.answer.id;
          const isWobbling = wobbleId === choice.id;
          return (
            <button
              key={choice.id}
              type="button"
              className={`pattern-choice-btn${isWobbling ? ' is-wobble' : ''}${isHinted ? ' is-hint-pulse' : ''}`}
              onClick={() => handleChoice(choice)}
              aria-label={choice.label ? t('Number {n}', { n: choice.label }) : tx(choice.shape)}
            >
              <TokenGlyph token={choice} size={56} />
            </button>
          );
        })}
      </div>
    </KidShell>
  );
}
