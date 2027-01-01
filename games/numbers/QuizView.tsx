import type { ReactNode } from 'react';
import { t, type TextKey } from '../../shared/i18n';
import type { Quiz } from './quiz';

function Dots({ count, crossed = 0, pale = 0 }: { count: number; crossed?: number; pale?: number }) {
  return (
    <span className="quiz-dots" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => {
        const cls = i >= count - crossed ? ' is-crossed' : i >= count - pale ? ' is-pale' : '';
        return <span key={i} className={`quiz-dot${cls}`} />;
      })}
    </span>
  );
}

function FractionBar({ value }: { value: string }) {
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
function Hundreds({ value }: { value: number }) {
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
  return (
    <table className="quiz-places" aria-hidden="true">
      <thead>
        <tr>
          <td />
          {PLACES.map(([worth, name]) => (
            <th key={worth}>{t(name)}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {values.map((value, i) => (
          <tr key={i}>
            <td>{i > 0 && (op === '-' ? '−' : op)}</td>
            {PLACES.map(([worth]) => (
              <td key={worth}>{value >= worth ? Math.floor(value / worth) % 10 : ''}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** A rod for each ten and a cube for each one. */
function Blocks({ value }: { value: number }) {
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

function Picture({ quiz, helped }: { quiz: Quiz; helped: boolean }) {
  const { picture } = quiz;
  if (picture?.kind === 'fraction') return <FractionBar value={picture.value} />;
  if (picture?.kind === 'places') return helped ? <Places values={picture.values} op={picture.op} /> : null;
  if (picture?.kind === 'blocks') {
    if (picture.asHelp && !helped) return null;
    return picture.value < 100 ? <Blocks value={picture.value} /> : <Hundreds value={picture.value} />;
  }
  if (picture?.kind === 'rows') {
    if (picture.asHelp && !helped) return null;
    return (
      <span className="quiz-rows" aria-hidden="true">
        {Array.from({ length: picture.rows }, (_, r) => (
          <span key={r}>
            {Array.from({ length: picture.cols }, (_, c) => (
              <span key={c} className="quiz-dot" />
            ))}
          </span>
        ))}
      </span>
    );
  }
  // Dots for a sum only appear as help, so children try it in their heads first.
  if (picture?.kind === 'sum' && helped) {
    return picture.op === '+' ? (
      <Dots count={picture.a + picture.b} pale={picture.b} />
    ) : (
      <Dots count={picture.a} crossed={picture.b} />
    );
  }
  return null;
}

interface QuizViewProps {
  quiz: Quiz;
  treat: ReactNode;
  solved: boolean;
  showHint: boolean;
  wobble: string | null;
  onChoose: (choice: string) => void;
}

export function QuizView({ quiz, treat, solved, showHint, wobble, onChoose }: QuizViewProps) {
  return (
    <>
      <div className="numbers-card">
        <p className={`quiz-prompt${quiz.prompt.length > 40 ? ' quiz-prompt--story' : ''}`}>{quiz.prompt}</p>
        {quiz.question && (
          <div className={`quiz-question${quiz.question.length > 10 ? ' quiz-question--long' : ''}`}>
            <Written text={quiz.question} />
          </div>
        )}
        <Picture quiz={quiz} helped={showHint || solved} />
      </div>
      <div className={`quiz-choices${quiz.groups ? ' quiz-choices--groups' : ''}`} role="group" aria-label={t('Choices')}>
        {quiz.choices.map((choice) => {
          const right = choice === quiz.answer;
          return (
            <button
              key={choice}
              type="button"
              className={`quiz-choice${solved && right ? ' is-right' : ''}${wobble === choice ? ' is-wobble' : ''}${showHint && right && !solved ? ' is-hint-pulse' : ''}`}
              onClick={() => onChoose(choice)}
              aria-label={quiz.groups ? t('Group of {n}', { n: choice }) : choice}
            >
              {quiz.groups ? (
                Array.from({ length: Number(choice) }, (_, i) => <span key={i}>{treat}</span>)
              ) : (
                <>
                  <Written text={choice} />
                  {choice.includes('/') && (showHint || solved) && <FractionBar value={choice} />}
                </>
              )}
            </button>
          );
        })}
      </div>
    </>
  );
}
