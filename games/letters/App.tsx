import { useCallback, useEffect, useRef, useState } from 'react';
import { kidSfx, speakCalm } from '../../shared/audio';
import { AvatarSvg, KidIcon, StickerSvg } from '../../shared/Icons';
import { KidShell } from '../../shared/KidShell';
import { getInitialTier, nextReview, recordRoundCompletion, setManualTier } from '../../shared/mastery';
import { awardSticker, useProfiles } from '../../shared/profiles';
import { incrementSessionRound } from '../../shared/session';
import { STAGES } from '../../shared/stages';
import { generateLettersRound, isNextLetter, lettersNeeded, type LettersRound, type WordPicture } from './engine';
import { ItemSvg } from './pictures';

function Picture({ picture }: { picture: WordPicture }) {
  return (
    <div className="letters-picture" aria-hidden="true">
      {picture.set === 'sticker' && <StickerSvg id={picture.id} size={104} />}
      {picture.set === 'animal' && <AvatarSvg id={picture.id} size={104} />}
      {picture.set === 'item' && <ItemSvg id={picture.id} size={104} />}
    </div>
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
    if (round.mode !== 'match') speakCalm(round.answer, active.speechEnabled);
    setSticker(awardSticker(active.id));
    incrementSessionRound(active.id);
    setSessionTick((t) => t + 1);
    const res = recordRoundCompletion(active.id, active.stage, 'letters', misses, {
      tier: round.tier,
      key: round.key,
      stumbled: misses > 0 || helped.current,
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
        {round.mode === 'match' && (
          <div className="letters-target" role="img" aria-label={`Letter ${round.answer}`}>
            {round.answer}
          </div>
        )}
        {round.picture && <Picture picture={round.picture} />}
        {round.clue && <p className="letters-clue">{round.clue}</p>}

        {round.mode !== 'match' && (
          <div
            className="letters-word"
            role="img"
            aria-label={`${placed} of ${lettersNeeded(round)} letters placed`}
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

        {stageCfg.order <= 2 || round.mode === 'build' ? (
          <button
            type="button"
            className="letters-listen"
            onClick={() => speakCalm(round.spokenPrompt, true)}
            aria-label="Listen again"
          >
            <KidIcon name="soundOn" size={26} />
          </button>
        ) : null}
      </div>

      <div className="letters-tiles" role="group" aria-label="Letters">
        {round.tiles.map((letter, i) => (
          <button
            key={`${round.answer}-${i}`}
            type="button"
            className={`letters-tile${round.mode === 'build' ? ' letters-tile--small' : ''}${used.includes(i) ? ' is-used' : ''}${wobbleTile === i ? ' is-wobble' : ''}${hintTile === i ? ' is-hint-pulse' : ''}`}
            onClick={() => handleTile(i)}
            disabled={used.includes(i)}
            aria-label={`Letter ${letter}`}
          >
            {letter}
          </button>
        ))}
      </div>
    </KidShell>
  );
}
