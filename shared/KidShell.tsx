import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { getSoundMode, kidSfx, setSoundMode, type SoundMode } from './audio';
import { KidIcon, StickerSvg } from './Icons';
import { ParentGate } from './ParentGate';
import { useProfiles } from './profiles';
import { registerOfflineSW } from './pwa';
import { isSessionLimitReached, loadSession, resetSession } from './session';
import { getGameMeta, STAGES, type GameId } from './stages';
import { useTheme } from './theme';

interface KidShellProps {
  gameId: GameId;
  tier: number;
  onTierChange?: (nextTier: number) => void;
  onRestart: () => void;
  onHint?: () => void;
  celebrationSticker?: string | null;
  sessionTick?: number;
  children: ReactNode;
}

export function KidShell({
  gameId,
  tier,
  onTierChange,
  onRestart,
  onHint,
  celebrationSticker,
  sessionTick = 0,
  children,
}: KidShellProps) {
  useTheme();
  const { active } = useProfiles();
  const stageCfg = STAGES[active.stage];
  const meta = getGameMeta(gameId);

  const [soundMode, setSoundState] = useState<SoundMode>(() => getSoundMode());
  const [gateOpen, setGateOpen] = useState(false);
  const [windDownDismissed, setWindDownDismissed] = useState(false);

  useEffect(() => {
    registerOfflineSW('game');
    if (typeof document !== 'undefined') {
      document.title = `${meta.name} — The Kids, Quietly`;
    }
  }, [meta.name]);

  const sessionState = loadSession(active.id);
  const limit = active.sessionRoundLimit;
  const limitReached = !windDownDismissed && isSessionLimitReached(active.id, limit);

  useEffect(() => {
    if (limitReached) {
      kidSfx.windDown();
    }
  }, [limitReached, sessionTick]);

  const isSubpath = import.meta.env.BASE_URL !== '/';
  const hubHref = isSubpath ? '../' : import.meta.env.DEV ? 'http://localhost:5290/' : '../';

  const cycleSound = () => {
    const next: SoundMode = soundMode === 'on' ? 'soft' : soundMode === 'soft' ? 'off' : 'on';
    setSoundMode(next);
    setSoundState(next);
    if (next !== 'off') kidSfx.tap();
  };

  const soundIconName = soundMode === 'off' ? 'soundOff' : soundMode === 'soft' ? 'soundSoft' : 'soundOn';

  return (
    <div className="kid-shell" style={{ '--game-accent': meta.accent } as CSSProperties}>
      <header className="kid-topbar">
        <div className="kid-topbar-left">
          <a href={hubHref} className="kid-icon-btn" aria-label="Home" title="Home">
            <KidIcon name="home" size={26} />
          </a>
          {stageCfg.showTextLabels && (
            <div className="kid-title-group">
              <h1 className="kid-title">{meta.name}</h1>
            </div>
          )}
        </div>

        <div className="kid-topbar-right">
          {stageCfg.showHintButton && onHint && (
            <button
              type="button"
              className="kid-icon-btn"
              onClick={() => {
                kidSfx.tap();
                onHint();
              }}
              aria-label="Hint"
              title="Hint"
            >
              <KidIcon name="hint" size={24} />
            </button>
          )}

          {stageCfg.order >= 2 && (
            <button
              type="button"
              className="kid-icon-btn"
              onClick={cycleSound}
              aria-label={`Sound: ${soundMode}`}
              title={`Sound: ${soundMode}`}
            >
              <KidIcon name={soundIconName} size={24} />
            </button>
          )}

          <button
            type="button"
            className="kid-icon-btn kid-icon-btn--accent"
            onClick={() => {
              kidSfx.tap();
              onRestart();
            }}
            aria-label="New round"
            title="New round"
          >
            <KidIcon name="replay" size={24} />
          </button>
        </div>
      </header>

      {stageCfg.showTierPicker && onTierChange && (
        <div className="kid-tier-bar" role="group" aria-label="Challenge level">
          {meta.tierLabels.map((label, idx) => {
            const tNum = idx + 1;
            return (
              <button
                key={label}
                type="button"
                className={`kid-tier-pill${tier === tNum ? ' is-active' : ''}`}
                aria-pressed={tier === tNum}
                onClick={() => {
                  kidSfx.tap();
                  onTierChange(tNum);
                }}
              >
                {label}
              </button>
            );
          })}
        </div>
      )}

      {limit > 0 && (
        <div className="kid-session-dots" aria-label={`${sessionState.roundsPlayed} of ${limit} rounds`}>
          {Array.from({ length: limit }, (_, i) => (
            <span
              key={i}
              className={`kid-session-dot${i < sessionState.roundsPlayed ? ' is-filled' : ''}`}
            />
          ))}
        </div>
      )}

      <main className="kid-stage-main">
        {celebrationSticker && (
          <div className="kid-celebrate-banner" role="status" aria-live="polite">
            <StickerSvg id={celebrationSticker} size={34} />
            <span>{stageCfg.showTextLabels ? 'Nice work!' : <KidIcon name="sparkle" size={22} />}</span>
          </div>
        )}
        {children}
      </main>

      {limitReached && (
        <div className="kid-winddown" role="dialog" aria-modal="true" aria-label="All done for now">
          <div className="kid-winddown-card">
            <KidIcon name="moon" size={60} />
            <h2>All done for now</h2>
            <p>
              {active.name} played {limit} calm {limit === 1 ? 'round' : 'rounds'}. Time for a little break.
            </p>
            <a href={hubHref} className="tkq-btn tkq-btn--primary" style={{ width: '100%', textDecoration: 'none' }}>
              Back to Home
            </a>
            <button
              type="button"
              className="tkq-btn"
              style={{ width: '100%' }}
              onClick={() => setGateOpen(true)}
            >
              Grown-up: Add more rounds
            </button>
          </div>
        </div>
      )}

      <ParentGate
        open={gateOpen}
        onClose={() => setGateOpen(false)}
        onUnlock={() => {
          resetSession(active.id);
          setWindDownDismissed(true);
          setGateOpen(false);
        }}
      />
    </div>
  );
}
