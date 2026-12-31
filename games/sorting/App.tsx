import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { kidSfx, speakCalm } from '../../shared/audio';
import { t, tx } from '../../shared/i18n';
import { KidShell } from '../../shared/KidShell';
import { getInitialTier, nextReview, recordRoundCompletion, setManualTier } from '../../shared/mastery';
import { awardSticker, useProfiles } from '../../shared/profiles';
import { incrementSessionRound } from '../../shared/session';
import { STAGES } from '../../shared/stages';
import { WordPictureSvg } from '../../shared/WordPictures';
import { generateSortingRound, type Card, type Option, type SortingRound } from './engine';

const CARD_COLORS = { circle: '#e07a5f', square: '#5b8def', triangle: '#3d9970' };

function CardSvg({ card, size }: { card: Card; size: number }) {
  const id = useId();
  const color = CARD_COLORS[card.shape];
  return (
    <svg viewBox="0 0 60 60" width={size} height={size} aria-hidden="true">
      <defs>
        <pattern id={id} width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="4.5" height="9" fill={color} />
        </pattern>
      </defs>
      <g
        transform={card.big ? undefined : 'translate(15 15) scale(0.5)'}
        fill={card.fill === 'solid' ? color : card.fill === 'striped' ? `url(#${id})` : 'none'}
        stroke="currentColor"
        strokeWidth={card.big ? 3 : 6}
        strokeLinejoin="round"
      >
        {card.shape === 'circle' && <circle cx="30" cy="30" r="24" />}
        {card.shape === 'square' && <rect x="8" y="8" width="44" height="44" rx="4" />}
        {card.shape === 'triangle' && <polygon points="30,6 55,52 5,52" />}
      </g>
    </svg>
  );
}

function OptionSvg({ option, size }: { option: Option; size: number }) {
  return option.card ? <CardSvg card={option.card} size={size} /> : <WordPictureSvg picture={option.picture} size={size} />;
}

/** "cat", or "big striped circle". */
const optionName = (o: Option) => (o.card ? o.id.split('-').map(tx).join(t(' ')) : tx(o.id));
const spokenFor = (round: SortingRound) => [...(round.clues ?? []), round.prompt].join(' ');

/** Something due to come back if there is any, otherwise a fresh round. */
function nextRound(profileId: string, tier: number, previous?: SortingRound): SortingRound {
  const due = nextReview(profileId, 'sorting', tier, previous?.key);
  return generateSortingRound(due?.tier ?? tier, Math.random, due?.key);
}

export function SortingApp() {
  const { active } = useProfiles();
  const stageCfg = STAGES[active.stage];

  const [tier, setTier] = useState<number>(() => getInitialTier(active.id, active.stage, 'sorting'));
  const [round, setRound] = useState<SortingRound>(() => nextRound(active.id, tier));
  const [solved, setSolved] = useState(false);
  const [misses, setMisses] = useState(0);
  const [wobbleId, setWobbleId] = useState<string | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [sticker, setSticker] = useState<string | null>(null);
  const [sessionTick, setSessionTick] = useState(0);
  const nextTimer = useRef<number | undefined>(undefined);
  /** A grown-up or child asked for a hint this round. */
  const helped = useRef(false);

  useEffect(() => () => window.clearTimeout(nextTimer.current), []);

  const startFresh = useCallback(
    (nextTier: number, previous: SortingRound) => {
      window.clearTimeout(nextTimer.current);
      helped.current = false;
      const next = nextRound(active.id, nextTier, previous);
      setRound(next);
      setSolved(false);
      setMisses(0);
      setWobbleId(null);
      setShowHint(false);
      setSticker(null);
      speakCalm(spokenFor(next), active.speechEnabled);
    },
    [active.id, active.speechEnabled],
  );

  useEffect(() => {
    speakCalm(spokenFor(round), active.speechEnabled);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleChoice = (choice: Option) => {
    if (solved) return;
    if (choice.id !== round.answer) {
      kidSfx.gentleNudge();
      const nextMisses = misses + 1;
      setMisses(nextMisses);
      setWobbleId(choice.id);
      if (nextMisses >= stageCfg.hintAfterMisses) setShowHint(true);
      window.setTimeout(() => setWobbleId(null), 360);
      return;
    }
    setSolved(true);
    setShowHint(false);
    kidSfx.celebrate();
    setSticker(awardSticker(active.id));
    incrementSessionRound(active.id);
    setSessionTick((n) => n + 1);
    const res = recordRoundCompletion(active.id, active.stage, 'sorting', misses, {
      tier: round.tier,
      key: round.key,
      stumbled: misses > 0 || helped.current,
      pickOne: true,
    });
    setTier(res.next.tier);
    nextTimer.current = window.setTimeout(() => startFresh(res.next.tier, round), 1600);
  };

  const answer = round.choices.find((c) => c.id === round.answer);

  return (
    <KidShell
      gameId="sorting"
      tier={tier}
      onTierChange={(nextTier) => {
        setTier(nextTier);
        setManualTier(active.id, 'sorting', nextTier);
        startFresh(nextTier, round);
      }}
      onRestart={() => startFresh(tier, round)}
      onHint={() => {
        helped.current = true;
        setShowHint(true);
      }}
      spokenPrompt={spokenFor(round)}
      celebrationSticker={sticker}
      sessionTick={sessionTick}
    >
      {stageCfg.showTextLabels && <p className="kid-prompt">{round.prompt}</p>}

      {round.group && (
        <div className="sorting-card sorting-group" aria-label={t('Group')}>
          {round.group.map((o) => (
            <OptionSvg key={o.id} option={o} size={72} />
          ))}
          <span className="sorting-gap">{solved && answer ? <OptionSvg option={answer} size={60} /> : '?'}</span>
        </div>
      )}

      {round.grid && (
        <div
          className="sorting-card sorting-grid"
          style={{ gridTemplateColumns: `repeat(${round.columns}, auto)` }}
          aria-label={t('Table with a gap')}
        >
          {round.grid.map((card, i) =>
            card ? (
              <CardSvg key={i} card={card} size={56} />
            ) : (
              <span key={i} className="sorting-gap">
                {solved && answer ? <OptionSvg option={answer} size={56} /> : '?'}
              </span>
            ),
          )}
        </div>
      )}

      {round.clues && (
        <ul className="sorting-card sorting-clues">
          {round.clues.map((clue) => (
            <li key={clue}>{clue}</li>
          ))}
        </ul>
      )}

      <div className={`sorting-choices sorting-choices--${round.mode}`} role="group" aria-label={t('Choices')}>
        {round.choices.map((choice) => {
          const right = choice.id === round.answer;
          return (
            <button
              key={choice.id}
              type="button"
              className={`sorting-choice${solved && right ? ' is-right' : ''}${wobbleId === choice.id ? ' is-wobble' : ''}${showHint && right ? ' is-hint-pulse' : ''}`}
              onClick={() => handleChoice(choice)}
              aria-label={optionName(choice)}
            >
              <OptionSvg option={choice} size={62} />
              {round.mode === 'order' && <span className="sorting-name">{optionName(choice)}</span>}
            </button>
          );
        })}
      </div>
    </KidShell>
  );
}
