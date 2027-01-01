import { useEffect, useRef, useState } from 'react';
import { kidSfx, speakCalm } from '../../shared/audio';
import { t } from '../../shared/i18n';
import { Lesson } from '../../shared/Lesson';
import { ClockFace, MovingClock, TurnClock } from './Clock';
import { isSameTime, sayTime, type ClockTime } from './engine';
import { clockLesson, nameTime } from './teach';

interface ClockLessonProps {
  tier: number;
  speech: boolean;
  /** Tells the top bar what "Listen again" should say. */
  onSay: (text: string) => void;
  onDone: () => void;
}

export function ClockLesson({ tier, speech, onSay, onDone }: ClockLessonProps) {
  const steps = clockLesson(tier);
  const [index, setIndex] = useState(0);
  const [time, setTime] = useState<ClockTime>(steps[0].time);
  /** Where the child last let go of the hand, if that was not it. */
  const [missed, setMissed] = useState<ClockTime | null>(null);
  const [tries, setTries] = useState(0);
  const [done, setDone] = useState(false);
  /** The hands turn to where the child's own step starts, and then wait for the child. */
  const [ready, setReady] = useState(false);
  const readyTimer = useRef<number | undefined>(undefined);
  const step = steps[index];
  const { task } = step;

  const say = !task || (!done && !missed)
    ? step.say
    : done
      ? t('Yes! You made {time}.', { time: nameTime(task.to, tier) })
      : t('That is {time}. Move it to {goal}.', { time: nameTime(missed ?? time, tier), goal: nameTime(task.to, tier) });

  useEffect(() => {
    onSay(say);
    speakCalm(say, speech);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [say, tries]);
  useEffect(() => () => window.clearTimeout(readyTimer.current), []);

  const next = () => {
    if (index === steps.length - 1) return onDone();
    const coming = steps[index + 1];
    setIndex(index + 1);
    setTime(coming.time);
    if (coming.task) readyTimer.current = window.setTimeout(() => setReady(true), isSameTime(coming.time, time) ? 0 : 2900);
  };

  const face = {
    time,
    minutes: tier > 4 ? ('shown' as const) : undefined,
    marks: tier === 6,
    hand: done ? undefined : step.hand,
    sweep: step.sweep,
  };

  return (
    <Lesson say={say} step={index} steps={steps.length} onNext={task && !done ? undefined : next} onSkip={onDone}>
      <div className={`clock-big${tier === 6 ? ' clock-big--marks' : ''}`}>
        {task && ready && !done ? (
          <TurnClock
            {...face}
            label={t('Clock')}
            turns={task.hand}
            snap={task.snap}
            stayInHour={!task.free}
            ghost={tries > 1 ? { hand: task.hand, time: task.to } : undefined}
            onMove={setTime}
            onLeave={(now) => {
              if (isSameTime(now, task.to)) {
                kidSfx.celebrate();
                setDone(true);
              } else {
                kidSfx.tap();
                setMissed(now);
                setTries((n) => n + 1);
                // Right minutes in the wrong hour: the long hand looks right, so start again from the beginning.
                if (task.free && now.minute === task.to.minute) setTime(step.time);
              }
            }}
          />
        ) : (
          <MovingClock {...face} moving={!done} />
        )}
      </div>
      {task?.model && (
        <div className="clock-model" role="img" aria-label={sayTime(task.to)}>
          <ClockFace time={task.to} />
        </div>
      )}
    </Lesson>
  );
}
