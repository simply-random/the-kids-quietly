import { useRef, useState } from 'react';
import { MANDARIN, speakCalm } from '../../shared/audio';
import { GameFrame, useRounds } from '../../shared/Game';
import { t, useLang } from '../../shared/i18n';
import { KidIcon } from '../../shared/Icons';
import { nextReview } from '../../shared/mastery';
import { LAST_HINT } from '../../shared/teaching';
import { generateDrawRound, missesFrom, type DrawRound } from './engine';
import { drawTeacher, type Traced } from './teach';
import { Tracer } from './Tracer';

/** Something due to come back if there is any, otherwise a fresh round. */
function nextRound(profileId: string, tier: number, previous?: DrawRound): DrawRound {
  const due = nextReview(profileId, 'draw', tier, previous?.key);
  return generateDrawRound(due?.tier ?? tier, previous?.key, Math.random, due?.key);
}

/** The Free Drawing page is where children draw whatever they like. */
export function DrawApp() {
  const lang = useLang();
  /** Times the finger left the line, and times it came down somewhere else. */
  const slips = useRef({ all: 0, lost: 0 });
  const [demoNo, setDemoNo] = useState(0);
  const g = useRounds<DrawRound, Traced>({
    gameId: 'draw',
    teacher: drawTeacher,
    next: (...args) => {
      const round = nextRound(...args);
      slips.current = { all: 0, lost: 0 };
      setDemoNo(0);
      return round;
    },
    // A character is always read in Mandarin, whatever language the app is in.
    ask: (round) => (round.character ? [{ text: round.character.word, lang: MANDARIN }] : round.prompt),
    pickOne: () => false,
  });
  const { character } = g.round;

  const showHow = (step: number) => {
    g.helpedOut.current = true;
    g.giveHint(step);
    setDemoNo((n) => n + 1);
  };

  const onTraced = (traced: Traced) => {
    if (g.solved) return;
    if (traced === 'done') {
      const misses = missesFrom(slips.current.all);
      return g.finish([traced], misses, misses > 1);
    }
    // Wandering off is normal at any age, so it is explained once, and after that only the line blinks.
    if (slips.current.all === 0) g.sayTip(drawTeacher.mistake(g.round, traced, []));
    slips.current.all++;
    if (traced === 'lost' && ++slips.current.lost >= g.stageCfg.hintAfterMisses) {
      slips.current.lost = 0;
      showHow(Math.min(LAST_HINT, g.hint + 1));
    }
  };

  return (
    <GameFrame<DrawRound, Traced>
      game={g}
      prompt={g.stageCfg.showTextLabels || character ? g.round.prompt : ''}
      ownListen={!!character}
      onHint={() => showHow(Math.min(LAST_HINT, g.hint + 1))}
      play={({ round, inLesson, watching, solved, glow, at = 0, onChoose }) => (
        <>
          {round.character && (
            <div className="draw-word">
              <strong lang="zh-CN">{round.character.word}</strong>
              <span>
                {round.character.pinyin}
                {lang === 'en' && <small>{round.character.means}</small>}
              </span>
              {!inLesson && (
                <button type="button" className="kid-icon-btn" onClick={() => speakCalm(round.character!.word, true, MANDARIN)} aria-label={t('Listen again')}>
                  <KidIcon name="soundOn" size={24} />
                </button>
              )}
            </div>
          )}
          <Tracer
            round={round}
            solved={solved}
            watching={watching}
            demoNo={inLesson ? (watching ? at : glow ? 1 : 0) : demoNo}
            onTraced={inLesson ? onChoose : onTraced}
          />
        </>
      )}
    />
  );
}
