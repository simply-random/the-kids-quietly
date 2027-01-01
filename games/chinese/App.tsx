import { useCallback, useEffect, useRef, useState } from 'react';
import { kidSfx, MANDARIN, speakCalm, useMandarinVoiceMissing } from '../../shared/audio';
import { t } from '../../shared/i18n';
import { KidIcon } from '../../shared/Icons';
import { KidShell } from '../../shared/KidShell';
import { getInitialTier, levelRounds, nextReview, recordRoundCompletion, setManualTier } from '../../shared/mastery';
import { awardSticker, useProfiles } from '../../shared/profiles';
import { incrementSessionRound } from '../../shared/session';
import { STAGES } from '../../shared/stages';
import { WordPictureSvg } from '../../shared/WordPictures';
import { generateChineseRound, isRightTap, matchesMet, PICTURE_WORDS, tapsNeeded, type ChineseRound } from './engine';

/** Something due to come back if there is any, otherwise a fresh round. */
function nextRound(profileId: string, tier: number, previous?: ChineseRound): ChineseRound {
  const due = nextReview(profileId, 'chinese', tier, previous?.key);
  return generateChineseRound(
    due?.tier ?? tier,
    previous?.key,
    Math.random,
    due?.key,
    matchesMet(levelRounds(profileId, 'chinese')),
  );
}

const pictureOf = (word: string) => PICTURE_WORDS.find((w) => w.word === word)?.picture;

export function ChineseApp() {
  const { active } = useProfiles();
  const stageCfg = STAGES[active.stage];
  const voiceMissing = useMandarinVoiceMissing();

  const [tier, setTier] = useState<number>(() => getInitialTier(active.id, active.stage, 'chinese'));
  const [round, setRound] = useState<ChineseRound>(() => nextRound(active.id, tier));
  /** Indexes of the right choices tapped so far, in order. */
  const [used, setUsed] = useState<number[]>([]);
  const [misses, setMisses] = useState(0);
  const [wobbleIndex, setWobbleIndex] = useState<number | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [sticker, setSticker] = useState<string | null>(null);
  const [sessionTick, setSessionTick] = useState(0);
  const nextTimer = useRef<number | undefined>(undefined);
  /** A grown-up or child asked for a hint this round. */
  const helped = useRef(false);

  const placed = used.length;
  const solved = placed >= tapsNeeded(round);

  useEffect(() => () => window.clearTimeout(nextTimer.current), []);

  const startFresh = useCallback(
    (nextTier: number, previous: ChineseRound) => {
      window.clearTimeout(nextTimer.current);
      helped.current = false;
      const next = nextRound(active.id, nextTier, previous);
      setRound(next);
      setUsed([]);
      setMisses(0);
      setWobbleIndex(null);
      setShowHint(false);
      setSticker(null);
      speakCalm(next.spokenPrompt, active.speechEnabled, MANDARIN);
    },
    [active.id, active.speechEnabled],
  );

  useEffect(() => {
    speakCalm(round.spokenPrompt, active.speechEnabled, MANDARIN);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const completeRound = () => {
    kidSfx.celebrate();
    speakCalm(round.key, active.speechEnabled, MANDARIN);
    setSticker(awardSticker(active.id));
    incrementSessionRound(active.id);
    setSessionTick((n) => n + 1);
    const res = recordRoundCompletion(active.id, active.stage, 'chinese', misses, {
      tier: round.tier,
      key: round.key,
      stumbled: misses > 0 || helped.current,
      pickOne: round.mode !== 'build',
    });
    setTier(res.next.tier);
    // Time to hear the word once more and look at the character and its pinyin.
    nextTimer.current = window.setTimeout(() => startFresh(res.next.tier, round), 2200);
  };

  const handleChoice = (index: number) => {
    if (solved || used.includes(index)) return;
    if (!isRightTap(round, placed, round.choices[index])) {
      kidSfx.gentleNudge();
      const nextMisses = misses + 1;
      setMisses(nextMisses);
      setWobbleIndex(index);
      if (nextMisses >= stageCfg.hintAfterMisses) setShowHint(true);
      window.setTimeout(() => setWobbleIndex(null), 360);
      return;
    }
    setUsed([...used, index]);
    setShowHint(false);
    if (placed + 1 >= tapsNeeded(round)) completeRound();
    else kidSfx.step(placed);
  };

  const hintIndex =
    showHint && !solved ? round.choices.findIndex((c, i) => !used.includes(i) && isRightTap(round, placed, c)) : -1;

  // Levels 1 and 2 show the word throughout, so a grown-up can read it out if there is no sound.
  const wordShown = round.mode === 'find' || round.mode === 'match';
  const showWord = wordShown || (solved && round.mode !== 'build');
  const showPinyin = wordShown || round.mode === 'tone' || solved;

  return (
    <KidShell
      gameId="chinese"
      tier={tier}
      onTierChange={(nextTier) => {
        setTier(nextTier);
        setManualTier(active.id, 'chinese', nextTier);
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
      {stageCfg.showTextLabels && <p className="kid-prompt">{round.textPrompt}</p>}

      <div className={`chinese-card chinese-card--${round.mode}`}>
        {(round.mode === 'match' || round.mode === 'read') && round.picture && <WordPictureSvg picture={round.picture} size={104} />}
        {round.clue && <p className="chinese-clue">{round.clue}</p>}

        {round.mode === 'build' && (
          <div className="chinese-slots" role="img" aria-label={t('{n} of {total} characters placed', { n: placed, total: tapsNeeded(round) })}>
            {[...round.key].map((c, i) => (
              <span key={i} lang="zh-CN" className={`chinese-slot${i === placed && !solved ? ' is-next' : ''}`}>
                {i < placed ? c : ''}
              </span>
            ))}
          </div>
        )}

        <div className="chinese-answer">
          {round.mode !== 'build' && (
            <div className="chinese-word" lang="zh-CN">
              {showWord ? round.key : round.mode === 'tone' ? '?' : ''}
            </div>
          )}
          <div className="chinese-pinyin">{showPinyin ? round.pinyin : ''}</div>
        </div>

        <button
          type="button"
          className="chinese-listen"
          onClick={() => speakCalm(round.spokenPrompt, true, MANDARIN)}
          disabled={voiceMissing}
          aria-label={t('Listen again')}
        >
          <KidIcon name="soundOn" size={28} />
        </button>
      </div>

      <div className={`chinese-choices chinese-choices--${round.mode}`} role="group" aria-label={t('Choices')}>
        {round.choices.map((choice, i) => {
          const picture = round.mode === 'find' ? pictureOf(choice) : undefined;
          return (
            <button
              key={`${round.key}-${i}`}
              type="button"
              lang="zh-CN"
              className={`chinese-choice${round.mode === 'build' && used.includes(i) ? ' is-used' : ''}${round.mode !== 'build' && used.includes(i) ? ' is-right' : ''}${wobbleIndex === i ? ' is-wobble' : ''}${hintIndex === i ? ' is-hint-pulse' : ''}`}
              onClick={() => handleChoice(i)}
              aria-label={picture ? t('Picture {n}', { n: i + 1 }) : choice}
            >
              {picture ? <WordPictureSvg picture={picture} size={72} /> : choice}
            </button>
          );
        })}
      </div>

      {voiceMissing && (
        <p className="chinese-note">
          {t('Grown-ups: this device has no Chinese voice. You can read the word aloud, or add Chinese (Mandarin) under text-to-speech in the device’s settings.')}
        </p>
      )}
    </KidShell>
  );
}
