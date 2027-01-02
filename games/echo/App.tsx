import { useEffect, useRef, useState } from 'react';
import { PENTATONIC_NOTES, playMarimba, speakCalm } from '../../shared/audio';
import { FreePlay, GameFrame, useRounds, type PlayProps, type SideProps } from '../../shared/Game';
import { t } from '../../shared/i18n';
import { KidIcon } from '../../shared/Icons';
import { evaluateEchoTap, generateEchoRound, type EchoRound } from './engine';
import { echoTeacher } from './teach';

const NOTE_MS = 520;
/** Long enough for a sentence to be read aloud before a tune starts. */
const TALK_MS = 2800;

/** Lights up and sounds the bars of a tune, one after another. */
function useTune() {
  const [lit, setLit] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const timers = useRef<number[]>([]);
  const stop = () => {
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
    setLit(null);
    setPlaying(false);
  };
  useEffect(() => () => timers.current.forEach((id) => window.clearTimeout(id)), []);

  const sound = (bar: number, seconds = 0.32) => {
    playMarimba(PENTATONIC_NOTES[bar].freq, seconds, 0, 0.16);
    setLit(bar);
  };
  return {
    lit,
    playing,
    stop,
    tap: (bar: number) => {
      sound(bar);
      timers.current.push(window.setTimeout(() => setLit((now) => (now === bar ? null : now)), 180));
    },
    play: (tune: readonly number[], wait = 200) => {
      stop();
      setPlaying(true);
      tune.forEach((bar, i) => {
        timers.current.push(
          window.setTimeout(() => sound(bar, 0.36), i * NOTE_MS + wait),
          window.setTimeout(() => setLit(null), i * NOTE_MS + wait + 320),
        );
      });
      timers.current.push(window.setTimeout(() => setPlaying(false), tune.length * NOTE_MS + wait + 60));
    },
  };
}

export function EchoApp() {
  const tune = useTune();
  const g = useRounds<EchoRound, number>({
    gameId: 'echo',
    teacher: echoTeacher,
    next: (_, tier) => generateEchoRound(tier),
    ask: () => '',
    pickOne: () => false,
    onStart: (round) => tune.play(round.sequence),
  });
  const { round, used, solved } = g;
  const wait = g.active.speechEnabled ? TALK_MS : 700;

  useEffect(() => {
    // Browsers stay silent until the first tap, so the first tune waits for the button.
    if (g.view === 'play') g.speak(t('Tap Listen, then play it back!'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (g.view !== 'play') tune.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [g.view]);

  const tap = (bar: number) => {
    if (tune.playing || solved) return;
    tune.tap(bar);
    const outcome = evaluateEchoTap(round.sequence, used.length, bar);
    if (outcome === 'retry') {
      g.miss(String(bar), echoTeacher.mistake(round, bar, used));
      // A tune is one whole, so it starts again from its first note.
      g.setUsed([]);
      tune.play(round.sequence, wait);
      return;
    }
    const all = [...used, bar];
    g.setUsed(all);
    g.setHint(0);
    if (outcome === 'completed') g.finish(all);
    else g.setTip(null);
  };

  return (
    <GameFrame<EchoRound, number>
      game={g}
      prompt={t('Tap Listen, then play it back!')}
      ownListen
      onHint={() => {
        g.giveHint(Math.min(3, g.hint + 1));
        tune.play(round.sequence, wait);
      }}
      free={{ label: 'Free Play', icon: 'piano', view: (props) => <FreeBars {...props} /> }}
      play={(props) =>
        props.inLesson ? (
          <LessonTune {...props} speech={g.active.speechEnabled} />
        ) : (
          <>
            <div className="echo-mode-row">
              <button type="button" className="echo-mode-btn" onClick={() => tune.play(round.sequence)} disabled={tune.playing || solved}>
                <KidIcon name="play" size={16} />
                <span>{t('Listen')}</span>
              </button>
              <Dots done={used.length} total={round.sequence.length} />
            </div>
            <Bars count={round.barCount} lit={tune.lit} pointAt={props.glow && !tune.playing ? round.sequence[used.length] : null} onTap={tap} />
          </>
        )
      }
    />
  );
}

/** Plays its tune by itself, again at each step. */
function LessonTune({ round, solved, glow, used, watching, onChoose, speech }: PlayProps<EchoRound, number> & { speech: boolean }) {
  const tune = useTune();
  useEffect(() => {
    if (watching) tune.play(round.sequence, speech ? TALK_MS : 700);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <>
      <Dots done={used.length} total={round.sequence.length} />
      <Bars
        count={round.barCount}
        lit={tune.lit}
        pointAt={glow && !solved ? round.sequence[used.length] : null}
        onTap={(bar) => {
          if (watching) return;
          tune.tap(bar);
          onChoose(bar);
        }}
      />
    </>
  );
}

/** Every bar, and nothing to get right. */
function FreeBars({ speech, onDone }: SideProps) {
  const tune = useTune();
  const say = t('Play anything you like. Can you make a tune that goes up?');
  useEffect(() => {
    speakCalm(say, speech);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <FreePlay say={say} onDone={onDone}>
      <Bars count={6} lit={tune.lit} pointAt={null} onTap={tune.tap} />
    </FreePlay>
  );
}

function Dots({ done, total }: { done: number; total: number }) {
  return (
    <div className="echo-progress" role="img" aria-label={t('{n} of {total} notes', { n: done, total })}>
      {Array.from({ length: total }, (_, i) => (
        <span key={i} className={`echo-dot${i < done ? ' is-done' : ''}`} />
      ))}
    </div>
  );
}

function Bars({ count, lit, pointAt, onTap }: { count: number; lit: number | null; pointAt: number | null; onTap: (bar: number) => void }) {
  return (
    <div className="xylo-stage" role="group" aria-label={t('Xylophone')}>
      {PENTATONIC_NOTES.slice(0, count).map((note, idx) => {
        const height = 220 - idx * 18;
        const isLit = lit === idx;
        const isHint = pointAt === idx;
        return (
          <button
            key={note.id}
            type="button"
            className={`xylo-bar${isLit ? ' is-lit' : ''}${isHint ? ' is-hint-pulse' : ''}`}
            style={{ height, background: note.color }}
            onClick={() => onTap(idx)}
            aria-label={note.label}
          >
            <span className="xylo-pin" />
            <span>{note.label}</span>
            <span className="xylo-pin" />
          </button>
        );
      })}
    </div>
  );
}
