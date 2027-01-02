import { useEffect, useRef, useState } from 'react';
import { kidSfx } from '../../shared/audio';
import { GameFrame, useRounds } from '../../shared/Game';
import { t, tx } from '../../shared/i18n';
import { KidIcon, StickerSvg } from '../../shared/Icons';
import { LAST_HINT } from '../../shared/teaching';
import { createMemoryDeck, isForgottenPair, memoryMisses, type MemoryDeck } from './engine';
import { forgotten, LESSON_OPEN, memoryHint, memoryTeacher, noPair } from './teach';

/** What has happened on one board. */
const fresh = (no: number) => ({ no, open: [] as string[], matched: [] as string[], seen: [] as string[], misses: 0 });

export function MemoryApp() {
  const g = useRounds<MemoryDeck>({
    gameId: 'memory',
    teacher: memoryTeacher,
    next: (_, tier) => createMemoryDeck(tier),
    ask: () => t('Find the matching pairs!'),
    pickOne: () => false,
  });
  const { cards } = g.round;
  const [board, setBoard] = useState(() => fresh(g.no));
  const now = board.no === g.no ? board : fresh(g.no);
  const [pointAt, setPointAt] = useState<string | null>(null);
  const turnBack = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(turnBack.current), [g.no]);

  const tap = (uid: string) => {
    if (g.solved || now.open.length === 2 || now.open.includes(uid) || now.matched.includes(uid)) return;
    kidSfx.tap();
    setPointAt(null);
    g.setHint(0);
    const open = [...now.open, uid];
    if (open.length === 1) {
      g.setTip(null);
      setBoard({ ...now, open });
      return;
    }
    const [first, second] = open.map((id) => cards.find((c) => c.uid === id)!);
    if (first.pairId === second.pairId) {
      const matched = [...now.matched, ...open];
      setBoard({ ...now, open: [], matched });
      kidSfx.step(matched.length / 2);
      if (matched.length === cards.length) g.finish([], memoryMisses(now.misses, cards.length / 2));
      return;
    }
    const known = isForgottenPair(cards, new Set(now.seen), first, second);
    setBoard({ ...now, open, seen: [...now.seen, ...open], misses: now.misses + (known ? 1 : 0) });
    // Said aloud only when there was something to remember, or it would talk at every turn.
    if (known) g.sayTip(forgotten(first));
    else g.setTip(noPair(first, second));
    turnBack.current = window.setTimeout(() => setBoard((b) => ({ ...b, open: [] })), 1100);
  };

  const onHint = () => {
    if (now.open.length === 2) return;
    const open = cards.find((c) => c.uid === now.open[0]);
    const target = cards.find((c) => (open ? c.pairId === open.pairId && c !== open : !now.matched.includes(c.uid)))!;
    const step = Math.min(LAST_HINT, g.hint + 1);
    g.setHint(step);
    g.sayTip(memoryHint(g.round, step, target, open));
    setPointAt(step === LAST_HINT ? target.uid : null);
  };

  return (
    <GameFrame
      game={g}
      prompt={t('Find the matching pairs!')}
      onHint={onHint}
      play={({ round, inLesson, at = 0, solved, glow, onChoose }) =>
        inLesson ? (
          <Cards deck={round} open={solved ? [] : LESSON_OPEN[at]} matched={solved ? ['moon-a', 'moon-b'] : []} pointAt={glow ? 'moon-a' : null} onTap={onChoose} />
        ) : (
          <Cards deck={round} open={now.open} matched={now.matched} pointAt={pointAt} onTap={tap} />
        )
      }
    />
  );
}

interface CardsProps {
  deck: MemoryDeck;
  open: readonly string[];
  matched: readonly string[];
  pointAt: string | null;
  onTap: (uid: string) => void;
}

function Cards({ deck: { cards, cols }, open, matched, pointAt, onTap }: CardsProps) {
  return (
    <div
      className="memory-grid"
      style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
    >
      {cards.map((card) => {
        const isOpen = matched.includes(card.uid) || open.includes(card.uid);
        const isHinted = pointAt === card.uid;
        return (
          <button
            key={card.uid}
            type="button"
            className={`memory-card${isOpen ? ' is-open' : ''}${matched.includes(card.uid) ? ' is-matched' : ''}${isHinted ? ' is-hint-pulse' : ''}`}
            onClick={() => onTap(card.uid)}
            aria-label={isOpen ? tx(card.label) : t('Hidden card')}
          >
            {isOpen ? (
              <StickerSvg id={card.pairId} size={56} />
            ) : (
              <span className="memory-back-mark" aria-hidden="true">
                <KidIcon name="sparkle" size={28} />
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
