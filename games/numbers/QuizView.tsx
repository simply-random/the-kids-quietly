import type { ReactNode } from 'react';
import { t } from '../../shared/i18n';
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
  if (picture?.kind === 'blocks') return picture.asHelp && !helped ? null : <Blocks value={picture.value} />;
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
          <div className="quiz-question">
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
