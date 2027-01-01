import { useCallback, useEffect, useRef, useState } from 'react';
import { kidSfx, speakCalm } from '../../shared/audio';
import { t, tx } from '../../shared/i18n';
import { KidIcon } from '../../shared/Icons';
import { KidShell } from '../../shared/KidShell';
import { getInitialTier, recordRoundCompletion, setManualTier } from '../../shared/mastery';
import { awardSticker, useProfiles } from '../../shared/profiles';
import { incrementSessionRound } from '../../shared/session';
import { STAGES } from '../../shared/stages';
import {
  generateShapesRound,
  isMatchingShadow,
  isSameTurn,
  type Cells,
  type MirrorChoice,
  type ShapeKind,
  type ShapesRound,
} from './engine';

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
  const { active } = useProfiles();
  const stageCfg = STAGES[active.stage];

  const [tier, setTier] = useState<number>(() =>
    getInitialTier(active.id, active.stage, 'shapes'),
  );
  const [round, setRound] = useState<ShapesRound>(() => generateShapesRound(tier));
  const [selectedPiece, setSelectedPiece] = useState<ShapeKind | null>(() => round.pieces[0]?.id ?? null);
  const [turns, setTurns] = useState(() => startTurns(round));
  const [matched, setMatched] = useState<ShapeKind[]>([]);
  const [puzzleIndex, setPuzzleIndex] = useState(0);
  const [puzzleSolved, setPuzzleSolved] = useState(false);
  const [misses, setMisses] = useState(0);
  const [wobbleId, setWobbleId] = useState<string | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [sticker, setSticker] = useState<string | null>(null);
  const [sessionTick, setSessionTick] = useState(0);
  const nextTimer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(nextTimer.current), []);

  const startFresh = useCallback(
    (nextTier: number) => {
      window.clearTimeout(nextTimer.current);
      const next = generateShapesRound(nextTier);
      setRound(next);
      setSelectedPiece(next.pieces[0]?.id ?? null);
      setTurns(startTurns(next));
      setMatched([]);
      setPuzzleIndex(0);
      setPuzzleSolved(false);
      setMisses(0);
      setWobbleId(null);
      setShowHint(false);
      setSticker(null);
      speakCalm(next.spokenPrompt, active.speechEnabled);
    },
    [active.speechEnabled],
  );

  useEffect(() => {
    speakCalm(round.spokenPrompt, active.speechEnabled);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const completeRound = () => {
    kidSfx.celebrate();
    setSticker(awardSticker(active.id));
    incrementSessionRound(active.id);
    setSessionTick((n) => n + 1);
    const res = recordRoundCompletion(active.id, active.stage, 'shapes', misses);
    setTier(res.next.tier);
    nextTimer.current = window.setTimeout(() => startFresh(res.next.tier), 1250);
  };

  const recordMiss = (id: string) => {
    kidSfx.gentleNudge();
    const nextMisses = misses + 1;
    setMisses(nextMisses);
    setWobbleId(id);
    if (nextMisses >= stageCfg.hintAfterMisses) setShowHint(true);
    window.setTimeout(() => setWobbleId(null), 360);
  };

  const turnSelected = () => {
    if (!selectedPiece) return;
    kidSfx.tap();
    setTurns((t) => ({ ...t, [selectedPiece]: (t[selectedPiece] ?? 0) + 90 }));
  };

  const handlePieceTap = (id: ShapeKind) => {
    if (round.mode === 'turn' && selectedPiece === id) {
      turnSelected();
      return;
    }
    kidSfx.tap();
    setSelectedPiece(id);
  };

  const selectedShadow = round.shadows.find((s) => s.id === selectedPiece);
  const selectedFits =
    !!selectedPiece && !!selectedShadow && isSameTurn(turns[selectedPiece] ?? 0, selectedShadow.shadowRotation);

  const handleShadowTap = (shadowId: ShapeKind) => {
    if (matched.includes(shadowId) || !selectedPiece) return;
    if (!isMatchingShadow(selectedPiece, shadowId) || !selectedFits) {
      recordMiss(shadowId);
      return;
    }
    const nextMatched = [...matched, shadowId];
    setMatched(nextMatched);
    setShowHint(false);
    kidSfx.step(nextMatched.length - 1);
    setSelectedPiece(round.pieces.find((p) => !nextMatched.includes(p.id))?.id ?? null);
    if (nextMatched.length === round.shadows.length) completeRound();
  };

  const puzzle = round.puzzles[puzzleIndex];

  const handleMirrorChoice = (choice: MirrorChoice) => {
    if (puzzleSolved) return;
    if (!choice.correct) {
      recordMiss(choice.id);
      return;
    }
    setPuzzleSolved(true);
    setShowHint(false);
    if (puzzleIndex + 1 >= round.puzzles.length) {
      completeRound();
      return;
    }
    kidSfx.step(puzzleIndex);
    nextTimer.current = window.setTimeout(() => {
      setPuzzleIndex((i) => i + 1);
      setPuzzleSolved(false);
    }, 750);
  };

  const rowClass = `shapes-row${round.shadows.length > 4 ? ' shapes-row--two' : ''}`;

  return (
    <KidShell
      gameId="shapes"
      tier={tier}
      onTierChange={(nextTier) => {
        setTier(nextTier);
        setManualTier(active.id, 'shapes', nextTier);
        startFresh(nextTier);
      }}
      onRestart={() => startFresh(tier)}
      onHint={() => setShowHint(true)}
      spokenPrompt={round.spokenPrompt}
      celebrationSticker={sticker}
      sessionTick={sessionTick}
    >
      {stageCfg.showTextLabels && <p className="kid-prompt">{round.spokenPrompt}</p>}

      {puzzle ? (
        <div className="shapes-board">
          <div className="shapes-steps" aria-label={t('Puzzle {n} of {total}', { n: puzzleIndex + 1, total: round.puzzles.length })}>
            {round.puzzles.map((_, i) => (
              <span
                key={i}
                className={`shapes-step${i < puzzleIndex || (i === puzzleIndex && puzzleSolved) ? ' is-done' : ''}`}
              />
            ))}
          </div>
          <div className="mirror-target" role="img" aria-label={t('Shape to find')}>
            <BlockSvg cells={puzzle.target} fill="var(--ink-muted)" size={104} />
          </div>
          <div className="shapes-row shapes-row--choices" role="group" aria-label={t('Choices')}>
            {puzzle.choices.map((choice, i) => {
              const isRight = puzzleSolved && choice.correct;
              const isHinted = showHint && choice.correct;
              return (
                <button
                  key={`${puzzleIndex}-${choice.id}`}
                  type="button"
                  className={`shape-piece${isRight ? ' shape-slot--matched' : ''}${wobbleId === choice.id ? ' is-wobble' : ''}${isHinted ? ' is-hint-pulse' : ''}`}
                  onClick={() => handleMirrorChoice(choice)}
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
              const isHinted = showHint && selectedPiece === sh.id && selectedFits;
              return (
                <button
                  key={sh.id}
                  type="button"
                  className={`shape-slot${isDone ? ' shape-slot--matched' : ''}${wobbleId === sh.id ? ' is-wobble' : ''}${isHinted ? ' is-hint-pulse' : ''}`}
                  onClick={() => handleShadowTap(sh.id)}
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
              const isSelected = selectedPiece === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  className={`shape-piece${isSelected ? ' shape-piece--selected' : ''}${isDone ? ' shape-piece--done' : ''}`}
                  onClick={() => handlePieceTap(p.id)}
                  aria-label={tx(p.label)}
                  aria-pressed={isSelected}
                >
                  <ShapeSvg kind={p.id} fill={p.color} rotation={turns[p.id] ?? p.pieceRotation} />
                </button>
              );
            })}
          </div>

          {round.mode === 'turn' && (
            <button
              type="button"
              className={`shapes-turn-btn${showHint && selectedPiece && !selectedFits ? ' is-hint-pulse' : ''}`}
              onClick={turnSelected}
              disabled={!selectedPiece}
              aria-label={t('Turn the shape')}
            >
              <KidIcon name="turn" size={34} />
            </button>
          )}
        </div>
      )}
    </KidShell>
  );
}
