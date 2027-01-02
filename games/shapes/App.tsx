import { useEffect, useRef, useState } from 'react';
import { kidSfx } from '../../shared/audio';
import { FreePlay, GameFrame, useRounds, type PlayProps, type SideProps } from '../../shared/Game';
import { t, tx } from '../../shared/i18n';
import { KidIcon } from '../../shared/Icons';
import { CHIRAL_BLOCKS, generateShapesRound, isSameTurn, type Cells, type MirrorChoice, type ShapeKind, type ShapesRound } from './engine';
import { layOn, shadowOf, shapesHint, shapesTeacher } from './teach';

function ShapeSvg({
  kind,
  fill,
  rotation = 0,
}: {
  kind: ShapeKind;
  fill: string;
  rotation?: number;
}) {
  return (
    <svg
      viewBox="0 0 64 64"
      width="62"
      height="62"
      aria-hidden="true"
      style={{ transform: `rotate(${rotation}deg)`, transition: 'transform 0.25s ease' }}
    >
      {kind === 'house' && (
        <path d="M32 8 L56 28 H48 V54 H16 V28 H8 Z" fill={fill} />
      )}
      {kind === 'tree' && (
        <g fill={fill}>
          <polygon points="32,6 52,32 42,32 54,48 10,48 22,32 12,32" />
          <rect x="27" y="48" width="10" height="10" rx="2" />
        </g>
      )}
      {kind === 'star' && (
        <polygon
          points="32,6 39,23 58,23 43,34 49,53 32,42 15,53 21,34 6,23 25,23"
          fill={fill}
        />
      )}
      {kind === 'rocket' && (
        <path d="M32 6 C42 16 44 30 44 44 L52 52 H40 L32 58 L24 52 H12 L20 44 C20 30 22 16 32 6 Z" fill={fill} />
      )}
      {kind === 'fish' && (
        <path d="M8 32 C16 16 36 16 46 28 L56 18 V46 L46 36 C36 48 16 48 8 32 Z" fill={fill} />
      )}
      {kind === 'moon' && (
        <path d="M43 9 A23 23 0 1 0 43 55 A29 29 0 0 1 43 9 Z" fill={fill} />
      )}
      {kind === 'heart' && (
        <path d="M32 54 C14 42 8 30 8 22 A12 12 0 0 1 32 18 A12 12 0 0 1 56 22 C56 30 50 42 32 54 Z" fill={fill} />
      )}
      {kind === 'hexagon' && (
        <polygon points="32,6 54,19 54,45 32,58 10,45 10,19" fill={fill} />
      )}
    </svg>
  );
}

function BlockSvg({ cells, fill, size = 72 }: { cells: Cells; fill: string; size?: number }) {
  const cols = Math.max(...cells.map((c) => c[0])) + 1;
  const rows = Math.max(...cells.map((c) => c[1])) + 1;
  const left = (4 - cols) / 2;
  const top = (4 - rows) / 2;
  return (
    <svg viewBox="-0.1 -0.1 4.2 4.2" width={size} height={size} aria-hidden="true">
      {cells.map(([x, y]) => (
        <rect
          key={`${x}-${y}`}
          x={left + x}
          y={top + y}
          width="1"
          height="1"
          rx="0.12"
          fill={fill}
          stroke="var(--bg-elevated)"
          strokeWidth="0.08"
        />
      ))}
    </svg>
  );
}

const startTurns = (round: ShapesRound) =>
  Object.fromEntries(round.pieces.map((p) => [p.id, p.pieceRotation])) as Partial<Record<ShapeKind, number>>;

export function ShapesApp() {
  /** The piece the child is holding, which is the one a hint is about. */
  const held = useRef<ShapeKind | null>(null);
  const g = useRounds<ShapesRound>({
    gameId: 'shapes',
    teacher: { ...shapesTeacher, hint: (round, step, used) => shapesHint(round, step, used, held.current) },
    next: (_, tier) => generateShapesRound(tier),
    ask: (round) => round.spokenPrompt,
    pickOne: () => false,
  });
  return (
    <GameFrame
      game={g}
      prompt={g.stageCfg.showTextLabels ? g.round.spokenPrompt : ''}
      free={{ label: 'Turn and flip', icon: 'turn', view: (props) => <FreeBlocks {...props} /> }}
      play={(props) => (
        <Board
          {...props}
          onHold={(piece) => {
            if (props.inLesson) return;
            held.current = piece;
            // Help for the last piece does not help with this one.
            if (g.hint) {
              g.setHint(0);
              g.setTip(null);
            }
          }}
        />
      )}
    />
  );
}

