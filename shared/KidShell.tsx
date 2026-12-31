import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { getSoundMode, kidSfx, setQuiet, setSoundMode, speakCalm, type SoundMode } from './audio';
import { pickIdea } from './endings';
import { KidIcon, StickerSvg } from './Icons';
import { ParentGate } from './ParentGate';
import { useProfiles } from './profiles';
import { registerOfflineSW, reloadWhenRestored } from './pwa';
import { isSessionLimitReached, loadSession, resetSession } from './session';
import { getGameMeta, STAGES, type GameId } from './stages';
import { useTheme } from './theme';

interface KidShellProps {
  gameId: GameId;
  tier: number;
  onTierChange?: (nextTier: number) => void;
  onRestart: () => void;
  onHint?: () => void;
  /** Spoken instruction, repeatable from the top bar by children who cannot read yet. */
  spokenPrompt?: string;
  celebrationSticker?: string | null;
  /** Changes when a round is finished, so the round dots refresh. */
  sessionTick?: number;
  children: ReactNode;
}

export function KidShell({
  gameId,
  tier,
  onTierChange,
  onRestart,
  onHint,
  spokenPrompt,
  celebrationSticker,
  children,
}: KidShellProps) {
  useTheme();
  const { active } = useProfiles();
  const stageCfg = STAGES[active.stage];
  const meta = getGameMeta(gameId);

  const [soundMode, setSoundState] = useState<SoundMode>(() => getSoundMode());
  const [gateOpen, setGateOpen] = useState(false);
  const [idea] = useState(() => pickIdea(active.stage));

  useEffect(() => {
    registerOfflineSW('game');
    reloadWhenRestored();
    if (typeof document !== 'undefined') {
      document.title = `${meta.name} — The Kids, Quietly`;
    }
  }, [meta.name]);

  const sessionState = loadSession(active.id);
  const limit = active.sessionRoundLimit;
  const limitReached = isSessionLimitReached(active.id, limit);

  useEffect(() => {
    if (limitReached) kidSfx.windDown();
    // The next round is already queued behind this screen: keep it from talking over it.
    setQuiet(limitReached);
  }, [limitReached]);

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
          {stageCfg.order === 1 && spokenPrompt && active.speechEnabled && soundMode !== 'off' && (
            <button
              type="button"
              className="kid-icon-btn"
              onClick={() => speakCalm(spokenPrompt, true)}
              aria-label="Listen again"
              title="Listen again"
            >
              <KidIcon name="soundOn" size={24} />
            </button>
          )}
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
          {([-1, 1] as const).map((step) => (
            <button
              key={step}
              type="button"
              className="kid-tier-step"
              style={{ order: step }}
              aria-label={step < 0 ? 'Easier level' : 'Harder level'}
              disabled={tier + step < 1 || tier + step > meta.maxTier}
              onClick={() => {
                kidSfx.tap();
                onTierChange(tier + step);
              }}
            >
              {step < 0 ? '‹' : '›'}
            </button>
          ))}
          <span className="kid-tier-label" aria-live="polite">
            {meta.tierLabels[tier - 1]}
            <small>
              Level {tier} of {meta.maxTier}
            </small>
          </span>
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
            <p className="kid-winddown-idea">
              <strong>Something to try next</strong>
              {idea}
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
          setGateOpen(false);
        }}
      />
    </div>
  );
}
