import { useEffect, useState } from 'react';
import { kidSfx, speakCalm } from '../../shared/audio';
import { FreePlay, GameFrame, Stepper, useRounds, type PlayProps, type SideProps } from '../../shared/Game';
import { joinList, t, tx } from '../../shared/i18n';
import { KidIcon } from '../../shared/Icons';
import { nextReview } from '../../shared/mastery';
import { generatePatternRound, PALETTE, type PatternRound, type PatternToken } from './engine';
import { fullTrain, patternsTeacher, period } from './teach';

function TokenGlyph({ token, size = 46 }: { token: PatternToken; size?: number }) {
  if (token.label) {
    return (
      <div
        style={{
          width: size + 8,
          height: size + 8,
          borderRadius: 14,
          background: token.color,
          display: 'grid',
          placeItems: 'center',
        }}
      >
        <span className="pattern-num-label">{token.label}</span>
      </div>
    );
  }

  return (
    <svg viewBox="0 0 60 60" width={size} height={size} aria-hidden="true">
      {token.shape === 'circle' && <circle cx="30" cy="30" r="22" fill={token.color} stroke="currentColor" strokeWidth="2.5" />}
      {token.shape === 'square' && <rect x="8" y="8" width="44" height="44" rx="10" fill={token.color} stroke="currentColor" strokeWidth="2.5" />}
      {token.shape === 'triangle' && <polygon points="30,6 54,52 6,52" fill={token.color} stroke="currentColor" strokeWidth="2.5" />}
      {token.shape === 'diamond' && <polygon points="30,5 55,30 30,55 5,30" fill={token.color} stroke="currentColor" strokeWidth="2.5" />}
      {token.shape === 'star' && (
        <polygon
          points="30,5 37,22 55,22 40,33 46,51 30,40 14,51 20,33 5,22 23,22"
          fill={token.color}
          stroke="currentColor"
          strokeWidth="2.5"
        />
      )}
    </svg>
  );
}

/** Something due to come back if there is any, otherwise a fresh round. */
function nextRound(profileId: string, tier: number, previous?: PatternRound): PatternRound {
  const due = nextReview(profileId, 'patterns', tier, previous?.key);
  return generatePatternRound(due?.tier ?? tier, Math.random, due?.key);
}

export function PatternsApp() {
  const g = useRounds<PatternRound>({ gameId: 'patterns', teacher: patternsTeacher, next: nextRound, ask: (round) => round.spokenPrompt });
  return (
    <GameFrame
      game={g}
      prompt={g.stageCfg.showTextLabels ? g.round.spokenPrompt : ''}
      free={{ label: 'Make a train', icon: 'train', view: (props) => (g.tier < 4 ? <FreeTrain {...props} /> : <FreeCounting {...props} />) }}
      play={(props) => <Train {...props} />}
    />
  );
}

function Train({ round, helped, solved, glow, wobble, onChoose }: PlayProps<PatternRound>) {
  const gap = round.gap ?? round.sequence.length;
  const train = fullTrain(round);
  const every = period(round);
  /** As help: how far it is from the car before, or which cars make up one turn of the pattern. */
  const jump = (i: number) => {
    if (!helped || every || i === 0 || (i === gap && !solved)) return null;
    const by = Number(train[i].label) - Number(train[i - 1].label);
    return <small className="train-jump">{by > 0 ? `+${by}` : `−${-by}`}</small>;
  };
  return (
    <>
      <div className="train-track" aria-label={t('Pattern sequence')}>
        <span style={{ display: 'inline-flex', alignItems: 'center' }} aria-hidden="true">
          <KidIcon name="train" size={38} />
        </span>
        {train.map((token, i) => (
          <div
            key={i}
            className={`train-car${i !== gap ? '' : solved ? ' train-car--solved' : ' train-car--slot'}${helped && every && Math.floor(i / every) % 2 ? ' train-car--again' : ''}`}
          >
            {i === gap && !solved ? (
              <span style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--game-accent)' }}>?</span>
            ) : (
              <TokenGlyph token={token} />
            )}
            {jump(i)}
          </div>
        ))}
      </div>

      <div className="train-choices" role="group" aria-label={t('Choices')}>
        {round.choices.map((choice) => (
          <button
            key={choice.id}
            type="button"
            className={`pattern-choice-btn${wobble === choice.id ? ' is-wobble' : ''}${glow && choice.id === round.answer.id ? ' is-hint-pulse' : ''}`}
            onClick={() => onChoose(choice.id)}
            aria-label={choice.label ? t('Number {n}', { n: choice.label }) : tx(choice.shape)}
          >
            <TokenGlyph token={choice} size={56} />
          </button>
        ))}
      </div>
    </>
  );
}

const MOST_CARS = 8;

/** A train to fill with any pattern at all. */
function FreeTrain({ speech, onSay, onDone }: SideProps) {
  const [cars, setCars] = useState<readonly PatternToken[]>([]);
  return (
    <FreePlay say={t('Make your own pattern. Can someone guess what comes next?')} onDone={onDone}>
      <div className="train-track train-track--free" aria-label={t('Pattern sequence')}>
        <KidIcon name="train" size={38} />
        {cars.map((token, i) => (
          <div key={i} className="train-car">
            <TokenGlyph token={token} />
          </div>
        ))}
      </div>
      <div className="train-choices" role="group" aria-label={t('Cars to add')}>
        {PALETTE.map((token) => (
          <button
            key={token.id}
            type="button"
            className="pattern-choice-btn pattern-choice-btn--small"
            disabled={cars.length >= MOST_CARS}
            aria-label={tx(token.shape)}
            onClick={() => {
              kidSfx.step(PALETTE.indexOf(token));
              setCars([...cars, token]);
            }}
          >
            <TokenGlyph token={token} size={34} />
          </button>
        ))}
      </div>
      <div className="teach-row teach-row--center">
        <button
          type="button"
          className="tkq-btn"
          disabled={cars.length === 0}
          onClick={() => {
            const words = joinList(cars.map((c) => tx(c.shape)));
            onSay(words);
            speakCalm(words, speech);
          }}
        >
          <KidIcon name="soundOn" size={20} />
          {t('Say it')}
        </button>
        <button type="button" className="tkq-btn" disabled={cars.length === 0} onClick={() => setCars(cars.slice(0, -1))}>
          {t('Take one off')}
        </button>
      </div>
    </FreePlay>
  );
}

/** Any start and any jump, and the numbers that come of it. */
function FreeCounting({ speech, onSay, onDone }: SideProps) {
  const [start, setStart] = useState(0);
  const [step, setStep] = useState(2);
  const numbers = Array.from({ length: 6 }, (_, i) => start + i * step);
  const words = numbers.join(', ');
  useEffect(() => {
    onSay(words);
    const timer = window.setTimeout(() => speakCalm(words, speech), 500);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [words]);
  return (
    <FreePlay say={t('Change the start and the jump. What do you notice about the numbers?')} onDone={onDone}>
      <div className="train-track" aria-label={t('Pattern sequence')}>
        {numbers.map((n, i) => (
          <div key={i} className="train-car">
            <TokenGlyph token={{ id: String(i), color: '#5b8def', shape: 'square', label: String(n) }} />
          </div>
        ))}
      </div>
      <Stepper label={t('Start at {n}', { n: start })} value={start} min={0} max={50} onChange={setStart} />
      <Stepper label={t('Jump by {n}', { n: step })} value={step} min={1} max={12} onChange={setStep} />
    </FreePlay>
  );
}
