import { MANDARIN, speakCalm, useMandarinVoiceMissing } from '../../shared/audio';
import { GameFrame, useRounds, type PlayProps } from '../../shared/Game';
import { t } from '../../shared/i18n';
import { KidIcon } from '../../shared/Icons';
import { levelRounds, nextReview } from '../../shared/mastery';
import { WordPictureSvg } from '../../shared/WordPictures';
import { generateChineseRound, isRightTap, matchesMet, PICTURE_WORDS, tapsNeeded, type ChineseRound } from './engine';
import { FreeChinese } from './FreeChinese';
import { chineseTeacher } from './teach';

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
  const voiceMissing = useMandarinVoiceMissing();
  const g = useRounds<ChineseRound, number>({
    gameId: 'chinese',
    teacher: chineseTeacher,
    next: nextRound,
    ask: (round) => [{ text: round.spokenPrompt, lang: MANDARIN }],
    pickOne: (round) => round.mode !== 'build',
  });
  return (
    <GameFrame<ChineseRound, number>
      game={g}
      prompt={g.stageCfg.showTextLabels ? g.round.textPrompt : ''}
      ownListen
      free={{ label: 'Hear the words', icon: 'soundOn', view: (props) => <FreeChinese {...props} /> }}
      play={(props) => (
        <>
          <Characters {...props} voiceMissing={voiceMissing} />
          {voiceMissing && !props.inLesson && (
            <p className="chinese-note">
              {t('Grown-ups: this device has no Chinese voice. You can read the word aloud, or add Chinese (Mandarin) under text-to-speech in the device’s settings.')}
            </p>
          )}
        </>
      )}
    />
  );
}

function Characters({ round, helped, solved, glow, wobble, used, at = 0, watching, inLesson, onChoose, voiceMissing }: PlayProps<ChineseRound, number> & { voiceMissing: boolean }) {
  const placed = solved ? tapsNeeded(round) : watching ? at : used.length;
  /** The choice to tap next. */
  const right = round.choices.findIndex((c, i) => !used.includes(i) && isRightTap(round, placed, c));
  const done = (i: number) => used.includes(i) || (watching && solved && round.mode !== 'build' && round.choices[i] === round.key);

  // Levels 1 and 2 show the word throughout, so a grown-up can read it out if there is no sound.
  const wordShown = round.mode === 'find' || round.mode === 'match';
  const showWord = wordShown || (solved && round.mode !== 'build');
  const showPinyin = wordShown || round.mode === 'tone' || helped;

  return (
    <>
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

        {!inLesson && (
          <button
            type="button"
            className="chinese-listen"
            onClick={() => speakCalm(round.spokenPrompt, true, MANDARIN)}
            disabled={voiceMissing}
            aria-label={t('Listen again')}
          >
            <KidIcon name="soundOn" size={28} />
          </button>
        )}
      </div>

      <div className={`chinese-choices chinese-choices--${round.mode}`} role="group" aria-label={t('Choices')}>
        {round.choices.map((choice, i) => {
          const picture = round.mode === 'find' ? pictureOf(choice) : undefined;
          return (
            <button
              key={`${round.key}-${i}`}
              type="button"
              lang="zh-CN"
              className={`chinese-choice${round.mode === 'build' && done(i) ? ' is-used' : ''}${round.mode !== 'build' && done(i) ? ' is-right' : ''}${wobble === String(i) ? ' is-wobble' : ''}${glow && right === i ? ' is-hint-pulse' : ''}`}
              onClick={() => onChoose(i)}
              aria-label={picture ? t('Picture {n}', { n: i + 1 }) : choice}
            >
              {picture ? <WordPictureSvg picture={picture} size={72} /> : choice}
            </button>
          );
        })}
      </div>
    </>
  );
}
