import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react';
import { kidSfx, speakCalm, type Speech } from './audio';
import { t, type TextKey } from './i18n';
import { KidIcon, StickerSvg, type UiIconName } from './Icons';
import { KidShell } from './KidShell';
import { Lesson } from './Lesson';
import { getInitialTier, markTaught, needsLesson, recordRoundCompletion, setManualTier } from './mastery';
import { awardSticker, useProfiles } from './profiles';
import { incrementSessionRound } from './session';
import { STAGES, type GameId } from './stages';
import { LAST_HINT, type Teacher, type Tip } from './teaching';

/** What a game needs to draw a round, in play and in its lesson. */
export interface PlayProps<R, C = string> {
  round: R;
  /** What is being explained, if anything. */
  tip: Tip | null;
  /** Show the help in the picture. */
  helped: boolean;
  solved: boolean;
  /** Point out the answer. */
  glow: boolean;
  /** The choice that was just wrong. */
  wobble: string | null;
  used: readonly C[];
  /** An example to look at: nothing can be chosen. */
  watching: boolean;
  /** How far along an example is. */
  at?: number;
  inLesson: boolean;
  /** `id` names the choice for `wobble`, when the choice is not a text itself. */
  onChoose: (choice: C, id?: string) => void;
}

interface RoundsOptions<R, C> {
  gameId: GameId;
  teacher: Teacher<R, C>;
  next: (profileId: string, tier: number, previous?: R) => R;
  /** The question as it is read aloud. */
  ask: (round: R) => Speech;
  /** Chosen from a few answers, so guessing can succeed. */
  pickOne?: (round: R) => boolean;
  /** A new round is on screen and there is no lesson before it. */
  onStart?: (round: R) => void;
}

