import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { getSoundMode, kidSfx, setQuiet, setSoundMode, speakCalm, type SoundMode, type Speech } from './audio';
import { CalmEnding, TimeLeft, useCalmSession } from './CalmEnding';
import { t, tx, useLang } from './i18n';
import { KidIcon, StickerSvg } from './Icons';
import { ALL_LEVELS_HASH, practiceTier } from './practice';
import { useProfiles } from './profiles';
import { registerOfflineSW, reloadWhenRestored } from './pwa';
import { loadSession } from './session';
import { getGameMeta, STAGES, type GameId } from './stages';
import { useTheme } from './theme';

interface KidShellProps {
  gameId: GameId;
  tier: number;
  onTierChange?: (nextTier: number) => void;
  onRestart: () => void;
  onHint?: () => void;
  /** The hint teaches instead of giving the answer away, so the youngest get the button too. */
  hintTeaches?: boolean;
  /** Spoken instruction, repeatable from the top bar by children who cannot read yet. */
  spokenPrompt?: Speech;
  celebrationSticker?: string | null;
  /** Changes when a round is finished, so the round dots refresh. */
  sessionTick?: number;
  children: ReactNode;
}

export const SOUND_LABELS = { on: 'Sound: on', soft: 'Sound: soft', off: 'Sound: off' } as const;

/** The home page, from a game's own page. */
export const getHubHref = (): string =>
  import.meta.env.BASE_URL === '/' && import.meta.env.DEV ? 'http://localhost:5290/' : '../';

export function SoundButton({ mode, onChange }: { mode: SoundMode; onChange: (next: SoundMode) => void }) {
  return (
    <button
      type="button"
      className="kid-icon-btn"
      onClick={() => {
        const next: SoundMode = mode === 'on' ? 'soft' : mode === 'soft' ? 'off' : 'on';
        setSoundMode(next);
        onChange(next);
        if (next !== 'off') kidSfx.tap();
      }}
      aria-label={t(SOUND_LABELS[mode])}
      title={t(SOUND_LABELS[mode])}
    >
      <KidIcon name={mode === 'off' ? 'soundOff' : mode === 'soft' ? 'soundSoft' : 'soundOn'} size={24} />
    </button>
  );
}

export function KidShell({
  gameId,
  tier,
  onTierChange,
  onRestart,
  onHint,
  hintTeaches,
  spokenPrompt,
  celebrationSticker,
  children,
}: KidShellProps) {
  useTheme();
  useLang();
  const { active } = useProfiles();
  const stageCfg = STAGES[active.stage];
  const meta = getGameMeta(gameId);

  const [soundMode, setSoundState] = useState<SoundMode>(() => getSoundMode());

  useEffect(() => {
    registerOfflineSW('game');
    reloadWhenRestored();
    if (typeof document !== 'undefined') {
      document.title = `${tx(meta.name)} — The Kids, Quietly`;
    }
  }, [meta.name]);

  const sessionState = loadSession(active.id);
  const limit = active.sessionMinutes > 0 ? 0 : active.sessionRoundLimit;
  const { over, restart } = useCalmSession(active);

  useEffect(() => {
    // The next round is already queued behind this screen: keep it from talking over it.
    setQuiet(over);
  }, [over]);

  const practicing = practiceTier(gameId) !== null;
  // Younger children go to the ordinary home page: All levels is behind the grown-up check for them.
  const hubHref = getHubHref() + (practicing && !stageCfg.requireParentGateForSettings ? ALL_LEVELS_HASH : '');

  return (
    <div className={gameId === 'draw' || gameId === 'clock' ? 'kid-shell' : 'kid-shell kid-shell--fits'} style={{ '--game-accent': meta.accent } as CSSProperties}>
      <header className="kid-topbar">
        <div className="kid-topbar-left">
          <a href={hubHref} className="kid-icon-btn" aria-label={t('Home page')} title={t('Home page')}>
            <KidIcon name="home" size={26} />
          </a>
          {stageCfg.showTextLabels && (
            <div className="kid-title-group">
              <h1 className="kid-title">{tx(meta.name)}</h1>
            </div>
          )}
        </div>

        <div className="kid-topbar-right">
          {stageCfg.order === 1 && spokenPrompt && active.speechEnabled && soundMode !== 'off' && (
            <button
              type="button"
              className="kid-icon-btn"
              onClick={() => speakCalm(spokenPrompt, true)}
              aria-label={t('Listen again')}
              title={t('Listen again')}
            >
              <KidIcon name="soundOn" size={24} />
            </button>
          )}
          {(stageCfg.showHintButton || hintTeaches) && onHint && (
            <button
              type="button"
              className="kid-icon-btn"
              onClick={() => {
                kidSfx.tap();
                onHint();
              }}
              aria-label={t('Hint')}
              title={t('Hint')}
            >
              <KidIcon name="hint" size={24} />
            </button>
          )}

          {stageCfg.order >= 2 && <SoundButton mode={soundMode} onChange={setSoundState} />}

          <button
            type="button"
            className="kid-icon-btn kid-icon-btn--accent"
            onClick={() => {
              kidSfx.tap();
              onRestart();
            }}
            aria-label={t('New round')}
            title={t('New round')}
          >
            <KidIcon name="replay" size={24} />
          </button>
        </div>
      </header>

      {stageCfg.showTierPicker && onTierChange && (
        <div className="kid-tier-bar" role="group" aria-label={t('Challenge level')}>
          {([-1, 1] as const).map((step) => (
            <button
              key={step}
              type="button"
              className="kid-tier-step"
              style={{ order: step }}
              aria-label={step < 0 ? t('Easier level') : t('Harder level')}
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
            {tx(meta.tierLabels[tier - 1])}
            <small>{t('Level {n} of {total}', { n: tier, total: meta.maxTier })}</small>
          </span>
        </div>
      )}

      {practicing && (
        <p className="kid-practice-note">
          {stageCfg.showTierPicker
            ? t('Just trying this level')
            : t('Just trying: {level}', { level: tx(meta.tierLabels[tier - 1]) })}
        </p>
      )}

      <TimeLeft child={active} />
      {limit > 0 && (
        <div className="kid-session-dots" aria-label={t('{n} of {total} rounds', { n: sessionState.roundsPlayed, total: limit })}>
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
            <span>{stageCfg.showTextLabels ? t('Nice work!') : <KidIcon name="sparkle" size={22} />}</span>
          </div>
        )}
        {children}
      </main>

      {over && <CalmEnding child={active} hubHref={hubHref} onRestart={restart} />}
    </div>
  );
}
