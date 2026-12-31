import { useCallback, useEffect, useState } from 'react';
import { kidSfx, speakCalm } from '../../shared/audio';
import { KidShell } from '../../shared/KidShell';
import { getInitialTier, recordRoundCompletion, setManualTier } from '../../shared/mastery';
import { awardSticker, useProfiles } from '../../shared/profiles';
import { incrementSessionRound } from '../../shared/session';
import { STAGES } from '../../shared/stages';
import {
  generateShapesRound,
  isMatchingShadow,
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
        <path d="M42 10 A22 22 0 1 0 42 54 A16 16 0 1 1 42 10 Z" fill={fill} />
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

export function ShapesApp() {
  const { active } = useProfiles();
  const stageCfg = STAGES[active.stage];

  const [tier, setTier] = useState<number>(() =>
    getInitialTier(active.id, active.stage, 'shapes', active.tierOverrides.shapes),
  );
  const [round, setRound] = useState<ShapesRound>(() => generateShapesRound(tier));
  const [selectedPiece, setSelectedPiece] = useState<ShapeKind | null>(null);
  const [matched, setMatched] = useState<ShapeKind[]>([]);
  const [misses, setMisses] = useState(0);
  const [wobbleShadow, setWobbleShadow] = useState<ShapeKind | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [sticker, setSticker] = useState<string | null>(null);
  const [sessionTick, setSessionTick] = useState(0);

  const startFresh = useCallback(
    (nextTier: number) => {
      const next = generateShapesRound(nextTier);
      setRound(next);
      setSelectedPiece(next.pieces[0]?.id ?? null);
      setMatched([]);
      setMisses(0);
      setWobbleShadow(null);
      setShowHint(false);
      setSticker(null);
      speakCalm(next.spokenPrompt, active.speechEnabled);
    },
    [active.speechEnabled],
  );

  useEffect(() => {
    setSelectedPiece(round.pieces[0]?.id ?? null);
    speakCalm(round.spokenPrompt, active.speechEnabled);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleShadowTap = (shadowId: ShapeKind) => {
    if (matched.includes(shadowId) || !selectedPiece) return;

    if (isMatchingShadow(selectedPiece, shadowId)) {
      const nextMatched = [...matched, shadowId];
      setMatched(nextMatched);
      setShowHint(false);
      kidSfx.step(nextMatched.length - 1);

      const remaining = round.pieces.find((p) => !nextMatched.includes(p.id));
      setSelectedPiece(remaining?.id ?? null);

      if (nextMatched.length === round.shadows.length) {
        kidSfx.celebrate();
        const earned = awardSticker(active.id);
        setSticker(earned);
        incrementSessionRound(active.id);
        setSessionTick((t) => t + 1);
        const res = recordRoundCompletion(active.id, active.stage, 'shapes', misses);
        setTier(res.next.tier);
        window.setTimeout(() => startFresh(res.next.tier), 1250);
      }
    } else {
      kidSfx.gentleNudge();
      const nextMisses = misses + 1;
      setMisses(nextMisses);
      setWobbleShadow(shadowId);
      if (nextMisses >= stageCfg.hintAfterMisses) {
        setShowHint(true);
      }
      window.setTimeout(() => setWobbleShadow(null), 360);
    }
  };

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
      celebrationSticker={sticker}
      sessionTick={sessionTick}
    >
      <div className="shapes-board">
        {/* Shadows */}
        <div className="shapes-row" role="group" aria-label="Shadows">
          {round.shadows.map((sh) => {
            const isDone = matched.includes(sh.id);
            const isHinted = showHint && selectedPiece === sh.id;
            const isWobbling = wobbleShadow === sh.id;
            return (
              <button
                key={sh.id}
                type="button"
                className={`shape-slot${isDone ? ' shape-slot--matched' : ''}${isWobbling ? ' is-wobble' : ''}${isHinted ? ' is-hint-pulse' : ''}`}
                onClick={() => handleShadowTap(sh.id)}
                aria-label={`${sh.label} shadow`}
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

        {/* Pieces */}
        <div className="shapes-row" role="group" aria-label="Shapes to place">
          {round.pieces.map((p) => {
            const isDone = matched.includes(p.id);
            const isSelected = selectedPiece === p.id;
            return (
              <button
                key={p.id}
                type="button"
                className={`shape-piece${isSelected ? ' shape-piece--selected' : ''}${isDone ? ' shape-piece--done' : ''}`}
                onClick={() => {
                  kidSfx.tap();
                  setSelectedPiece(p.id);
                }}
                aria-label={p.label}
                aria-pressed={isSelected}
              >
                <ShapeSvg kind={p.id} fill={p.color} rotation={p.pieceRotation} />
              </button>
            );
          })}
        </div>
      </div>
    </KidShell>
  );
}
