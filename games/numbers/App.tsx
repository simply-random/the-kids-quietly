import { GameFrame, useRounds } from '../../shared/Game';
import { t } from '../../shared/i18n';
import { nextReview } from '../../shared/mastery';
import { Bowl, TreatSvg } from './Bowl';
import { generateNumbersRound, type NumbersRound } from './engine';
import { FreeNumbers } from './FreeNumbers';
import { isLong, QuizView } from './QuizView';
import { numbersTeacher } from './teach';

/** Something due to come back if there is any, otherwise a fresh round. */
function nextRound(profileId: string, tier: number, previous?: NumbersRound): NumbersRound {
  const due = nextReview(profileId, 'numbers', tier, previous?.key);
  return generateNumbersRound(due?.tier ?? tier, Math.random, due?.key);
}

export function NumbersApp() {
  const g = useRounds<NumbersRound>({
    gameId: 'numbers',
    teacher: numbersTeacher,
    next: nextRound,
    ask: (round) => round.spokenPrompt,
    pickOne: (round) => round.mode === 'quiz',
  });
  const { quiz, spokenPrompt } = g.round;
  return (
    <GameFrame
      game={g}
      prompt={quiz ? (isLong(quiz) ? t('Take your time.') : quiz.prompt) : spokenPrompt}
      free={{ label: 'Play with numbers', icon: 'sparkle', view: (props) => <FreeNumbers {...props} /> }}
      play={(props) =>
        props.round.quiz ? (
          <QuizView {...props} quiz={props.round.quiz} treat={<TreatSvg kind={props.round.treatKind} size={24} />} />
        ) : (
          <Bowl {...props} speech={g.active.speechEnabled} />
        )
      }
    />
  );
}
