import { speakCalm } from '../../shared/audio';
import { GameFrame, useRounds, type PlayProps } from '../../shared/Game';
import { t } from '../../shared/i18n';
import { KidIcon } from '../../shared/Icons';
import { nextReview } from '../../shared/mastery';
import { TALK_WORDS, TalkPicture, type TalkWordId } from '../../shared/TalkPictures';
import { generateTalkRound, type TalkRound } from './engine';
import { talkTeacher } from './teach';

/** Something due to come back if there is any, otherwise a fresh round. */
function nextRound(profileId: string, tier: number, previous?: TalkRound): TalkRound {
  const due = nextReview(profileId, 'talk', tier, previous?.key);
  return generateTalkRound(due?.tier ?? tier, previous, Math.random, due?.key);
}

/** The Talking Board is where children play with these pictures freely. */
export function TalkApp() {
  const g = useRounds<TalkRound, TalkWordId>({
    gameId: 'talk',
    teacher: talkTeacher,
    next: nextRound,
    ask: (round) => round.spokenPrompt,
    pickOne: (round) => round.mode !== 'build',
  });
  return (
    <GameFrame<TalkRound, TalkWordId>
      game={g}
      prompt={g.round.scene || g.stageCfg.showTextLabels ? g.round.prompt : ''}
      ownListen
      play={(props) => <Pictures {...props} />}
    />
  );
}

function Pictures({ round, solved, glow, wobble, used, at = 0, watching, inLesson, onChoose }: PlayProps<TalkRound, TalkWordId>) {
  /** How many of the right pictures are in place. */
  const placed = solved ? round.answer.length : watching ? at : used.length;
  const building = round.mode === 'build';
  const tap = (id: TalkWordId) => {
    if (!round.answer.slice(0, placed).includes(id)) onChoose(id);
  };

  return (
    <>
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
        {!inLesson && (
          <button
            type="button"
            className="talk-listen"
            onClick={() => speakCalm(round.spokenPrompt, true)}
            aria-label={t('Listen again')}
          >
            <KidIcon name="soundOn" size={28} />
          </button>
        )}
      </div>

      <div className={`talk-choices talk-choices--${round.mode}`} role="group" aria-label={t('Choices')}>
        {round.choices.map((id, i) => {
          const done = round.answer.slice(0, placed).includes(id);
          const next = !solved && round.answer[placed] === id;
          return (
            <button
              key={id}
              type="button"
              className={`talk-choice${done ? (building ? ' is-used' : ' is-right') : ''}${wobble === id ? ' is-wobble' : ''}${glow && next ? ' is-hint-pulse' : ''}`}
              onClick={() => tap(id)}
              aria-label={round.mode === 'find' ? t('Picture {n}', { n: i + 1 }) : undefined}
            >
              <TalkPicture id={id} size={building ? 42 : 64} />
              {round.mode !== 'find' && <span className="talk-label">{t(TALK_WORDS[id].label)}</span>}
            </button>
          );
        })}
      </div>
    </>
  );
}
