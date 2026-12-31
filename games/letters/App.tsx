import { useCallback, useEffect, useRef, useState } from 'react';
import { ENGLISH, kidSfx, speakCalm } from '../../shared/audio';
import { t } from '../../shared/i18n';
import { KidIcon } from '../../shared/Icons';
import { KidShell } from '../../shared/KidShell';
import { getInitialTier, nextReview, recordRoundCompletion, setManualTier } from '../../shared/mastery';
import { awardSticker, useProfiles } from '../../shared/profiles';
import { incrementSessionRound } from '../../shared/session';
import { STAGES } from '../../shared/stages';
import { WordPictureSvg } from '../../shared/WordPictures';
import { generateLettersRound, isNextLetter, lettersNeeded, pictureOf, type LettersRound } from './engine';
import type { Scene } from './reading';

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
  const { active } = useProfiles();
  const stageCfg = STAGES[active.stage];

  const [tier, setTier] = useState<number>(() => getInitialTier(active.id, active.stage, 'letters'));
  const [round, setRound] = useState<LettersRound>(() => nextRound(active.id, tier));
  /** Indexes of the tiles placed so far, in order. */
  const [used, setUsed] = useState<number[]>([]);
  const [misses, setMisses] = useState(0);
  const [wobbleTile, setWobbleTile] = useState<number | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [sticker, setSticker] = useState<string | null>(null);
  const [sessionTick, setSessionTick] = useState(0);
  const nextTimer = useRef<number | undefined>(undefined);
  /** A grown-up or child asked for a hint this round. */
  const helped = useRef(false);

  const placed = used.length;
  const solved = placed >= lettersNeeded(round);

  useEffect(() => () => window.clearTimeout(nextTimer.current), []);

  const startFresh = useCallback(
    (nextTier: number, previous: LettersRound) => {
      helped.current = false;
      window.clearTimeout(nextTimer.current);
      const next = nextRound(active.id, nextTier, previous);
      setRound(next);
      setUsed([]);
      setMisses(0);
      setWobbleTile(null);
      setShowHint(false);
      setSticker(null);
      speakCalm(next.spokenPrompt, active.speechEnabled, ENGLISH);
    },
    [active.id, active.speechEnabled],
  );

  useEffect(() => {
    speakCalm(round.spokenPrompt, active.speechEnabled, ENGLISH);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const completeRound = () => {
    kidSfx.celebrate();
    if (round.mode !== 'match' && round.mode !== 'case') {
      speakCalm(round.spokenAnswer ?? round.answer, active.speechEnabled, ENGLISH);
    }
    setSticker(awardSticker(active.id));
    incrementSessionRound(active.id);
    setSessionTick((n) => n + 1);
    const res = recordRoundCompletion(active.id, active.stage, 'letters', misses, {
      tier: round.tier,
      key: round.key,
      stumbled: misses > 0 || helped.current,
      pickOne: round.mode !== 'build',
    });
    setTier(res.next.tier);
    // Longer than the other games, so there is time to read the finished word.
    nextTimer.current = window.setTimeout(() => startFresh(res.next.tier, round), 1800);
  };

  const handleTile = (index: number) => {
    if (solved || used.includes(index)) return;
    if (!isNextLetter(round, placed, round.tiles[index])) {
      kidSfx.gentleNudge();
      const nextMisses = misses + 1;
      setMisses(nextMisses);
      setWobbleTile(index);
      if (nextMisses >= stageCfg.hintAfterMisses) setShowHint(true);
      window.setTimeout(() => setWobbleTile(null), 360);
      return;
    }
    setUsed([...used, index]);
    setShowHint(false);
    if (placed + 1 >= lettersNeeded(round)) completeRound();
    else kidSfx.step(placed);
  };

  const hintTile =
    showHint && !solved
      ? round.tiles.findIndex((l, i) => !used.includes(i) && isNextLetter(round, placed, l))
      : -1;

  return (
    <KidShell
      gameId="letters"
      tier={tier}
      onTierChange={(nextTier) => {
        setTier(nextTier);
        setManualTier(active.id, 'letters', nextTier);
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

        {stageCfg.order <= 2 || round.mode === 'build' || round.mode === 'rhyme' ? (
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
            className={`letters-tile${round.mode === 'build' ? ' letters-tile--small' : ''}${used.includes(i) ? (round.mode === 'build' ? ' is-used' : ' is-right') : ''}${wobbleTile === i ? ' is-wobble' : ''}${hintTile === i ? ' is-hint-pulse' : ''}`}
            onClick={() => handleTile(i)}
            disabled={used.includes(i)}
            aria-label={picture || scene ? t('Picture {n}', { n: i + 1 }) : round.mode === 'parts' ? letter : t('Letter {letter}', { letter })}
          >
            {scene ? <SceneView scene={scene} /> : picture ? <WordPictureSvg picture={picture} size={64} /> : letter}
          </button>
          );
        })}
      </div>
    </KidShell>
  );
}