/** One game's rounds: asking, explaining, hints in steps, lessons, and moving on. */
export function useRounds<R extends { tier: number; key?: string }, C = string>(options: RoundsOptions<R, C>) {
  const { gameId, teacher, ask } = options;
  const { active } = useProfiles();
  const stageCfg = STAGES[active.stage];
  const lessonOf = (level: number) => teacher.lessonFor?.(level) ?? level;

  const [tier, setTier] = useState<number>(() => getInitialTier(active.id, active.stage, gameId));
  const [round, setRound] = useState<R>(() => options.next(active.id, tier));
  /** Counts rounds, so that each one starts afresh on screen. */
  const [no, setNo] = useState(0);
  const [used, setUsed] = useState<readonly C[]>([]);
  const [solved, setSolved] = useState(false);
  const [misses, setMisses] = useState(0);
  /** Misses since the last right choice. */
  const [slips, setSlips] = useState(0);
  const [wobble, setWobble] = useState<string | null>(null);
  /** How much help so far: 0 none, then where to look, how to work it out, and the answer. */
  const [hint, setHint] = useState(0);
  /** What is being explained now, instead of the question. */
  const [tip, setTip] = useState<Tip | null>(null);
  const [view, setView] = useState<'play' | 'lesson' | 'free'>(() => (needsLesson(active.id, gameId, lessonOf(tier)) ? 'lesson' : 'play'));
  /** A round brought back from an easier level can ask for that level's lesson. */
  const [lessonTier, setLessonTier] = useState(() => lessonOf(tier));
  /** What the lesson or free play last said, for "Listen again". */
  const [said, setSaid] = useState<Speech>('');
  const [sticker, setSticker] = useState<string | null>(null);
  const [sessionTick, setSessionTick] = useState(0);
  const nextTimer = useRef<number | undefined>(undefined);
  /** A grown-up or child asked for a hint this round. */
  const helpedOut = useRef(false);

  useEffect(() => () => window.clearTimeout(nextTimer.current), []);

  const speak = (speech: Speech) => speakCalm(speech, active.speechEnabled);
  const sayTip = (next: Tip) => {
    setTip(next);
    speak(next.voice ?? next.say);
  };

  const startFresh = (nextTier: number) => {
    helpedOut.current = false;
    window.clearTimeout(nextTimer.current);
    const next = options.next(active.id, nextTier, round);
    setRound(next);
    setNo((n) => n + 1);
    setUsed([]);
    setSolved(false);
    setMisses(0);
    setSlips(0);
    setWobble(null);
    setHint(0);
    setTip(null);
    setSticker(null);
    const lesson = lessonOf(nextTier);
    const teachFirst = needsLesson(active.id, gameId, lesson);
    setLessonTier(lesson);
    setView(teachFirst ? 'lesson' : 'play');
    if (teachFirst) return;
    speak(ask(next));
    options.onStart?.(next);
  };

  useEffect(() => {
    if (view === 'play') speak(ask(round));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const giveHint = (step: number) => {
    setHint(step);
    sayTip(teacher.hint(round, step, used));
  };

  /** A wrong choice. `id` is what wobbles. */
  const miss = (id: string, mistake: Tip) => {
    kidSfx.gentleNudge();
    setMisses((n) => n + 1);
    setSlips(slips + 1);
    setWobble(id);
    window.setTimeout(() => setWobble(null), 360);
    // First what went wrong. If that is not enough, how to work it out, and then the answer.
    const beyond = slips + 1 - stageCfg.hintAfterMisses;
    if (beyond >= 0) giveHint(Math.min(LAST_HINT, Math.max(hint, beyond + 2)));
    else sayTip(mistake);
  };

  /** Ends the round. Games that judge mistakes their own way pass their count. */
  const finish = (all: readonly C[] = used, count = misses, stumbled = count > 0) => {
    setSolved(true);
    setHint(0);
    kidSfx.celebrate();
    sayTip(teacher.reason(round, all));
    setSticker(awardSticker(active.id));
    incrementSessionRound(active.id);
    setSessionTick((n) => n + 1);
    const hard = stumbled || helpedOut.current;
    const res = recordRoundCompletion(active.id, active.stage, gameId, count, {
      tier: round.tier,
      key: round.key,
      stumbled: hard,
      pickOne: options.pickOne?.(round) ?? true,
    });
    setTier(res.next.tier);
    nextTimer.current = window.setTimeout(() => startFreshRef.current(res.next.tier), hard ? 8000 : 5000);
  };
  const startFreshRef = useRef(startFresh);
  startFreshRef.current = startFresh;

  const choose = (choice: C, id = String(choice)) => {
    if (solved) return;
    if (!teacher.isRight(round, choice, used)) return miss(id, teacher.mistake(round, choice, used));
    const all = [...used, choice];
    setUsed(all);
    if (all.length >= (teacher.needed?.(round) ?? 1)) return finish(all);
    kidSfx.step(used.length);
    setHint(0);
    setSlips(0);
    const onward = teacher.onward?.(round, all);
    if (onward) sayTip(onward);
    else setTip(null);
  };

  return {
    gameId, teacher, active, stageCfg, tier, round, no, used, setUsed, solved, misses, wobble, hint, setHint, tip, setTip, view, lessonTier,
    said, setSaid, sticker, sessionTick, helpedOut,
    speak, sayTip, giveHint, miss, finish, choose, startFresh,
    helped: solved || (tip?.show ?? hint >= 2),
    asked: () => tip?.voice ?? tip?.say ?? ask(round),
    pickTier: (nextTier: number) => {
      setTier(nextTier);
      setManualTier(active.id, gameId, nextTier);
      startFresh(nextTier);
    },
    openLesson: () => {
      setLessonTier(lessonOf(round.tier));
      setView('lesson');
    },
    openFree: () => {
      setSaid('');
      setView('free');
    },
    lessonSeen: () => markTaught(active.id, active.stage, gameId, lessonTier),
    /** Back to the question that was waiting. */
    backToRound: () => {
      setView('play');
      speak(tip?.voice ?? tip?.say ?? ask(round));
      if (!solved) options.onStart?.(round);
    },
  };
}

export type Rounds<R, C = string> = Omit<ReturnType<typeof useRounds<R & { tier: number; key?: string }, C>>, 'teacher' | 'round'> & {
  teacher: Teacher<R, C>;
  round: R;
};

/** For lessons and free play that a game draws itself. */
export interface SideProps {
  tier: number;
  speech: boolean;
  /** Tells the top bar what "Listen again" should say. */
  onSay: (speech: Speech) => void;
  onDone: () => void;
}

interface GameFrameProps<R, C> {
  game: Rounds<R, C>;
  /** Draws a round, in play and in the lesson. */
  play: (props: PlayProps<R, C>) => ReactNode;
  /** The question, while nothing is being explained. Left out where the game shows it itself. */
  prompt?: string;
  /** The game has its own button to hear the question. */
  ownListen?: boolean;
  /** Draws the explanation itself, in a better place than the top. */
  ownSay?: boolean;
  /** No hint or lesson just now, such as in the middle of a story. */
  busy?: boolean;
  onHint?: () => void;
  lesson?: (props: SideProps) => ReactNode;
  /** Something to play with, where nothing is right or wrong. */
  free?: { label: TextKey; icon: UiIconName; view: (props: SideProps) => ReactNode };
}

/** The explanation, or the question while there is none. Always in the layout, so nothing moves when it changes. */
export function Say({ tip, prompt }: { tip: Tip | null; prompt?: string }) {
  // Explanations show at every age, for a grown-up to read aloud when the sound is off.
  return (
    <p className={`teach-say${tip ? '' : ' teach-say--quiet'}`} role="status">
      {tip?.say ?? prompt}
    </p>
  );
}

export function GameFrame<R, C = string>({ game: g, play, prompt, ownListen, ownSay, busy, onHint, lesson, free }: GameFrameProps<R, C>) {
  const side: SideProps = {
    tier: g.view === 'lesson' ? g.lessonTier : g.tier,
    speech: g.active.speechEnabled,
    onSay: g.setSaid,
    onDone: () => {
      if (g.view === 'lesson') g.lessonSeen();
      g.backToRound();
    },
  };
  const tool = (label: TextKey, icon: UiIconName, open: () => void) => (
    <button
      type="button"
      className="tkq-btn"
      onClick={() => {
        kidSfx.tap();
        open();
      }}
    >
      <KidIcon name={icon} size={20} />
      {t(label)}
    </button>
  );
  return (
    <KidShell
      gameId={g.gameId}
      tier={g.tier}
      onTierChange={g.pickTier}
      onRestart={() => {
        if (g.view === 'lesson') g.lessonSeen();
        g.startFresh(g.tier);
      }}
      onHint={
        g.view === 'play' && !busy
          ? () => {
              if (g.solved) return;
              g.helpedOut.current = true;
              if (onHint) onHint();
              else g.giveHint(Math.min(LAST_HINT, g.hint + 1));
            }
          : undefined
      }
      hintTeaches
      spokenPrompt={g.view !== 'play' ? g.said : ownListen && !g.tip ? undefined : g.asked()}
      sessionTick={g.sessionTick}
    >
      {g.view === 'lesson' && (lesson ?? ((props) => <RoundLesson key={props.tier} teacher={g.teacher} play={play} {...props} />))(side)}
      {g.view === 'free' && free?.view(side)}
      {g.view === 'play' && (
        <>
          {!ownSay && <Say tip={g.tip} prompt={prompt} />}
          <Fragment key={g.no}>
            {play({
            round: g.round,
            tip: g.tip,
            helped: g.helped,
            solved: g.solved,
            glow: g.hint === LAST_HINT,
            wobble: g.wobble,
            used: g.used,
            watching: false,
            inLesson: false,
            onChoose: g.choose,
          })}
          </Fragment>
          <div className="teach-row teach-row--center">
            {g.solved ? (
              <>
                {/* Here rather than in a banner on top, which would push the explained picture down. */}
                {g.sticker && <StickerSvg id={g.sticker} size={44} />}
                <button type="button" className="tkq-btn tkq-btn--primary" onClick={() => g.startFresh(g.tier)}>
                  {t('Next')}
                  <KidIcon name="play" size={20} />
                </button>
              </>
            ) : (
              !busy && (
                <>
                  {tool('Show me', 'play', g.openLesson)}
                  {free && tool(free.label, free.icon, g.openFree)}
                </>
              )
            )}
          </div>
        </>
      )}
    </KidShell>
  );
}

/** Examples to look at, then one to do, drawn the way the game draws its rounds. */
export function RoundLesson<R, C = string>({ teacher, play, tier, speech, onSay, onDone }: SideProps & { teacher: Teacher<R, C>; play: (props: PlayProps<R, C>) => ReactNode }) {
  // Made once, so that an example stays the same one from step to step.
  const [steps] = useState(() => teacher.lesson(tier));
  const [index, setIndex] = useState(0);
  const [used, setUsed] = useState<readonly C[]>([]);
  const [tip, setTip] = useState<Tip | null>(null);
  const [tries, setTries] = useState(0);
  const [wobble, setWobble] = useState<string | null>(null);
  const step = steps[index];
  const { round, task } = step;
  const done = !!task && used.length >= (teacher.needed?.(round) ?? 1);
  const now = tip ?? step;
  const solved = done || !!step.solved;

  useEffect(() => {
    onSay(now.voice ?? now.say);
    speakCalm(now.voice ?? now.say, speech);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [now]);

  const choose = (choice: C, id = String(choice)) => {
    if (!task || done) return;
    if (!teacher.isRight(round, choice, used)) {
      kidSfx.gentleNudge();
      setWobble(id);
      window.setTimeout(() => setWobble(null), 360);
      setTries(tries + 1);
      // A lesson is no test, so the answer comes at the second try.
      setTip(tries > 0 ? teacher.hint(round, LAST_HINT, used) : teacher.mistake(round, choice, used));
      return;
    }
    const all = [...used, choice];
    setUsed(all);
    setTries(0);
    if (all.length >= (teacher.needed?.(round) ?? 1)) {
      kidSfx.celebrate();
      setTip(teacher.reason(round, all));
    } else {
      kidSfx.step(used.length);
      setTip(teacher.onward?.(round, all) ?? null);
    }
  };

  return (
    <Lesson say={now.say} step={index} steps={steps.length} onNext={task && !done ? undefined : () => (index === steps.length - 1 ? onDone() : setIndex(index + 1))} onSkip={onDone}>
      {/* Keyed by example, so that one example carries on from step to step. */}
      <div className={`teach-example${task ? '' : ' teach-example--watch'}`} key={steps.findIndex((s) => s.round === round)}>
        {play({
          round,
          tip: now,
          helped: solved || (now.show ?? tries > 1),
          solved,
          glow: tries > 1,
          wobble,
          used,
          watching: !task,
          at: step.at,
          inLesson: true,
          onChoose: choose,
        })}
      </div>
    </Lesson>
  );
}

/** The frame for something to play with. */
export function FreePlay({ say, onDone, children }: { say: string; onDone: () => void; children: ReactNode }) {
  return (
    <section className="teach-lesson" aria-label={say}>
      <p className="teach-say">{say}</p>
      {children}
      <button type="button" className="tkq-btn tkq-btn--primary" onClick={onDone}>
        {t('Let’s play')}
        <KidIcon name="play" size={20} />
      </button>
    </section>
  );
}

/** A number to turn up and down. */
export function Stepper({ label, value, min, max, step = 1, onChange }: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
}) {
  const button = (by: number, sign: string) => (
    <button
      type="button"
      className="tkq-btn"
      disabled={value + by < min || value + by > max}
      aria-label={by < 0 ? t('{thing}: less', { thing: label }) : t('{thing}: more', { thing: label })}
      onClick={() => {
        kidSfx.tap();
        onChange(value + by);
      }}
    >
      {sign}
    </button>
  );
  return (
    <div className="teach-stepper">
      {button(-step, '−')}
      <span>{label}</span>
      {button(step, '+')}
    </div>
  );
}
