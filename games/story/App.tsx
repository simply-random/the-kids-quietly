import { useState } from 'react';
import { kidSfx, speakCalm } from '../../shared/audio';
import { GameFrame, RoundLesson, useRounds, type PlayProps } from '../../shared/Game';
import { t } from '../../shared/i18n';
import { KidIcon } from '../../shared/Icons';
import { nextReview } from '../../shared/mastery';
import { TALK_WORDS, TalkPicture } from '../../shared/TalkPictures';
import { generateStoryRound, pageText, spokenStep, type Choice, type StoryRound } from './engine';
import { StoryPicture } from './pictures';
import { storyTeacher } from './teach';

/** Something due to come back if there is any, otherwise a fresh round. */
function nextRound(profileId: string, tier: number, previous?: StoryRound): StoryRound {
  const due = nextReview(profileId, 'story', tier, previous?.key);
  return generateStoryRound(due?.tier ?? tier, previous, Math.random, due?.key);
}

export function StoryApp() {
  /** Which step of the story is on screen. */
  const [at, setAt] = useState(0);
  const g = useRounds<StoryRound>({
    gameId: 'story',
    // The answer is explained when it is given. The round ends later, with the story.
    teacher: { ...storyTeacher, reason: () => ({ say: t('The end') }) },
    next: (...args) => {
      const round = nextRound(...args);
      setAt(0);
      return round;
    },
    ask: (round) => spokenStep(round, round.steps[0]),
    pickOne: (round) => round.mode !== 'order',
  });
  const { round } = g;
  const asking = round.steps[at].kind === 'ask';
  const answered = g.used.length >= round.answer.length;

  const goOn = () => {
    if (at + 1 === round.steps.length) return g.finish();
    kidSfx.tap();
    g.setTip(null);
    setAt(at + 1);
    g.speak(spokenStep(round, round.steps[at + 1]));
  };
  const choose = (id: string) => {
    if (answered || g.used.includes(id)) return;
    if (!storyTeacher.isRight(round, id, g.used)) return g.miss(id, storyTeacher.mistake(round, id, g.used));
    const all = [...g.used, id];
    if (all.length < round.answer.length) return g.choose(id);
    g.setUsed(all);
    g.setHint(0);
    kidSfx.step(g.used.length);
    g.sayTip(storyTeacher.reason(round, all));
  };

  return (
    <GameFrame
      game={g}
      ownListen
      ownSay
      busy={!asking || answered}
      lesson={(props) => <RoundLesson key={props.tier} teacher={storyTeacher} play={(play) => <Book {...play} />} {...props} />}
      play={(props) => <Book {...props} at={at} onChoose={choose} onGoOn={g.solved ? undefined : goOn} />}
    />
  );
}

function Book({ round, tip, solved, glow, wobble, used, at = 0, watching, inLesson, onChoose, onGoOn }: PlayProps<StoryRound> & { onGoOn?: () => void }) {
  const ordering = round.mode === 'order';
  const step = round.steps[ordering ? 0 : inLesson && !watching ? round.steps.findIndex((s) => s.kind === 'ask') : at];
  const asking = step.kind === 'ask';
  /** How many right choices are in place. */
  const placed = inLesson && solved ? round.answer.length : watching && ordering ? at : used.length;
  const answered = placed >= round.answer.length;

  const choiceArt = (choice: Choice) =>
    choice.kind === 'word' ? (
      <>
        <TalkPicture id={choice.word} size={56} />
        <span className="story-label">{t(TALK_WORDS[choice.word].label)}</span>
      </>
    ) : choice.kind === 'picture' ? (
      <StoryPicture page={choice.page} />
    ) : (
      choice.text
    );

  const goOnButton = (
    <button
      type="button"
      className="story-next"
      disabled={!onGoOn}
      onClick={onGoOn}
      aria-label={at + 1 < round.steps.length ? t('Next page') : t('The end')}
    >
      <svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d={at + 1 < round.steps.length ? 'M5 12H19M13 6L19 12L13 18' : 'M5 13L10 18L19 7'} />
      </svg>
    </button>
  );

  const pages = [0, 1, 2, 3] as const;
  // The reason is asked with the whole story in sight, and so is telling it again.
  const wholeStory = step.kind === 'tell' || (step.kind === 'ask' && round.mode === 'why');
  const text =
    step.kind === 'page' || (asking && !wholeStory && !ordering)
      ? pageText(round.key, step.page)
      : asking && ordering && placed > 0
        ? pageText(round.key, placed - 1)
        : '';
  const words = tip && (asking || solved) ? tip.say : step.kind === 'tell' ? t('Now tell the story in your own words.') : asking && (ordering || wholeStory) && !text ? round.prompt : text;

  return (
    <>
      <div className={`story-book${asking && !ordering ? ' is-asking' : ''}`}>
        {ordering ? (
          <div className="story-strip" role="img" aria-label={t('{n} of {total} pictures placed', { n: placed, total: 4 })}>
            {pages.map((p) => (
              <span key={p} className={`story-slot${p === placed ? ' is-next' : ''}`}>
                {p < placed ? <StoryPicture page={[round.key, p]} /> : p + 1}
              </span>
            ))}
          </div>
        ) : wholeStory ? (
          <div className={`story-pages${asking ? ' is-small' : ''}`}>
            {pages.map((p) => (
              <StoryPicture key={p} page={[round.key, p]} label={pageText(round.key, p)} />
            ))}
          </div>
        ) : (
          // The text below says what the picture shows.
          <StoryPicture page={[round.key, step.page]} />
        )}
        {!inLesson && (
          <div className="story-words">
            <p aria-live="polite" className={tip && !inLesson ? 'is-tip' : undefined}>{words}</p>
            <button
              type="button"
              className="story-listen"
              onClick={() => speakCalm(tip && asking ? tip.say : ordering && text ? text : spokenStep(round, step), true)}
              aria-label={t('Listen again')}
            >
              <KidIcon name="soundOn" size={26} />
            </button>
          </div>
        )}
      </div>

      {asking && (
        <>
          {!ordering && !wholeStory && !inLesson && <p className="kid-prompt">{round.prompt}</p>}
          <div className={`story-choices story-choices--${round.mode}`} role="group" aria-label={t('Choices')}>
            {round.choices.map((choice, i) => {
              const done = round.answer.slice(0, placed).includes(choice.id);
              if (answered && !done && !inLesson) return null;
              const next = !answered && round.answer[placed] === choice.id;
              return (
                <button
                  key={choice.id}
                  type="button"
                  className={`story-choice${done ? (ordering ? ' is-used' : ' is-right') : ''}${wobble === choice.id ? ' is-wobble' : ''}${glow && next ? ' is-hint-pulse' : ''}`}
                  onClick={() => onChoose(choice.id)}
                  aria-label={choice.kind === 'picture' ? t('Picture {n}', { n: i + 1 }) : undefined}
                >
                  {choiceArt(choice)}
                </button>
              );
            })}
            {/* Takes the place of the wrong choices, so it all still fits on a phone. */}
            {answered && !inLesson && goOnButton}
          </div>
        </>
      )}

      {!asking && !inLesson && goOnButton}
    </>
  );
}