function Board({ round, solved, glow, wobble, used, watching, at, onChoose, onHold }: PlayProps<ShapesRound> & { onHold: (piece: ShapeKind | null) => void }) {
  const [turns, setTurns] = useState(() => startTurns(round));
  const [chosen, setChosen] = useState<ShapeKind | null>(null);
  /** The puzzle on screen, which stays for a moment after it is solved. */
  const [puzzleAt, setPuzzleAt] = useState(0);
  const mirrored = round.mode === 'mirror';

  useEffect(() => {
    if (!mirrored || used.length === puzzleAt || used.length >= round.puzzles.length) return;
    const timer = window.setTimeout(() => setPuzzleAt(used.length), 750);
    return () => window.clearTimeout(timer);
  }, [mirrored, used.length, puzzleAt, round]);

  const matched: ShapeKind[] = mirrored ? [] : watching ? round.pieces.slice(0, solved ? undefined : (at ?? 0)).map((p) => p.id) : used.map(shadowOf);
  // The next piece is picked up by itself, unless the child would rather do another one.
  const selected = (chosen && !matched.includes(chosen) ? chosen : round.pieces.find((p) => !matched.includes(p.id))?.id) ?? null;
  const shadow = round.shadows.find((s) => s.id === selected);
  const turnOf = (id: ShapeKind) => (watching && matched.includes(id) ? round.shadows.find((s) => s.id === id)!.shadowRotation : (turns[id] ?? 0));
  const fits = !!selected && !!shadow && isSameTurn(turnOf(selected), shadow.shadowRotation);

  useEffect(() => {
    onHold(selected);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected]);

  const turnSelected = () => {
    if (!selected || watching) return;
    kidSfx.tap();
    setTurns({ ...turns, [selected]: (turns[selected] ?? 0) + 90 });
  };
  const tapPiece = (id: ShapeKind) => {
    if (solved || watching) return;
    if (round.mode === 'turn' && selected === id) return turnSelected();
    kidSfx.tap();
    setChosen(id);
  };
  const tapShadow = (id: ShapeKind) => {
    if (!selected || matched.includes(id)) return;
    // Only its own shadow shows which way it should point.
    onChoose(layOn(selected, id, fits), id);
  };

  const puzzleIndex = puzzleAt;
  const puzzle = round.puzzles[puzzleIndex];
  const puzzleDone = solved || used.length > puzzleIndex;
  const chooseMirror = (choice: MirrorChoice) => {
    if (!puzzleDone) onChoose(choice.id);
  };
  const rowClass = `shapes-row${round.shadows.length > 4 ? ' shapes-row--two' : ''}`;

  return (
    <>
      {puzzle ? (
        <div className="shapes-board">
          <div className="shapes-steps" aria-label={t('Puzzle {n} of {total}', { n: puzzleIndex + 1, total: round.puzzles.length })}>
            {round.puzzles.map((_, i) => (
              <span
                key={i}
                className={`shapes-step${i < puzzleIndex || (i === puzzleIndex && puzzleDone) ? ' is-done' : ''}`}
              />
            ))}
          </div>
          <div className="mirror-target" role="img" aria-label={t('Shape to find')}>
            <BlockSvg cells={puzzle.target} fill="var(--ink-muted)" size={104} />
          </div>
          <div className="shapes-row shapes-row--choices" role="group" aria-label={t('Choices')}>
            {puzzle.choices.map((choice, i) => {
              const isRight = puzzleDone && choice.correct;
              const isHinted = glow && choice.correct;
              return (
                <button
                  key={`${puzzleIndex}-${choice.id}`}
                  type="button"
                  className={`shape-piece${isRight ? ' shape-slot--matched' : ''}${wobble === choice.id ? ' is-wobble' : ''}${isHinted ? ' is-hint-pulse' : ''}`}
                  onClick={() => chooseMirror(choice)}
                  aria-label={t('Choice {n}', { n: i + 1 })}
                >
                  <BlockSvg cells={choice.cells} fill={puzzle.color} />
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="shapes-board">
          <div className={rowClass} role="group" aria-label={t('Shadows')}>
            {round.shadows.map((sh) => {
              const isDone = matched.includes(sh.id);
              const isHinted = glow && selected === sh.id && fits;
              return (
                <button
                  key={sh.id}
                  type="button"
                  className={`shape-slot${isDone ? ' shape-slot--matched' : ''}${wobble === sh.id ? ' is-wobble' : ''}${isHinted ? ' is-hint-pulse' : ''}`}
                  onClick={() => tapShadow(sh.id)}
                  aria-label={t('{shape} shadow', { shape: tx(sh.label) })}
                >
                  <ShapeSvg
                    kind={sh.id}
                    fill={isDone ? sh.color : 'var(--ink-muted)'}
                    rotation={sh.shadowRotation}
                  />
                </button>
              );
            })}
          </div>

          <div className={rowClass} role="group" aria-label={t('Shapes to place')}>
            {round.pieces.map((p) => {
              const isDone = matched.includes(p.id);
              const isSelected = selected === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  className={`shape-piece${isSelected ? ' shape-piece--selected' : ''}${isDone ? ' shape-piece--done' : ''}`}
                  onClick={() => tapPiece(p.id)}
                  aria-label={tx(p.label)}
                  aria-pressed={isSelected}
                >
                  <ShapeSvg kind={p.id} fill={p.color} rotation={turnOf(p.id)} />
                </button>
              );
            })}
          </div>

          {round.mode === 'turn' && (
            <button
              type="button"
              className={`shapes-turn-btn${glow && selected && !fits ? ' is-hint-pulse' : ''}`}
              onClick={turnSelected}
              disabled={!selected || solved}
              aria-label={t('Turn the shape')}
            >
              <KidIcon name="turn" size={34} />
            </button>
          )}
        </div>
      )}
    </>
  );
}

/** A block shape to turn and flip, beside the one it started as. */
function FreeBlocks({ onDone }: SideProps) {
  const [which, setWhich] = useState(0);
  const [turned, setTurned] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const cells = CHIRAL_BLOCKS[which];
  const fresh = turned % 360 === 0 && !flipped;
  return (
    <FreePlay say={t('Turn it and flip it. When does it look like the gray one again?')} onDone={onDone}>
      <div className="shapes-row">
        <div className="mirror-target">
          <BlockSvg cells={cells} fill="var(--ink-muted)" size={104} />
        </div>
        <div className={`mirror-target${fresh ? ' shape-slot--matched' : ''}`}>
          <div style={{ lineHeight: 0, transform: `scaleX(${flipped ? -1 : 1}) rotate(${turned}deg)`, transition: 'transform 0.3s ease' }}>
            <BlockSvg cells={cells} fill="#5b8def" size={104} />
          </div>
        </div>
      </div>
      <p className="teach-big">{fresh ? t('The same!') : flipped ? t('Flipped') : t('Turned')}</p>
      <div className="teach-row teach-row--center">
        <button
          type="button"
          className="tkq-btn"
          onClick={() => {
            kidSfx.tap();
            // Seen in the mirror, a turn goes the other way.
            setTurned(turned + (flipped ? -90 : 90));
          }}
        >
          <KidIcon name="turn" size={20} />
          {t('Turn')}
        </button>
        <button
          type="button"
          className="tkq-btn"
          onClick={() => {
            kidSfx.tap();
            setFlipped(!flipped);
          }}
        >
          {t('Flip')}
        </button>
        <button
          type="button"
          className="tkq-btn"
          onClick={() => {
            kidSfx.tap();
            setWhich((which + 1) % CHIRAL_BLOCKS.length);
            setTurned(0);
            setFlipped(false);
          }}
        >
          {t('Another shape')}
        </button>
      </div>
    </FreePlay>
  );
}
