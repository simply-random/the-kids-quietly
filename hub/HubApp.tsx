import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { getSoundMode, kidSfx, setSoundMode, type SoundMode } from '../shared/audio';
import { AvatarSvg, KidIcon, StickerSvg } from '../shared/Icons';
import { forgetProfile, getInitialTier, resetTiersForStage, setManualTier } from '../shared/mastery';
import { ParentGate } from '../shared/ParentGate';
import { AVATARS, useProfiles, type AvatarId } from '../shared/profiles';
import { registerOfflineSW, reloadWhenRestored } from '../shared/pwa';
import { resetSession } from '../shared/session';
import {
  GAME_CATALOG,
  STAGE_LIST,
  STAGES,
  type GameCatalogEntry,
  type GameId,
  type StageId,
} from '../shared/stages';
import { useTheme, type ThemeMode } from '../shared/theme';
import { BackupSection } from './BackupSection';
import { ProgressSection } from './ProgressSection';

function GameArt({ id }: { id: GameId }) {
  switch (id) {
    case 'patterns':
      return (
        <svg viewBox="0 0 80 80" width="68" height="68" aria-hidden="true">
          <rect x="6" y="30" width="20" height="22" rx="6" fill="#e07a5f" />
          <circle cx="16" cy="56" r="5" fill="#2c2a29" />
          <rect x="30" y="30" width="20" height="22" rx="6" fill="#5b8def" />
          <circle cx="40" cy="56" r="5" fill="#2c2a29" />
          <rect x="54" y="30" width="20" height="22" rx="6" fill="#e07a5f" stroke="#2c2a29" strokeDasharray="4 3" strokeWidth="2" fillOpacity="0.25" />
          <text x="64" y="46" textAnchor="middle" fontSize="14" fontWeight="800" fill="#e07a5f">?</text>
          <circle cx="64" cy="56" r="5" fill="#2c2a29" />
        </svg>
      );
    case 'numbers':
      return (
        <svg viewBox="0 0 80 80" width="68" height="68" aria-hidden="true">
          <circle cx="24" cy="28" r="10" fill="#3d9970" />
          <circle cx="54" cy="28" r="10" fill="#3d9970" />
          <circle cx="39" cy="52" r="10" fill="#3d9970" />
          <circle cx="24" cy="24" r="3" fill="#b7ebd2" />
          <circle cx="54" cy="24" r="3" fill="#b7ebd2" />
          <circle cx="39" cy="48" r="3" fill="#b7ebd2" />
        </svg>
      );
    case 'shapes':
      return (
        <svg viewBox="0 0 80 80" width="68" height="68" aria-hidden="true">
          <polygon points="28,16 46,48 10,48" fill="#5b8def" />
          <rect x="44" y="38" width="24" height="24" rx="5" fill="#eab308" />
          <circle cx="56" cy="24" r="10" fill="#e07a5f" />
        </svg>
      );
    case 'memory':
      return (
        <svg viewBox="0 0 80 80" width="68" height="68" aria-hidden="true">
          <rect x="10" y="14" width="26" height="34" rx="7" fill="#d9779b" />
          <text x="23" y="36" textAnchor="middle" fontSize="16" fill="#fff">★</text>
          <rect x="44" y="30" width="26" height="34" rx="7" fill="#f3c6d7" stroke="#d9779b" strokeWidth="3" />
          <text x="57" y="52" textAnchor="middle" fontSize="16" fill="#d9779b">★</text>
        </svg>
      );
    case 'letters':
      return (
        <svg viewBox="0 0 80 80" width="68" height="68" aria-hidden="true">
          <rect x="8" y="24" width="32" height="32" rx="8" fill="#8a5fc4" />
          <rect x="42" y="32" width="30" height="30" rx="8" fill="#eab308" />
          <text x="24" y="48" textAnchor="middle" fontSize="22" fontWeight="800" fill="#fff">A</text>
          <text x="57" y="54" textAnchor="middle" fontSize="22" fontWeight="800" fill="#2c2a29">b</text>
        </svg>
      );
    case 'clock':
      return (
        <svg viewBox="0 0 80 80" width="68" height="68" aria-hidden="true">
          <circle cx="40" cy="40" r="28" fill="#fff" stroke="#2f8582" strokeWidth="6" />
          <path d="M40 18v5M40 57v5M18 40h5M57 40h5" stroke="#2c2a29" strokeWidth="3" strokeLinecap="round" />
          <path d="M40 40L52 47" stroke="#e07a5f" strokeWidth="6" strokeLinecap="round" />
          <path d="M40 40V25" stroke="#2c2a29" strokeWidth="4" strokeLinecap="round" />
        </svg>
      );
    case 'chinese':
      return (
        <svg viewBox="0 0 80 80" width="68" height="68" aria-hidden="true">
          <rect x="12" y="12" width="56" height="56" rx="12" fill="#c0392b" />
          {/* 中, drawn so it looks the same whatever fonts the device has */}
          <path d="M26 31h28v16H26zM40 21v39" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'sorting':
      return (
        <svg viewBox="0 0 80 80" width="68" height="68" aria-hidden="true">
          <circle cx="24" cy="25" r="11" fill="#e07a5f" />
          <rect x="45" y="14" width="22" height="22" rx="3" fill="#5b8def" />
          <circle cx="24" cy="55" r="10" fill="none" stroke="#e07a5f" strokeWidth="4" />
          <rect x="45" y="44" width="22" height="22" rx="3" fill="none" stroke="#a0672c" strokeWidth="3" strokeDasharray="5 4" />
        </svg>
      );
    case 'echo':
      return (
        <svg viewBox="0 0 80 80" width="68" height="68" aria-hidden="true">
          <rect x="10" y="20" width="12" height="44" rx="6" fill="#e07a5f" />
          <rect x="26" y="26" width="12" height="38" rx="6" fill="#eab308" />
          <rect x="42" y="32" width="12" height="32" rx="6" fill="#3d9970" />
          <rect x="58" y="38" width="12" height="26" rx="6" fill="#5b8def" />
        </svg>
      );
  }
}

export function HubApp() {
  const [theme, setTheme] = useTheme();
  const { store, active, updateActive, switchProfile, addProfile, deleteProfile } = useProfiles();
  const [soundMode, setSoundState] = useState<SoundMode>(() => getSoundMode());

  const [gateOpen, setGateOpen] = useState(false);
  const [parentOpen, setParentOpen] = useState(false);
  const [jarOpen, setJarOpen] = useState(false);
  /** The child a grown-up has asked to remove, until they confirm. */
  const [removingId, setRemovingId] = useState<string | null>(null);
  // Levels live in the mastery store, so re-render after changing one.
  const [, refreshLevels] = useState(0);

  const [newName, setNewName] = useState('');
  const [newAvatar, setNewAvatar] = useState<AvatarId>('bear');
  const [newStage, setNewStage] = useState<StageId>('early');

  const parentDialogRef = useRef<HTMLDialogElement | null>(null);
  const jarDialogRef = useRef<HTMLDialogElement | null>(null);

  useEffect(() => {
    registerOfflineSW('hub');
    reloadWhenRestored();
  }, []);

  useEffect(() => {
    const dlg = parentDialogRef.current;
    if (!dlg) return;
    if (parentOpen && !dlg.open) dlg.showModal();
    else if (!parentOpen && dlg.open) dlg.close();
  }, [parentOpen]);

  useEffect(() => {
    const dlg = jarDialogRef.current;
    if (!dlg) return;
    if (jarOpen && !dlg.open) dlg.showModal();
    else if (!jarOpen && dlg.open) dlg.close();
  }, [jarOpen]);

  const stageCfg = STAGES[active.stage];
  const avatarInfo = AVATARS.find((a) => a.id === active.avatar) ?? AVATARS[0];

  const baseUrl = import.meta.env.BASE_URL.endsWith('/')
    ? import.meta.env.BASE_URL
    : `${import.meta.env.BASE_URL}/`;
  const getHref = (game: GameCatalogEntry) =>
    import.meta.env.DEV ? `http://localhost:${game.devPort}/` : `${baseUrl}${game.id}/`;

  const visibleGames = GAME_CATALOG.filter((g) => !active.hiddenGames.includes(g.id));

  const openParentCorner = () => {
    if (stageCfg.requireParentGateForSettings) {
      setGateOpen(true);
    } else {
      setParentOpen(true);
    }
  };

  const toggleGameHidden = (gameId: GameId) => {
    const hidden = active.hiddenGames.includes(gameId)
      ? active.hiddenGames.filter((id) => id !== gameId)
      : [...active.hiddenGames, gameId];
    updateActive({ hiddenGames: hidden });
  };

  const changeStage = (stage: StageId) => {
    if (stage === active.stage) return;
    resetTiersForStage(active.id, stage);
    updateActive({ stage });
  };

  const changeLevel = (gameId: GameId, tier: number) => {
    setManualTier(active.id, gameId, tier);
    refreshLevels((n) => n + 1);
  };

  const renderTile = (game: GameCatalogEntry) => {
    const currentTier = getInitialTier(active.id, active.stage, game.id);
    const tierLabel = game.tierLabels[currentTier - 1] ?? `Level ${currentTier}`;
    return (
      <a
        key={game.id}
        href={getHref(game)}
        className="hub-tile"
        style={
          {
            '--tile-accent': game.accent,
            '--tile-soft': game.softBg,
          } as CSSProperties
        }
        aria-label={game.name}
        onClick={() => kidSfx.tap()}
      >
        <div className="hub-tile-art">
          <GameArt id={game.id} />
        </div>
        {stageCfg.showTextLabels && (
          <h2 className="hub-tile-name">
            {stageCfg.order === 2 ? game.shortName : game.name}
          </h2>
        )}
        {stageCfg.order >= 3 && <p className="hub-tile-tagline">{game.tagline}</p>}
        {stageCfg.order >= 3 && <span className="hub-tile-tier">{tierLabel}</span>}
      </a>
    );
  };

  return (
    <main className="hub-page">
      <header className="hub-header">
        <div className="hub-profile-pill">
          <span className="hub-avatar-circle" aria-hidden="true">
            <AvatarSvg id={avatarInfo.id} size={32} />
          </span>
          <div className="hub-brand-text">
            <h1>{stageCfg.showTextLabels ? 'The Kids, Quietly' : active.name}</h1>
            {stageCfg.showTextLabels && (
              <p>
                {active.name} · {stageCfg.label} ({stageCfg.ageRange})
              </p>
            )}
          </div>
        </div>

        <div className="hub-header-actions">
          <button
            type="button"
            className="hub-jar-btn"
            onClick={() => {
              kidSfx.tap();
              setJarOpen(true);
            }}
            aria-label={`Sticker jar: ${active.stickers.length} stickers`}
          >
            <KidIcon name="jar" size={22} />
            <span>{active.stickers.length}</span>
          </button>

          <button
            type="button"
            className="hub-parent-btn"
            onClick={openParentCorner}
            aria-label="Parent Corner"
          >
            <KidIcon name="lock" size={16} />
            <span>Grown-Ups</span>
          </button>
        </div>
      </header>

      <section aria-label="Games">
        <div className="hub-grid">{visibleGames.map(renderTile)}</div>
        {visibleGames.length === 0 && (
          <p className="hub-empty">All games are hidden. A grown-up can turn them back on.</p>
        )}
      </section>

      <footer className="hub-footer">© 2026 simply-random. All rights reserved.</footer>

      {/* Sticker Jar Dialog */}
      <dialog
        ref={jarDialogRef}
        className="tkq-dialog"
        onCancel={(e) => {
          e.preventDefault();
          setJarOpen(false);
        }}
        onClick={(e) => {
          if (e.target === jarDialogRef.current) setJarOpen(false);
        }}
      >
        <div className="tkq-dialog-head">
          <h2>
            <KidIcon name="jar" size={20} />
            {active.name}&rsquo;s Sticker Jar
          </h2>
          <button type="button" className="tkq-btn" onClick={() => setJarOpen(false)} aria-label="Close">
            <KidIcon name="close" size={18} />
          </button>
        </div>
        <div className="tkq-dialog-body">
          {active.stickers.length === 0 ? (
            <p style={{ margin: 0, color: 'var(--ink-muted)' }}>
              Finish a round in any game to drop a sticker into the jar.
            </p>
          ) : (
            <div className="sticker-jar-grid">
              {active.stickers.map((s, idx) => (
                <div key={`${s}-${idx}`} className="sticker-cell">
                  <StickerSvg id={s} size={36} />
                </div>
              ))}
            </div>
          )}
        </div>
      </dialog>

      {/* Parent Gate */}
      <ParentGate
        open={gateOpen}
        onClose={() => setGateOpen(false)}
        onUnlock={() => {
          setGateOpen(false);
          setParentOpen(true);
        }}
      />

      {/* Parent Corner Dialog */}
      <dialog
        ref={parentDialogRef}
        className="tkq-dialog"
        onCancel={(e) => {
          e.preventDefault();
          setParentOpen(false);
        }}
        onClick={(e) => {
          if (e.target === parentDialogRef.current) setParentOpen(false);
        }}
      >
        <div className="tkq-dialog-head">
          <h2>Parent Corner</h2>
          <button type="button" className="tkq-btn" onClick={() => setParentOpen(false)} aria-label="Close">
            <KidIcon name="close" size={18} />
          </button>
        </div>
        <div className="tkq-dialog-body">
          {/* Child profiles */}
          <div className="parent-section">
            <span className="parent-label">Child Profile</span>
            <div className="parent-pill-row">
              {store.profiles.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className={`parent-chip${p.id === active.id ? ' is-active' : ''}`}
                  onClick={() => switchProfile(p.id)}
                >
                  <AvatarSvg id={p.avatar} size={20} />
                  <span>{p.name}</span>
                </button>
              ))}
            </div>
            {store.profiles.length > 1 && removingId !== active.id && (
              <button
                type="button"
                className="tkq-btn tkq-btn--danger"
                style={{ alignSelf: 'flex-start', padding: '6px 12px', fontSize: '0.82rem' }}
                onClick={() => setRemovingId(active.id)}
              >
                Remove {active.name}
              </button>
            )}
            {removingId === active.id && store.profiles.length > 1 && (
              <div className="backup-confirm" role="alert">
                <p className="parent-note">
                  Remove {active.name}, with all their stickers and levels? This cannot be undone.
                </p>
                <div className="parent-pill-row">
                  <button
                    type="button"
                    className="tkq-btn tkq-btn--danger"
                    onClick={() => {
                      forgetProfile(active.id);
                      deleteProfile(active.id);
                      setRemovingId(null);
                    }}
                  >
                    Remove
                  </button>
                  <button type="button" className="tkq-btn" onClick={() => setRemovingId(null)}>
                    Keep
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Growth Stage */}
          <div className="parent-section">
            <span className="parent-label">Growth Stage for {active.name}</span>
            <div className="parent-pill-row">
              {STAGE_LIST.map((st) => (
                <button
                  key={st.id}
                  type="button"
                  className={`parent-chip${active.stage === st.id ? ' is-active' : ''}`}
                  onClick={() => changeStage(st.id)}
                >
                  {st.label} ({st.ageRange})
                </button>
              ))}
            </div>
            <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--ink-muted)' }}>
              {STAGES[active.stage].description}
            </p>
          </div>

          <ProgressSection profileId={active.id} name={active.name} />

          {/* Session limit ("Quietly" timer) */}
          <div className="parent-section">
            <span className="parent-label">Calm Session Limit</span>
            <div className="parent-pill-row">
              {[0, 3, 5, 8].map((lim) => (
                <button
                  key={lim}
                  type="button"
                  className={`parent-chip${active.sessionRoundLimit === lim ? ' is-active' : ''}`}
                  onClick={() => {
                    updateActive({ sessionRoundLimit: lim });
                    resetSession(active.id);
                  }}
                >
                  {lim === 0 ? 'Unlimited' : `${lim} rounds`}
                </button>
              ))}
            </div>
          </div>

          {/* Theme, Sound & Speech */}
          <div className="parent-section">
            <span className="parent-label">Look &amp; Sound</span>
            <div className="parent-pill-row">
              {(['paper', 'bedtime', 'eink', 'auto'] as ThemeMode[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  className={`parent-chip${theme === m ? ' is-active' : ''}`}
                  onClick={() => setTheme(m)}
                >
                  {m === 'paper'
                    ? 'Paper Light'
                    : m === 'bedtime'
                      ? 'Bedtime Dark'
                      : m === 'eink'
                        ? 'E-Ink / Kindle'
                        : 'Auto'}
                </button>
              ))}
            </div>
            <div className="parent-pill-row">
              {(['on', 'soft', 'off'] as SoundMode[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  className={`parent-chip${soundMode === m ? ' is-active' : ''}`}
                  onClick={() => {
                    setSoundMode(m);
                    setSoundState(m);
                    if (m !== 'off') kidSfx.tap();
                  }}
                >
                  Sound: {m}
                </button>
              ))}
              <button
                type="button"
                className={`parent-chip${active.speechEnabled ? ' is-active' : ''}`}
                onClick={() => updateActive({ speechEnabled: !active.speechEnabled })}
              >
                Spoken Cues: {active.speechEnabled ? 'On' : 'Off'}
              </button>
            </div>
          </div>

          {/* Per-Game Controls */}
          <div className="parent-section">
            <span className="parent-label">Games &amp; Current Level</span>
            {GAME_CATALOG.map((g) => {
              const isHidden = active.hiddenGames.includes(g.id);
              const tier = getInitialTier(active.id, active.stage, g.id);
              return (
                <div key={g.id} className="parent-game-row">
                  <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, fontSize: '0.9rem' }}>
                    <input
                      type="checkbox"
                      checked={!isHidden}
                      onChange={() => toggleGameHidden(g.id)}
                    />
                    {g.name}
                  </label>
                  <select
                    aria-label={`${g.name} level`}
                    value={tier}
                    onChange={(e) => changeLevel(g.id, Number(e.target.value))}
                    style={{
                      padding: '4px 8px',
                      borderRadius: 8,
                      border: '1px solid var(--border)',
                      background: 'var(--bg-elevated)',
                    }}
                  >
                    {g.tierLabels.map((lbl, idx) => (
                      <option key={lbl} value={idx + 1}>
                        T{idx + 1}: {lbl}
                      </option>
                    ))}
                  </select>
                </div>
              );
            })}
          </div>

          {/* Add another child */}
          <div className="parent-section">
            <span className="parent-label">Add Another Child</span>
            <input
              type="text"
              className="parent-input"
              placeholder="Child's name (e.g. Maya)"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
            />
            <div className="parent-pill-row">
              {AVATARS.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  className={`parent-chip${newAvatar === a.id ? ' is-active' : ''}`}
                  onClick={() => setNewAvatar(a.id)}
                  aria-label={a.label}
                >
                  <AvatarSvg id={a.id} size={24} />
                </button>
              ))}
            </div>
            <div className="parent-pill-row">
              {STAGE_LIST.map((st) => (
                <button
                  key={st.id}
                  type="button"
                  className={`parent-chip${newStage === st.id ? ' is-active' : ''}`}
                  onClick={() => setNewStage(st.id)}
                >
                  {st.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              className="tkq-btn tkq-btn--primary"
              onClick={() => {
                addProfile(newName, newAvatar, newStage);
                setNewName('');
              }}
            >
              Add Profile
            </button>
          </div>

          <BackupSection
            onRestored={(backup) => {
              if (backup.theme) setTheme(backup.theme);
              if (backup.sound) setSoundState(backup.sound);
            }}
          />
        </div>
      </dialog>
    </main>
  );
}
