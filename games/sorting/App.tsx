import { useId } from 'react';
import { GameFrame, useRounds, type PlayProps } from '../../shared/Game';
import { t, tx } from '../../shared/i18n';
import { nextReview } from '../../shared/mastery';
import { WordPictureSvg } from '../../shared/WordPictures';
import { generateSortingRound, type Card, type Option, type SortingRound } from './engine';
import { sortingTeacher, stillIn } from './teach';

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
  const g = useRounds<SortingRound>({ gameId: 'sorting', teacher: sortingTeacher, next: nextRound, ask: spokenFor });
  return <GameFrame game={g} prompt={g.stageCfg.showTextLabels ? g.round.prompt : ''} play={(props) => <Sorting {...props} />} />;
}

function Sorting({ round, helped, solved, glow, wobble, onChoose }: PlayProps<SortingRound>) {
  const answer = round.choices.find((c) => c.id === round.answer);
  /** As help with clues: the ones that are already ruled out. */
  const out = (o: Option) => !!o.card && round.mode === 'clues' && helped && (solved ? o.id !== round.answer : !stillIn(round, o.card));

  return (
    <>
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
              className={`sorting-choice${out(choice) ? ' is-out' : ''}${solved && right ? ' is-right' : ''}${wobble === choice.id ? ' is-wobble' : ''}${glow && right ? ' is-hint-pulse' : ''}`}
              onClick={() => onChoose(choice.id)}
              aria-label={optionName(choice)}
            >
              <OptionSvg option={choice} size={62} />
              {round.mode === 'order' && <span className="sorting-name">{optionName(choice)}</span>}
            </button>
          );
        })}
      </div>
    </>
  );
}
