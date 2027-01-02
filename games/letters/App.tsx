import { ENGLISH, speakCalm } from '../../shared/audio';
import { GameFrame, useRounds, type PlayProps } from '../../shared/Game';
import { t } from '../../shared/i18n';
import { KidIcon } from '../../shared/Icons';
import { nextReview } from '../../shared/mastery';
import { WordPictureSvg } from '../../shared/WordPictures';
import { generateLettersRound, isNextLetter, lettersNeeded, pictureOf, type LettersRound } from './engine';
import { FreeLetters } from './FreeLetters';
import type { Scene } from './reading';
import { lettersTeacher } from './teach';

function SceneView({ scene }: { scene: Scene }) {
  const animal = <WordPictureSvg picture={scene.animal} size={44} />;
  const things = Array.from({ length: scene.count }, (_, i) => (
    <WordPictureSvg key={i} picture={scene.thing} size={scene.where ? 50 : 26} />
  ));
  return (
    <span className={`letters-scene letters-scene--${scene.where?.replace(' ', '-') ?? 'has'}`}>
      {animal}
      {scene.where ? things : <span className="letters-scene-things">{things}</span>}
    </span>
  );
}

/** Something due to come back if there is any, otherwise a fresh round. */
function nextRound(profileId: string, tier: number, previous?: LettersRound): LettersRound {
  const due = nextReview(profileId, 'letters', tier, previous?.key);
  return generateLettersRound(due?.tier ?? tier, previous?.answer, Math.random, due?.key);
}

export function LettersApp() {
  const g = useRounds<LettersRound, number>({
    gameId: 'letters',
    teacher: lettersTeacher,
    next: nextRound,
    ask: (round) => [{ text: round.spokenPrompt, lang: ENGLISH }],
    pickOne: (round) => round.mode !== 'build',
  });
  const listen = g.stageCfg.order <= 2 || g.round.mode === 'build' || g.round.mode === 'rhyme';
  return (
    <GameFrame<LettersRound, number>
      game={g}
      prompt={g.stageCfg.showTextLabels ? g.round.textPrompt : ''}
      ownListen={listen}
      free={{ label: 'Hear the letters', icon: 'soundOn', view: (props) => <FreeLetters {...props} /> }}
      play={(props) => <Letters {...props} listen={listen && !props.inLesson} />}
    />
  );
}

function Letters({ round, solved, glow, wobble, used, at = 0, watching, onChoose, listen }: PlayProps<LettersRound, number> & { listen: boolean }) {
  const placed = solved ? lettersNeeded(round) : watching ? at : used.length;
  /** The tile to tap next, or the one that was right. */
  const right = round.tiles.findIndex((l, i) => !used.includes(i) && isNextLetter(round, placed, l));
  const done = (i: number) => used.includes(i) || (watching && solved && round.mode !== 'build' && isNextLetter(round, 0, round.tiles[i]));

  return (
    <>
      <div className="letters-card">
        {round.shown && (
          <div
            className={`letters-target${round.shown.length > 1 ? ' letters-target--word' : ''}${round.mode === 'sentence' ? ' letters-target--sentence' : ''}`}
          >
            {round.shown}
          </div>
        )}
        {round.picture && (
          <div className="letters-picture" aria-hidden="true">
            <WordPictureSvg picture={round.picture} size={104} />
          </div>
        )}
        {round.clue && <p className="letters-clue">{round.clue}</p>}

        {(round.mode === 'first' || round.mode === 'build') && (
          <div
            className="letters-word"
            role="img"
            aria-label={t('{n} of {total} letters placed', { n: placed, total: lettersNeeded(round) })}
          >
            {[...round.answer].map((letter, i) => {
              // First-letter rounds show the rest of the word, so the picture is never ambiguous.
              const given = round.mode === 'first' && i > 0;
              const shown = given || i < placed;
              return (
                <span
                  key={i}
                  className={`letters-slot${given ? ' letters-slot--given' : ''}${i === placed && !solved ? ' is-next' : ''}`}
                >
                  {shown ? letter : ''}
                </span>
              );
            })}
          </div>
        )}

        {listen ? (
          <button
            type="button"
            className="letters-listen"
            onClick={() => speakCalm(round.spokenPrompt, true, ENGLISH)}
            aria-label={t('Listen again')}
          >
            <KidIcon name="soundOn" size={26} />
          </button>
        ) : null}
      </div>

      <div className={`letters-tiles letters-tiles--${round.mode}`} role="group" aria-label={t('Choices')}>
        {round.tiles.map((letter, i) => {
          const picture = round.mode === 'rhyme' || round.mode === 'read' ? pictureOf(letter) : undefined;
          const scene = round.scenes?.[i];
          return (
          <button
            key={`${round.answer}-${i}`}
            type="button"
            className={`letters-tile${round.mode === 'build' ? ' letters-tile--small' : ''}${done(i) ? (round.mode === 'build' ? ' is-used' : ' is-right') : ''}${wobble === String(i) ? ' is-wobble' : ''}${right === i && glow ? ' is-hint-pulse' : ''}`}
            onClick={() => onChoose(i)}
            disabled={done(i)}
            aria-label={picture || scene ? t('Picture {n}', { n: i + 1 }) : round.mode === 'parts' ? letter : t('Letter {letter}', { letter })}
          >
            {scene ? <SceneView scene={scene} /> : picture ? <WordPictureSvg picture={picture} size={64} /> : letter}
          </button>
          );
        })}
      </div>
    </>
  );
}
