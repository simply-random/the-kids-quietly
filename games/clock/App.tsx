import { useCallback, useEffect, useRef, useState } from 'react';
import { kidSfx, speakCalm } from '../../shared/audio';
import { t } from '../../shared/i18n';
import { KidIcon } from '../../shared/Icons';
import { KidShell } from '../../shared/KidShell';
import { getInitialTier, nextReview, recordRoundCompletion, setManualTier } from '../../shared/mastery';
import { awardSticker, useProfiles } from '../../shared/profiles';
import { incrementSessionRound } from '../../shared/session';
import { STAGES } from '../../shared/stages';
import { generateClockRound, handAngles, isSameTime, sayTime, timeKey, type ClockRound, type ClockTime } from './engine';

/**
 * `minutes` adds the minutes round the outside: nothing, room for them, or the numbers themselves.
 * `marks` adds a small mark for every minute, and a long hand that reaches them.
 */
function ClockFace({ time, minutes, marks }: { time: ClockTime; minutes?: 'room' | 'shown'; marks?: boolean }) {
  const angles = handAngles(time);
  return (
    <svg viewBox={minutes ? '-13 -13 126 126' : '0 0 100 100'} className="clock-face" aria-hidden="true">
      {minutes === 'shown' &&
        Array.from({ length: 12 }, (_, i) => {
          const a = ((i + 1) * Math.PI) / 6;
          return (
            <text
              key={i}
              x={50 + Math.sin(a) * 55.5}
              y={50 - Math.cos(a) * 55.5}
              textAnchor="middle"
              dominantBaseline="central"
              fontSize="9"
              fontWeight="700"
              fill="var(--game-accent)"
            >
              {((i + 1) % 12) * 5}
            </text>
          );
        })}
      <circle cx="50" cy="50" r="46" fill="var(--bg-elevated)" stroke="currentColor" strokeWidth="4" />
      {marks &&
        Array.from({ length: 60 }, (_, i) => (
          <line key={i} x1="50" y1="6" x2="50" y2={i % 5 ? 9.5 : 12} stroke="currentColor" strokeWidth={i % 5 ? 0.9 : 1.8} transform={`rotate(${i * 6} 50 50)`} />
        ))}
      {Array.from({ length: 12 }, (_, i) => {
        const a = ((i + 1) * Math.PI) / 6;
        return (
          <text
            key={i}
            x={50 + Math.sin(a) * (marks ? 31.5 : 36)}
            y={50 - Math.cos(a) * (marks ? 31.5 : 36)}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize="11"
            fontWeight="800"
            fill="currentColor"
          >
            {i + 1}
          </text>
        );
      })}
      {/* Short thick hour hand, long thin minute hand */}
      <line x1="50" y1="50" x2="50" y2="33" stroke="var(--game-accent)" strokeWidth="7" strokeLinecap="round" transform={`rotate(${angles.hour} 50 50)`} />
      <line x1="50" y1="50" x2="50" y2={marks ? 11 : 23.5} stroke="currentColor" strokeWidth={marks ? 1.8 : 3.2} strokeLinecap="round" transform={`rotate(${angles.minute} 50 50)`} />
      <circle cx="50" cy="50" r="4.5" fill="currentColor" />
    </svg>
  );
}

/** Something due to come back if there is any, otherwise a fresh round. */
function nextRound(profileId: string, tier: number, previous?: ClockRound): ClockRound {
  const due = nextReview(profileId, 'clock', tier, previous?.key);
  return generateClockRound(due?.tier ?? tier, previous?.shown, Math.random, due?.key);
}

