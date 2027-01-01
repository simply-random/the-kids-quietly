import { useCallback, useEffect, useRef, useState } from 'react';
import { kidSfx, speakCalm } from '../../shared/audio';
import { t } from '../../shared/i18n';
import { KidIcon, StickerSvg } from '../../shared/Icons';
import { KidShell } from '../../shared/KidShell';
import { getInitialTier, markTaught, needsLesson, nextReview, recordRoundCompletion, setManualTier } from '../../shared/mastery';
import { awardSticker, useProfiles } from '../../shared/profiles';
import { incrementSessionRound } from '../../shared/session';
import { STAGES } from '../../shared/stages';
import { ClockFace, MovingClock } from './Clock';
import { ClockLesson } from './ClockLesson';
import { generateClockRound, isSameTime, timeKey, type ClockRound, type ClockTime } from './engine';
import { FreeClock } from './FreeClock';
import { clockHint, clockReason, explainMistake, LAST_HINT, type Tip } from './teach';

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
  /** How much help so far: 0 none, then where to look, how to work it out, and the answer. */
  const [hint, setHint] = useState(0);
  /** What is being explained now, instead of the question. */
  const [tip, setTip] = useState<Tip | null>(null);
  const [view, setView] = useState<'play' | 'lesson' | 'free'>(() => (needsLesson(active.id, 'clock', tier) ? 'lesson' : 'play'));
  /** A round brought back from an easier level can ask for that level's lesson. */
  const [lessonTier, setLessonTier] = useState(tier);
  /** What the lesson or the free clock last said, for "Listen again". */
  const [said, setSaid] = useState('');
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
      setHint(0);
      setTip(null);
      setSticker(null);
      const teachFirst = needsLesson(active.id, 'clock', nextTier);
      setLessonTier(nextTier);
      setView(teachFirst ? 'lesson' : 'play');
      if (!teachFirst) speakCalm(next.prompt, active.speechEnabled);
    },
    [active.id, active.speechEnabled],
  );

  useEffect(() => {
    if (view === 'play') speakCalm(round.prompt, active.speechEnabled);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const explain = (next: Tip) => {
    setTip(next);
    speakCalm(next.say, active.speechEnabled);
  };

  const giveHint = (step: number) => {
    setHint(step);
    explain(clockHint(round, step));
  };

  /** Back to the question that was waiting. */
  const backToRound = () => {
    setView('play');
    speakCalm(tip?.say ?? round.prompt, active.speechEnabled);
  };

  const handleChoice = (choice: ClockTime) => {
    if (solved) return;
    if (!isSameTime(choice, round.answer)) {
      kidSfx.gentleNudge();
      const nextMisses = misses + 1;
      setMisses(nextMisses);
      setWobbleKey(timeKey(choice));
      // First what went wrong. If that is not enough, how to work it out, and then the answer.
      const beyond = nextMisses - stageCfg.hintAfterMisses;
      if (beyond >= 0) giveHint(Math.min(LAST_HINT, Math.max(hint, beyond + 2)));
      else explain(explainMistake(round, choice));
      window.setTimeout(() => setWobbleKey(null), 360);
      return;
    }
    setSolved(true);
    setHint(0);
    kidSfx.celebrate();
    explain(clockReason(round));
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
    nextTimer.current = window.setTimeout(() => startFresh(res.next.tier, round), misses > 0 || helped.current ? 8000 : 5000);
  };

  // Once solved, a "later" round moves the big clock on to the answer.
  const bigTime = solved ? round.answer : round.shown;
  const marks = round.tier === 6;
  // Counting round in fives is the skill at these levels, so the minutes only show as help.
  const minutes = round.tier < 5 ? undefined : tip?.minutes ? 'shown' : 'room';

  return (
    <KidShell
      gameId="clock"
      tier={tier}
      onTierChange={(nextTier) => {
        setTier(nextTier);
        setManualTier(active.id, 'clock', nextTier);
        startFresh(nextTier, round);
      }}
      onRestart={() => {
        if (view === 'lesson') markTaught(active.id, active.stage, 'clock', lessonTier);
        startFresh(tier, round);
      }}
      onHint={
        view === 'play'
          ? () => {
              if (solved) return;
              helped.current = true;
              giveHint(Math.min(LAST_HINT, hint + 1));
            }
          : undefined
      }
      hintTeaches
      spokenPrompt={view === 'play' ? (tip?.say ?? round.prompt) : said}
      sessionTick={sessionTick}
    >
      {view === 'lesson' && (
        <ClockLesson
          key={lessonTier}
          tier={lessonTier}
          speech={active.speechEnabled}
          onSay={setSaid}
          onDone={() => {
            markTaught(active.id, active.stage, 'clock', lessonTier);
            backToRound();
          }}
        />
      )}
      {view === 'free' && (
        <FreeClock start={round.shown} fine={tier >= 6} speech={active.speechEnabled} onSay={setSaid} onClose={backToRound} />
      )}
      {view === 'play' && (
        <>
          {/* Explanations show at every age, for a grown-up to read aloud when the sound is off. */}
          <p className={`teach-say${tip ? '' : ' teach-say--quiet'}`} role="status">
            {tip?.say ?? (stageCfg.showTextLabels ? round.prompt : '')}
          </p>

          <div className={`clock-big${marks ? ' clock-big--marks' : ''}`} role="img" aria-label={t('Clock')}>
            <MovingClock time={bigTime} moving={solved && round.mode === 'later'} marks={marks} minutes={minutes} hand={tip?.hand} sweep={tip?.sweep} />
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
                  className={`clock-choice${round.mode === 'match' ? ' clock-choice--face' : ''}${solved && isAnswer ? ' is-right' : ''}${wobbleKey === key ? ' is-wobble' : ''}${hint === LAST_HINT && isAnswer ? ' is-hint-pulse' : ''}`}
                  onClick={() => handleChoice(choice)}
                  aria-label={round.mode === 'match' ? t('Clock {n}', { n: i + 1 }) : label}
                >
                  {round.mode === 'match' ? <ClockFace time={choice} /> : label}
                </button>
              );
            })}
          </div>
          <div className="teach-row teach-row--center">
            {solved ? (
              <>
                {/* Here rather than in a banner on top, which would push the explained clock down. */}
                {sticker && <StickerSvg id={sticker} size={44} />}
                <button type="button" className="tkq-btn tkq-btn--primary" onClick={() => startFresh(tier, round)}>
                  {t('Next')}
                  <KidIcon name="play" size={20} />
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  className="tkq-btn"
                  onClick={() => {
                    kidSfx.tap();
                    setLessonTier(round.tier);
                    setView('lesson');
                  }}
                >
                  <KidIcon name="play" size={20} />
                  {t('Show me')}
                </button>
                <button
                  type="button"
                  className="tkq-btn"
                  onClick={() => {
                    kidSfx.tap();
                    setSaid('');
                    setView('free');
                  }}
                >
                  <KidIcon name="turn" size={20} />
                  {t('Turn the clock')}
                </button>
              </>
            )}
          </div>
        </>
      )}
    </KidShell>
  );
}
