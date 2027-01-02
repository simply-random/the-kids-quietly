import type { ReactNode } from 'react';
import type { PlayProps } from '../../shared/Game';
import { t, type TextKey } from '../../shared/i18n';
import type { NumbersRound } from './engine';
import type { Quiz } from './quiz';

export function Dots({ count, crossed = 0, pale = 0 }: { count: number; crossed?: number; pale?: number }) {
  return (
    <span className="quiz-dots" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => {
        const cls = i >= count - crossed ? ' is-crossed' : i >= count - pale ? ' is-pale' : '';
        return <span key={i} className={`quiz-dot${cls}`} />;
      })}
    </span>
  );
}

export function FractionBar({ value }: { value: string }) {
  const [n, d] = value.split('/').map(Number);
  return (
    <span className="quiz-bar" aria-hidden="true">
      {Array.from({ length: d }, (_, i) => (
        <span key={i} className={i < n ? 'is-on' : ''} />
      ))}
    </span>
  );
}

/** A square for each hundred, a rod for each ten and a cube for each one, all to the same scale. */
export function Hundreds({ value }: { value: number }) {
  const cell = 7;
  const grid = (cols: number, rows: number, key: number) => (
    <svg key={key} width={cols * cell + 2} height={rows * cell + 2} viewBox={`-1 -1 ${cols * cell + 2} ${rows * cell + 2}`}>
      <rect width={cols * cell} height={rows * cell} fill="var(--game-accent)" stroke="var(--ink)" strokeWidth="2" />
      <path
        d={`${Array.from({ length: cols - 1 }, (_, i) => `M${(i + 1) * cell} 1V${rows * cell - 1}`).join('')}${Array.from({ length: rows - 1 }, (_, i) => `M1 ${(i + 1) * cell}H${cols * cell - 1}`).join('')}`}
        stroke="var(--bg-elevated)"
        strokeWidth="1"
        fill="none"
      />
    </svg>
  );
  const some = (count: number, cols: number, rows: number) => Array.from({ length: count }, (_, i) => grid(cols, rows, i));
  return (
    <span className="quiz-hundreds" aria-hidden="true">
      <span>{some(Math.floor(value / 100), 10, 10)}</span>
      {value % 100 > 0 && (
        <span>
          {some(Math.floor(value / 10) % 10, 1, 10)}
          <span className="quiz-ones">{some(value % 10, 1, 1)}</span>
        </span>
      )}
    </span>
  );
}

const PLACES: readonly (readonly [worth: number, name: TextKey])[] = [[100, 'hundreds'], [10, 'tens'], [1, 'ones']];

/** Digits in columns, the way a sum is set out on paper. */
function Places({ values, op }: { values: readonly number[]; op?: '+' | '-' }) {
  // Two-digit sums have no use for a third column.
  const places = values.every((v) => v < 100) && op ? PLACES.slice(1) : PLACES;
  return (
    <table className="quiz-places" aria-hidden="true">
      <thead>
        <tr>
          <td />
          {places.map(([worth, name]) => (
            <th key={worth}>{t(name)}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {values.map((value, i) => (
          <tr key={i}>
            <td>{i > 0 && (op === '-' ? '−' : op)}</td>
            {places.map(([worth]) => (
              <td key={worth}>{value >= worth ? Math.floor(value / worth) % 10 : ''}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** A rod for each ten and a cube for each one. */
export function Blocks({ value }: { value: number }) {
  const cubes = (count: number) => Array.from({ length: count }, (_, i) => <span key={i} />);
  return (
    <span className="quiz-blocks" aria-hidden="true">
      {Array.from({ length: Math.floor(value / 10) }, (_, i) => (
        <span key={i} className="quiz-rod">
          {cubes(10)}
        </span>
      ))}
      <span className="quiz-cubes">{cubes(value % 10)}</span>
    </span>
  );
}

export function Rows({ rows, cols }: { rows: number; cols: number }) {
  return (
    <span className="quiz-rows" aria-hidden="true">
      {Array.from({ length: rows }, (_, r) => (
        <span key={r}>
          {Array.from({ length: cols }, (_, c) => (
            <span key={c} className="quiz-dot" />
          ))}
        </span>
      ))}
    </span>
  );
}

function Written({ text }: { text: string }) {
  const [top, bottom] = text.split('/');
  if (!bottom) return <>{text}</>;
  return (
    <span className="quiz-fraction">
      <span>{top}</span>
      <span>{bottom}</span>
    </span>
  );
}

const isHelp = (picture: NonNullable<Quiz['picture']>): boolean =>
  // Dots for a sum only appear as help, so children try it in their heads first.
  picture.kind === 'sum' || picture.kind === 'places' || ('asHelp' in picture && !!picture.asHelp);

function Picture({ picture }: { picture: NonNullable<Quiz['picture']> }) {
  switch (picture.kind) {
    case 'fraction':
      return <FractionBar value={picture.value} />;
    case 'places':
      return <Places values={picture.values} op={picture.op} />;
    case 'blocks':
      return picture.value < 100 ? <Blocks value={picture.value} /> : <Hundreds value={picture.value} />;
    case 'rows':
      return <Rows rows={picture.rows} cols={picture.cols} />;
    default:
      return picture.op === '+' ? <Dots count={picture.a + picture.b} pale={picture.b} /> : <Dots count={picture.a} crossed={picture.b} />;
  }
}

interface QuizViewProps extends Omit<PlayProps<NumbersRound>, 'round'> {
  quiz: Quiz;
  treat: ReactNode;
}

/** Numbers that are only in the question stay on the card, where they can be read again while working it out. */
export const isLong = (quiz: Quiz): boolean => !quiz.question && /\d/.test(quiz.prompt);

export function QuizView({ quiz, treat, solved, helped, glow, wobble, onChoose }: QuizViewProps) {
  const { picture, question, prompt } = quiz;
  return (
    <>
      {(question || picture || isLong(quiz)) && (
        <div className="numbers-card">
          {isLong(quiz) && <p className={`quiz-prompt${prompt.length > 40 ? ' quiz-prompt--story' : ''}`}>{prompt}</p>}
          {question && (
            <div className={`quiz-question${question.length > 10 ? ' quiz-question--long' : ''}`}>
              <Written text={question} />
            </div>
          )}
          {/* Help is always in the layout, so the choices do not move when it appears. */}
          {picture && (
            <div className="quiz-picture" style={{ visibility: isHelp(picture) && !helped ? 'hidden' : 'visible' }}>
              <Picture picture={picture} />
            </div>
          )}
        </div>
      )}
      <div className={`quiz-choices${quiz.groups ? ' quiz-choices--groups' : ''}`} role="group" aria-label={t('Choices')}>
        {quiz.choices.map((choice) => {
          const right = choice === quiz.answer;
          return (
            <button
              key={choice}
              type="button"
              className={`quiz-choice${solved && right ? ' is-right' : ''}${wobble === choice ? ' is-wobble' : ''}${glow && right && !solved ? ' is-hint-pulse' : ''}`}
              onClick={() => onChoose(choice)}
              aria-label={quiz.groups ? t('Group of {n}', { n: choice }) : choice}
            >
              {quiz.groups ? (
                Array.from({ length: Number(choice) }, (_, i) => <span key={i}>{treat}</span>)
              ) : (
                <>
                  <Written text={choice} />
                  {choice.includes('/') && helped && <FractionBar value={choice} />}
                </>
              )}
            </button>
          );
        })}
      </div>
    </>
  );
}
