import { useCallback, useEffect, useRef, useState } from 'react';
import { kidSfx, speakCalm } from '../../shared/audio';
import { t } from '../../shared/i18n';
import { KidIcon } from '../../shared/Icons';
import { KidShell } from '../../shared/KidShell';
import { getInitialTier, nextReview, recordRoundCompletion, setManualTier } from '../../shared/mastery';
import { awardSticker, useProfiles } from '../../shared/profiles';
import { incrementSessionRound } from '../../shared/session';
import { STAGES } from '../../shared/stages';
import { TALK_WORDS, TalkPicture } from '../../shared/TalkPictures';
import { generateStoryRound, isRightChoice, pageText, spokenStep, type Choice, type StoryRound } from './engine';
import { StoryPicture } from './pictures';

/** Something due to come back if there is any, otherwise a fresh round. */
function nextRound(profileId: string, tier: number, previous?: StoryRound): StoryRound {
  const due = nextReview(profileId, 'story', tier, previous?.key);
  return generateStoryRound(due?.tier ?? tier, previous, Math.random, due?.key);
}

export function StoryApp() {
  const { active } = useProfiles();
  const stageCfg = STAGES[active.stage];

  const [tier, setTier] = useState<number>(() => getInitialTier(active.id, active.stage, 'story'));
  const [round, setRound] = useState<StoryRound>(() => nextRound(active.id, tier));
  const [at, setAt] = useState(0);
  /** How many right choices have been tapped, in order. */
  const [placed, setPlaced] = useState(0);
  const [misses, setMisses] = useState(0);
  const [wobbleId, setWobbleId] = useState<string | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [sticker, setSticker] = useState<string | null>(null);
  const [sessionTick, setSessionTick] = useState(0);
  const nextTimer = useRef<number | undefined>(undefined);
  /** A grown-up or child asked for a hint this round. */
  const helped = useRef(false);

  const step = round.steps[at];
  const asking = step.kind === 'ask';
  const answered = placed >= round.answer.length;
  const ordering = round.mode === 'order';

  useEffect(() => () => window.clearTimeout(nextTimer.current), []);

  const startFresh = useCallback(
    (nextTier: number, previous: StoryRound) => {
      window.clearTimeout(nextTimer.current);
      helped.current = false;
      const next = nextRound(active.id, nextTier, previous);
      setRound(next);
      setAt(0);
      setPlaced(0);
      setMisses(0);
      setWobbleId(null);
      setShowHint(false);
      setSticker(null);
      speakCalm(spokenStep(next, next.steps[0]), active.speechEnabled);
    },
    [active.id, active.speechEnabled],
  );

  useEffect(() => {
    speakCalm(spokenStep(round, step), active.speechEnabled);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const goOn = () => {
    if (sticker) return;
    if (at + 1 < round.steps.length) {
      kidSfx.tap();
      setAt(at + 1);
      speakCalm(spokenStep(round, round.steps[at + 1]), active.speechEnabled);
      return;
    }
    kidSfx.celebrate();
    setSticker(awardSticker(active.id));
    incrementSessionRound(active.id);
    setSessionTick((n) => n + 1);
    const res = recordRoundCompletion(active.id, active.stage, 'story', misses, {
      tier: round.tier,
      key: round.key,
      stumbled: misses > 0 || helped.current,
      pickOne: !ordering,
    });
    setTier(res.next.tier);
    nextTimer.current = window.setTimeout(() => startFresh(res.next.tier, round), 1800);
  };

  const handleChoice = (choice: Choice) => {
    if (answered || round.answer.slice(0, placed).includes(choice.id)) return;
    if (!isRightChoice(round, placed, choice.id)) {
      kidSfx.gentleNudge();
      const nextMisses = misses + 1;
      setMisses(nextMisses);
      setWobbleId(choice.id);
      if (nextMisses >= stageCfg.hintAfterMisses) setShowHint(true);
      window.setTimeout(() => setWobbleId(null), 360);
      return;
    }
    setPlaced(placed + 1);
    setShowHint(false);
    kidSfx.step(placed);
    const said =
      choice.kind === 'word' ? t(TALK_WORDS[choice.word].label) : choice.kind === 'text' ? choice.text : ordering ? pageText(...choice.page) : '';
    if (said) speakCalm(said, active.speechEnabled);
  };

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
      disabled={!!sticker}
      onClick={goOn}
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

  return (
    <KidShell
      gameId="story"
      tier={tier}
      onTierChange={(nextTier) => {
        setTier(nextTier);
        setManualTier(active.id, 'story', nextTier);
        startFresh(nextTier, round);
      }}
      onRestart={() => startFresh(tier, round)}
      onHint={() => {
        if (!asking || answered) return;
        helped.current = true;
        setShowHint(true);
      }}
      celebrationSticker={sticker}
      sessionTick={sessionTick}
    >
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
        <div className="story-words">
          <p aria-live="polite">{step.kind === 'tell' ? t('Now tell the story in your own words.') : asking && (ordering || wholeStory) && !text ? round.prompt : text}</p>
          <button
            type="button"
            className="story-listen"
            onClick={() => speakCalm(ordering && text ? text : spokenStep(round, step), true)}
            aria-label={t('Listen again')}
          >
            <KidIcon name="soundOn" size={26} />
          </button>
        </div>
      </div>

      {asking && (
        <>
          {!ordering && !wholeStory && <p className="kid-prompt">{round.prompt}</p>}
          <div className={`story-choices story-choices--${round.mode}`} role="group" aria-label={t('Choices')}>
            {round.choices.map((choice, i) => {
              const done = round.answer.slice(0, placed).includes(choice.id);
              if (answered && !done) return null;
              const next = !answered && round.answer[placed] === choice.id;
              return (
                <button
                  key={choice.id}
                  type="button"
                  className={`story-choice${done ? (ordering ? ' is-used' : ' is-right') : ''}${wobbleId === choice.id ? ' is-wobble' : ''}${showHint && next ? ' is-hint-pulse' : ''}`}
                  onClick={() => handleChoice(choice)}
                  aria-label={choice.kind === 'picture' ? t('Picture {n}', { n: i + 1 }) : undefined}
                >
                  {choiceArt(choice)}
                </button>
              );
            })}
            {/* Takes the place of the wrong choices, so it all still fits on a phone. */}
            {answered && goOnButton}
          </div>
        </>
      )}

      {!asking && goOnButton}
    </KidShell>
  );
}
