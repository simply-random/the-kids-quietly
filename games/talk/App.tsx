import { useCallback, useEffect, useRef, useState } from 'react';
import { kidSfx, speakCalm } from '../../shared/audio';
import { t } from '../../shared/i18n';
import { KidIcon } from '../../shared/Icons';
import { KidShell } from '../../shared/KidShell';
import { getInitialTier, nextReview, recordRoundCompletion, setManualTier } from '../../shared/mastery';
import { awardSticker, useProfiles } from '../../shared/profiles';
import { incrementSessionRound } from '../../shared/session';
import { STAGES } from '../../shared/stages';
import { TALK_WORDS, TalkPicture, type TalkWordId } from '../../shared/TalkPictures';
import { generateTalkRound, isRightTap, type TalkRound } from './engine';

/** Something due to come back if there is any, otherwise a fresh round. */
function nextRound(profileId: string, tier: number, previous?: TalkRound): TalkRound {
  const due = nextReview(profileId, 'talk', tier, previous?.key);
  return generateTalkRound(due?.tier ?? tier, previous, Math.random, due?.key);
}

export function TalkApp() {
  const { active } = useProfiles();
  const stageCfg = STAGES[active.stage];

  const [tier, setTier] = useState<number>(() => getInitialTier(active.id, active.stage, 'talk'));
  const [round, setRound] = useState<TalkRound>(() => nextRound(active.id, tier));
  /** How many of the right pictures have been tapped, in order. */
  const [placed, setPlaced] = useState(0);
  const [misses, setMisses] = useState(0);
  const [wobbleId, setWobbleId] = useState<TalkWordId | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [sticker, setSticker] = useState<string | null>(null);
  const [sessionTick, setSessionTick] = useState(0);
  const nextTimer = useRef<number | undefined>(undefined);
  /** A grown-up or child asked for a hint this round. */
  const helped = useRef(false);

  const solved = placed >= round.answer.length;

  useEffect(() => () => window.clearTimeout(nextTimer.current), []);

  const startFresh = useCallback(
    (nextTier: number, previous: TalkRound) => {
      window.clearTimeout(nextTimer.current);
      helped.current = false;
      const next = nextRound(active.id, nextTier, previous);
      setRound(next);
      setPlaced(0);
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

  const completeRound = () => {
    kidSfx.celebrate();
    speakCalm(round.spokenAnswer, active.speechEnabled);
    setSticker(awardSticker(active.id));
    incrementSessionRound(active.id);
    setSessionTick((n) => n + 1);
    const res = recordRoundCompletion(active.id, active.stage, 'talk', misses, {
      tier: round.tier,
      key: round.key,
      stumbled: misses > 0 || helped.current,
      pickOne: round.mode !== 'build',
    });
    setTier(res.next.tier);
    // Time to hear the answer said aloud.
    nextTimer.current = window.setTimeout(() => startFresh(res.next.tier, round), 2200);
  };

  const handleChoice = (id: TalkWordId) => {
    if (solved || round.answer.slice(0, placed).includes(id)) return;
    if (!isRightTap(round, placed, id)) {
      kidSfx.gentleNudge();
      const nextMisses = misses + 1;
      setMisses(nextMisses);
      setWobbleId(id);
      if (nextMisses >= stageCfg.hintAfterMisses) setShowHint(true);
      window.setTimeout(() => setWobbleId(null), 360);
      return;
    }
    setPlaced(placed + 1);
    setShowHint(false);
    if (placed + 1 >= round.answer.length) completeRound();
    else kidSfx.step(placed);
  };

  const building = round.mode === 'build';

  return (
    <KidShell
      gameId="talk"
      tier={tier}
      onTierChange={(nextTier) => {
        setTier(nextTier);
        setManualTier(active.id, 'talk', nextTier);
        startFresh(nextTier, round);
      }}
      onRestart={() => startFresh(tier, round)}
      onHint={() => {
        helped.current = true;
        setShowHint(true);
      }}
      celebrationSticker={sticker}
      sessionTick={sessionTick}
    >
      <div className="talk-card">
        {/* Level 1 shows the word, so a grown-up can read it out if there is no sound. */}
        <p className={round.scene ? 'talk-scene' : 'talk-word'}>{round.scene ?? t(TALK_WORDS[round.answer[0]].label)}</p>

        {building && (
          <div
            className="talk-slots"
            role="img"
            aria-label={t('{n} of {total} pictures placed', { n: placed, total: round.answer.length })}
          >
            {round.answer.map((id, i) => (
              <span key={id} className={`talk-slot${i === placed ? ' is-next' : ''}`}>
                {i < placed && <TalkPicture id={id} size={40} />}
              </span>
            ))}
          </div>
        )}
        {/* Always takes up its line, so nothing jumps when the message is finished. */}
        {building && (
          <p className="talk-said" aria-live="polite">
            {solved ? round.spokenAnswer : ''}
          </p>
        )}

        <button
          type="button"
          className="talk-listen"
          onClick={() => speakCalm(round.spokenPrompt, true)}
          aria-label={t('Listen again')}
        >
          <KidIcon name="soundOn" size={28} />
        </button>
      </div>

      {(round.scene || stageCfg.showTextLabels) && <p className="kid-prompt">{round.prompt}</p>}

      <div className={`talk-choices talk-choices--${round.mode}`} role="group" aria-label={t('Choices')}>
        {round.choices.map((id, i) => {
          const done = round.answer.slice(0, placed).includes(id);
          const next = !solved && round.answer[placed] === id;
          return (
            <button
              key={id}
              type="button"
              className={`talk-choice${done ? (building ? ' is-used' : ' is-right') : ''}${wobbleId === id ? ' is-wobble' : ''}${showHint && next ? ' is-hint-pulse' : ''}`}
              onClick={() => handleChoice(id)}
              aria-label={round.mode === 'find' ? t('Picture {n}', { n: i + 1 }) : undefined}
            >
              <TalkPicture id={id} size={building ? 42 : 64} />
              {round.mode !== 'find' && <span className="talk-label">{t(TALK_WORDS[id].label)}</span>}
            </button>
          );
        })}
      </div>
    </KidShell>
  );
}