export function ClockApp() {
  const { active } = useProfiles();
  const stageCfg = STAGES[active.stage];

  const [tier, setTier] = useState<number>(() => getInitialTier(active.id, active.stage, 'clock'));
  const [round, setRound] = useState<ClockRound>(() => nextRound(active.id, tier));
  const [solved, setSolved] = useState(false);
  const [misses, setMisses] = useState(0);
  const [wobbleKey, setWobbleKey] = useState<string | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [sticker, setSticker] = useState<string | null>(null);
  const [sessionTick, setSessionTick] = useState(0);
  const nextTimer = useRef<number | undefined>(undefined);
  /** A grown-up or child asked for a hint this round. */
  const helped = useRef(false);

  useEffect(() => () => window.clearTimeout(nextTimer.current), []);

  const startFresh = useCallback(
    (nextTier: number, previous: ClockRound) => {
      helped.current = false;
      window.clearTimeout(nextTimer.current);
      const next = nextRound(active.id, nextTier, previous);
      setRound(next);
      setSolved(false);
      setMisses(0);
      setWobbleKey(null);
      setShowHint(false);
      setSticker(null);
      speakCalm(next.prompt, active.speechEnabled);
    },
    [active.id, active.speechEnabled],
  );

  useEffect(() => {
    speakCalm(round.prompt, active.speechEnabled);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleChoice = (choice: ClockTime) => {
    if (solved) return;
    if (!isSameTime(choice, round.answer)) {
      kidSfx.gentleNudge();
      const nextMisses = misses + 1;
      setMisses(nextMisses);
      setWobbleKey(timeKey(choice));
      if (nextMisses >= stageCfg.hintAfterMisses) setShowHint(true);
      window.setTimeout(() => setWobbleKey(null), 360);
      return;
    }
    setSolved(true);
    setShowHint(false);
    kidSfx.celebrate();
    speakCalm(sayTime(round.answer), active.speechEnabled);
    setSticker(awardSticker(active.id));
    incrementSessionRound(active.id);
    setSessionTick((n) => n + 1);
    const res = recordRoundCompletion(active.id, active.stage, 'clock', misses, {
      tier: round.tier,
      key: round.key,
      stumbled: misses > 0 || helped.current,
      pickOne: true,
    });
    setTier(res.next.tier);
    nextTimer.current = window.setTimeout(() => startFresh(res.next.tier, round), 1800);
  };

  // Once solved, a "later" round moves the big clock on to the answer.
  const bigTime = solved ? round.answer : round.shown;

  return (
    <KidShell
      gameId="clock"
      tier={tier}
      onTierChange={(nextTier) => {
        setTier(nextTier);
        setManualTier(active.id, 'clock', nextTier);
        startFresh(nextTier, round);
      }}
      onRestart={() => startFresh(tier, round)}
      onHint={() => {
        helped.current = true;
        setShowHint(true);
      }}
      spokenPrompt={round.prompt}
      celebrationSticker={sticker}
      sessionTick={sessionTick}
    >
      {stageCfg.showTextLabels && <p className="kid-prompt">{round.prompt}</p>}

      <div className={`clock-big${round.tier === 6 ? ' clock-big--marks' : ''}`} role="img" aria-label={t('Clock')}>
        {/* Counting round in fives is the skill at these levels, so the minutes only show as help. */}
        <ClockFace time={bigTime} marks={round.tier === 6} minutes={round.tier !== 5 && round.tier !== 6 ? undefined : showHint || solved ? 'shown' : 'room'} />
        {/* Shown at every stage: without it a "later" round cannot be solved. */}
        {round.mode === 'later' && (
          <span className="clock-later">
            <KidIcon name="turn" size={20} />{t('+{n} min', { n: round.minutesLater })}
          </span>
        )}
      </div>

      <div className="clock-choices" role="group" aria-label={t('Choices')}>
        {round.choices.map((choice, i) => {
          const key = timeKey(choice);
          const isAnswer = isSameTime(choice, round.answer);
          const label = round.mode === 'hand' ? String(choice.hour) : key;
          return (
            <button
              key={key}
              type="button"
              className={`clock-choice${round.mode === 'match' ? ' clock-choice--face' : ''}${solved && isAnswer ? ' is-right' : ''}${wobbleKey === key ? ' is-wobble' : ''}${showHint && isAnswer ? ' is-hint-pulse' : ''}`}
              onClick={() => handleChoice(choice)}
              aria-label={round.mode === 'match' ? t('Clock {n}', { n: i + 1 }) : label}
            >
              {round.mode === 'match' ? <ClockFace time={choice} /> : label}
            </button>
          );
        })}
      </div>
    </KidShell>
  );
}
