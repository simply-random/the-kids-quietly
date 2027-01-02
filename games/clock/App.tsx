import { GameFrame, useRounds } from '../../shared/Game';
import { t } from '../../shared/i18n';
import { KidIcon } from '../../shared/Icons';
import { nextReview } from '../../shared/mastery';
import type { Teacher } from '../../shared/teaching';
import { ClockFace, MovingClock } from './Clock';
import { ClockLesson } from './ClockLesson';
import { generateClockRound, isSameTime, timeKey, type ClockRound, type ClockTime } from './engine';
import { FreeClock } from './FreeClock';
import { clockHint, clockReason, explainMistake, type ClockTip } from './teach';

/** Something due to come back if there is any, otherwise a fresh round. */
function nextRound(profileId: string, tier: number, previous?: ClockRound): ClockRound {
  const due = nextReview(profileId, 'clock', tier, previous?.key);
  return generateClockRound(due?.tier ?? tier, previous?.shown, Math.random, due?.key);
}

const teacher: Teacher<ClockRound, ClockTime> = {
  // The lessons turn the hands of a clock, so ClockLesson draws them.
  lesson: () => [],
  isRight: (round, choice) => isSameTime(choice, round.answer),
  mistake: explainMistake,
  hint: clockHint,
  reason: clockReason,
};

export function ClockApp() {
  const g = useRounds<ClockRound, ClockTime>({ gameId: 'clock', teacher, next: nextRound, ask: (round) => round.prompt });
  return (
    <GameFrame
      game={g}
      prompt={g.stageCfg.showTextLabels ? g.round.prompt : ''}
      lesson={(props) => <ClockLesson key={props.tier} {...props} />}
      free={{ label: 'Turn the clock', icon: 'turn', view: (props) => <FreeClock start={g.round.shown} fine={g.tier >= 6} {...props} /> }}
      play={({ round, tip, solved, glow, wobble, onChoose }) => {
        const look = tip as ClockTip | null;
        const marks = round.tier === 6;
        // Counting round in fives is the skill at these levels, so the minutes only show as help.
        const minutes = round.tier < 5 ? undefined : look?.minutes ? 'shown' : 'room';
        return (
          <>
            <div className={`clock-big${marks ? ' clock-big--marks' : ''}`} role="img" aria-label={t('Clock')}>
              {/* Once solved, a "later" round moves the big clock on to the answer. */}
              <MovingClock time={solved ? round.answer : round.shown} moving={solved && round.mode === 'later'} marks={marks} minutes={minutes} hand={look?.hand} sweep={look?.sweep} />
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
                    className={`clock-choice${round.mode === 'match' ? ' clock-choice--face' : ''}${solved && isAnswer ? ' is-right' : ''}${wobble === key ? ' is-wobble' : ''}${glow && isAnswer ? ' is-hint-pulse' : ''}`}
                    onClick={() => onChoose(choice, key)}
                    aria-label={round.mode === 'match' ? t('Clock {n}', { n: i + 1 }) : label}
                  >
                    {round.mode === 'match' ? <ClockFace time={choice} /> : label}
                  </button>
                );
              })}
            </div>
          </>
        );
      }}
    />
  );
}
