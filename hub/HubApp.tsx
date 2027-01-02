import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { getSoundMode, kidSfx, setSoundMode, useMandarinVoiceMissing, type SoundMode } from '../shared/audio';
import { CalmEnding, TimeLeft, useSessionAtHome } from '../shared/CalmEnding';
import { closeDialog, openDialog } from '../shared/dialog';
import { forgetDrawings } from '../shared/drawings';
import { LANGUAGES, setLang, t, tx, useLang } from '../shared/i18n';
import { AvatarSvg, KidIcon, StickerSvg } from '../shared/Icons';
import { forgetProfile, getInitialTier, resetTiersForStage, setManualTier } from '../shared/mastery';
import { ALL_LEVELS_HASH } from '../shared/practice';
import { ParentGate } from '../shared/ParentGate';
import { SOUND_LABELS } from '../shared/KidShell';
import { AVATARS, childName, useProfiles, type AvatarId, type ChildProfile } from '../shared/profiles';
import { registerOfflineSW, reloadWhenRestored } from '../shared/pwa';
import { resetSession } from '../shared/session';
import {
  GAME_CATALOG,
  STAGE_LIST,
  STAGES,
  FREE_DRAWING,
  PAGE_IDS,
  TALK_BOARD,
  TOPICS,
  type GameCatalogEntry,
  type GameId,
  type PageId,
  type StageId,
} from '../shared/stages';
import { useTheme, type ThemeMode } from '../shared/theme';
import { BackupSection } from './BackupSection';
import { HelpTipsSection } from './HelpTipsSection';
import { LevelsPage } from './LevelsPage';
import { MoneyTipsSection } from './MoneyTipsSection';
import { ProgressSection } from './ProgressSection';
import { StandardsSection } from './StandardsSection';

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
    case 'measure':
      return (
        <svg viewBox="0 0 80 80" width="68" height="68" aria-hidden="true">
          <circle cx="30" cy="27" r="16" fill="#c98a5a" stroke="#2c2a29" strokeWidth="2.5" />
          <circle cx="53" cy="29" r="13" fill="#d5d8dc" stroke="#2c2a29" strokeWidth="2.5" />
          <rect x="8" y="48" width="64" height="20" rx="4" fill="#f2c84b" stroke="#2c2a29" strokeWidth="2.5" />
          <path d="M18 48v9M29 48v6M40 48v9M51 48v6M62 48v9" stroke="#2c2a29" strokeWidth="2.5" />
        </svg>
      );
    case 'shop':
      return (
        <svg viewBox="0 0 80 80" width="68" height="68" aria-hidden="true">
          <path d="M16 34V68H64V34" fill="#f7e3c5" stroke="#2c2a29" strokeWidth="2.5" />
          <path d="M14 12H66L72 32H8z" fill="#e07a5f" stroke="#2c2a29" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M29 12L25 32H40V12zM53 12H66L72 32H56z" fill="#fff" stroke="#2c2a29" strokeWidth="2" strokeLinejoin="round" />
          <circle cx="40" cy="50" r="11" fill="#f2c84b" stroke="#2c2a29" strokeWidth="2.5" />
          <path d="M40 43l2 4.5 5 .6-3.7 3.3 1 4.8-4.3-2.4-4.3 2.4 1-4.8-3.7-3.3 5-.6z" fill="#fff3c4" stroke="#2c2a29" strokeWidth="1.2" strokeLinejoin="round" />
        </svg>
      );
    case 'draw':
      return (
        <svg viewBox="0 0 80 80" width="68" height="68" aria-hidden="true">
          <path d="M10 60C22 20 34 76 50 40" fill="none" stroke="#c2571a" strokeWidth="7" strokeLinecap="round" />
          <path d="M50 40C54 31 60 25 70 22" fill="none" stroke="#c2571a" strokeWidth="5" strokeLinecap="round" strokeDasharray="1 9" />
          <path d="M50 40L53 27L67 8L76 15L62 34z" fill="#f2c84b" stroke="#2c2a29" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M50 40L53 27L62 34z" fill="#f7e3c5" stroke="#2c2a29" strokeWidth="2.5" strokeLinejoin="round" />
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
    case 'talk':
      return (
        <svg viewBox="0 0 80 80" width="68" height="68" aria-hidden="true">
          <path d="M18 12h44a8 8 0 0 1 8 8v28a8 8 0 0 1-8 8H38L24 69V56h-6a8 8 0 0 1-8-8V20a8 8 0 0 1 8-8z" fill="#4f7f3a" />
          <circle cx="40" cy="34" r="16" fill="#f6d77a" />
          <path d="M34 30v2M46 30v2M32 38c4 6 12 6 16 0" fill="none" stroke="#2c2a29" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case 'story':
      return (
        <svg viewBox="0 0 80 80" width="68" height="68" aria-hidden="true">
          <path d="M40 22C30 14 18 13 8 16V62C18 59 30 60 40 68C50 60 62 59 72 62V16C62 13 50 14 40 22Z" fill="#fff" stroke="#9c4668" strokeWidth="5" strokeLinejoin="round" />
          <path d="M40 22V67" stroke="#9c4668" strokeWidth="3" />
          <circle cx="24" cy="31" r="6" fill="#eab308" />
          <path d="M14 51C20 40 27 42 33 52Z" fill="#3d9970" />
          <path d="M47 33C53 30 59 29 65 30M47 42C53 39 59 38 65 39M47 51C51 49 55 48 59 48" fill="none" stroke="#2c2a29" strokeWidth="3" strokeLinecap="round" />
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

const clearHash = () => history.replaceState(null, '', window.location.pathname + window.location.search);

export function HubApp() {
  const [theme, setTheme] = useTheme();
  const lang = useLang();
  const voiceMissing = useMandarinVoiceMissing();
  const { store, active, updateActive, switchProfile, addProfile, deleteProfile } = useProfiles();
  const { over, restart } = useSessionAtHome(active);
  const [soundMode, setSoundState] = useState<SoundMode>(() => getSoundMode());

  /** What the grown-up check will open. */
  const [gateFor, setGateFor] = useState<'parent' | 'levels' | null>(null);
  const needsGate = STAGES[active.stage].requireParentGateForSettings;
  const [levelsOpen, setLevelsOpen] = useState(() => !needsGate && window.location.hash === ALL_LEVELS_HASH);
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
    if (parentOpen && !dlg.open) openDialog(dlg);
    else if (!parentOpen && dlg.open) closeDialog(dlg);
  }, [parentOpen]);

  useEffect(() => {
    const dlg = jarDialogRef.current;
    if (!dlg) return;
    if (jarOpen && !dlg.open) openDialog(dlg);
    else if (!jarOpen && dlg.open) closeDialog(dlg);
  }, [jarOpen]);

  // The browser's Back closes All levels. Neither Forward nor the address gets past the grown-up check.
  useEffect(() => {
    const sync = () => {
      const asked = window.location.hash === ALL_LEVELS_HASH;
      if (asked && needsGate) clearHash();
      setLevelsOpen(asked && !needsGate);
    };
    if (needsGate && !levelsOpen && window.location.hash === ALL_LEVELS_HASH) clearHash();
    window.addEventListener('popstate', sync);
    return () => window.removeEventListener('popstate', sync);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [needsGate]);

  const openLevels = () => {
    history.pushState(null, '', ALL_LEVELS_HASH);
    setLevelsOpen(true);
  };

  const stageCfg = STAGES[active.stage];
  const avatarInfo = AVATARS.find((a) => a.id === active.avatar) ?? AVATARS[0];

  const baseUrl = import.meta.env.BASE_URL.endsWith('/')
    ? import.meta.env.BASE_URL
    : `${import.meta.env.BASE_URL}/`;
  const getHref = (game: { id: string; devPort: number }) =>
    import.meta.env.DEV ? `http://localhost:${game.devPort}/` : `${baseUrl}${game.id}/`;

  const visibleGames = GAME_CATALOG.filter((g) => !active.hiddenGames.includes(g.id));

  const openParentCorner = () => {
    if (needsGate) {
      setGateFor('parent');
    } else {
      setParentOpen(true);
    }
  };

  const toggleGameHidden = (gameId: PageId) => {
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
    const tierLabel = tx(game.tierLabels[currentTier - 1]);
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
        onClick={() => kidSfx.tap()}
      >
        <div className="hub-tile-art">
          <GameArt id={game.id} />
        </div>
        <h3 className="hub-tile-name">{tx(stageCfg.order <= 2 ? game.shortName : game.name)}</h3>
        <p className="hub-tile-intro">{tx(game.intro)}</p>
        {stageCfg.order >= 3 && <span className="hub-tile-tier">{tierLabel}</span>}
      </a>
    );
  };

  const limitChip = (label: string, chosen: boolean, limit: Partial<ChildProfile>) => (
    <button
      key={label}
      type="button"
      className={`parent-chip${chosen ? ' is-active' : ''}`}
      aria-pressed={chosen}
      onClick={() => {
        updateActive(limit);
        resetSession(active.id);
      }}
    >
      {label}
    </button>
  );

  /** Neither of these is a game: they have no level. */
  const freeDrawingTile = (
    <a
      href={getHref(FREE_DRAWING)}
      className="hub-tile"
      style={{ '--tile-accent': FREE_DRAWING.accent, '--tile-soft': FREE_DRAWING.softBg } as CSSProperties}
      onClick={() => kidSfx.tap()}
    >
      <div className="hub-tile-art">
        <svg viewBox="0 0 80 80" width="68" height="68" aria-hidden="true">
          <rect x="10" y="12" width="60" height="56" rx="6" fill="#fff" stroke="#2c2a29" strokeWidth="2.5" />
          <circle cx="55" cy="27" r="7" fill="#eab308" />
          <path d="M18 58C26 40 32 40 38 50S52 60 62 44" fill="none" stroke="#3d9970" strokeWidth="6" strokeLinecap="round" />
          <path d="M20 30C26 20 30 36 38 24" fill="none" stroke="#3f7be0" strokeWidth="5" strokeLinecap="round" />
        </svg>
      </div>
      <h3 className="hub-tile-name">{t('Free Drawing')}</h3>
      <p className="hub-tile-intro">{t('Draw anything you like')}</p>
    </a>
  );

  const talkBoardTile = (
    <a
      href={getHref(TALK_BOARD)}
      className="hub-tile"
      style={{ '--tile-accent': TALK_BOARD.accent, '--tile-soft': TALK_BOARD.softBg } as CSSProperties}
      onClick={() => kidSfx.tap()}
    >
      <div className="hub-tile-art">
        <svg viewBox="0 0 80 80" width="68" height="68" aria-hidden="true">
          <rect x="10" y="14" width="60" height="52" rx="10" fill="#2f6f9f" />
          <rect x="17" y="21" width="20" height="17" rx="4" fill="#f6d77a" />
          <rect x="43" y="21" width="20" height="17" rx="4" fill="#9fd3a8" />
          <rect x="17" y="43" width="20" height="17" rx="4" fill="#f3b5a5" />
          <rect x="43" y="43" width="20" height="17" rx="4" fill="#ffffff" />
        </svg>
      </div>
      <h3 className="hub-tile-name">{t('Talking Board')}</h3>
      <p className="hub-tile-intro">{t('Tap pictures to say something')}</p>
    </a>
  );

  if (levelsOpen && !over) {
    return (
      <LevelsPage
        child={active}
        games={visibleGames}
        getHref={getHref}
        art={(id) => <GameArt id={id} />}
        onClose={() => {
          clearHash();
          setLevelsOpen(false);
          window.scrollTo(0, 0);
        }}
      />
    );
  }

  return (
    <main className="hub-page">
      <header className="hub-header">
        <div className="hub-profile-pill">
          <span className="hub-avatar-circle" aria-hidden="true">
            <AvatarSvg id={avatarInfo.id} size={32} />
          </span>
          <div className="hub-brand-text">
            <h1>{stageCfg.showTextLabels ? 'The Kids, Quietly' : childName(active)}</h1>
            {stageCfg.showTextLabels && (
              <p>
                {childName(active)} · {tx(stageCfg.label)} ({stageCfg.ageRange})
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
            aria-label={t('Sticker jar: {n} stickers', { n: active.stickers.length })}
          >
            <KidIcon name="jar" size={22} />
            <span>{active.stickers.length}</span>
          </button>

          <button
            type="button"
            className="hub-parent-btn"
            onClick={openParentCorner}
            aria-label={t('Parent Corner')}
          >
            <KidIcon name="lock" size={16} />
            <span>{t('Grown-Ups')}</span>
          </button>
        </div>
      </header>

      {over ? <CalmEnding child={active} onRestart={restart} /> : <TimeLeft child={active} />}
      {active.hiddenGames.length >= PAGE_IDS.length && (
        <p className="hub-empty">{t('All games are hidden. A grown-up can turn them back on.')}</p>
      )}
      {TOPICS.map((topic) => {
        const games = over ? [] : visibleGames.filter((g) => g.topic === topic.id);
        // Talking Board is for saying things, so it never closes. Free Drawing has no rounds, only time.
        const open = (id: PageId) => !over || id === TALK_BOARD.id || active.sessionMinutes === 0;
        const page = [TALK_BOARD, FREE_DRAWING].find(
          (p) => p.topic === topic.id && open(p.id) && !active.hiddenGames.includes(p.id),
        );
        const extra = page && (page.id === TALK_BOARD.id ? talkBoardTile : freeDrawingTile);
        if (games.length === 0 && !extra) return null;
        return (
          <section key={topic.id} className="hub-topic" aria-labelledby={`topic-${topic.id}`}>
            <h2 id={`topic-${topic.id}`}>{tx(topic.name)}</h2>
            <div className="hub-grid">
              {games.map(renderTile)}
              {extra}
            </div>
          </section>
        );
      })}

      {!over && (
        <button
          type="button"
          className="hub-parent-btn hub-levels-btn"
          onClick={() => {
            kidSfx.tap();
            if (needsGate) setGateFor('levels');
            else openLevels();
          }}
        >
          {needsGate && <KidIcon name="lock" size={16} />}
          {t('All Levels')}
        </button>
      )}

      <footer className="hub-footer">© 2027 The Kids, Quietly. All rights reserved.</footer>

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
            {t('{name}’s Sticker Jar', { name: childName(active) })}
          </h2>
          <button type="button" className="tkq-btn" onClick={() => setJarOpen(false)} aria-label={t('Close')}>
            <KidIcon name="close" size={18} />
          </button>
        </div>
        <div className="tkq-dialog-body">
          {active.stickers.length === 0 ? (
            <p style={{ margin: 0, color: 'var(--ink-muted)' }}>
              {t('Finish a round in any game to drop a sticker into the jar.')}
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
        open={gateFor !== null}
        onClose={() => setGateFor(null)}
        onUnlock={() => {
          setGateFor(null);
          if (gateFor === 'levels') openLevels();
          else setParentOpen(true);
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
          <h2>{t('Parent Corner')}</h2>
          <button type="button" className="tkq-btn" onClick={() => setParentOpen(false)} aria-label={t('Close')}>
            <KidIcon name="close" size={18} />
          </button>
        </div>
        <div className="tkq-dialog-body">
          {/* Named in every language, so it can be found from any of them */}
          <div className="parent-section">
            <span className="parent-label">Language · 语言</span>
            <div className="parent-pill-row">
              {LANGUAGES.map((l) => (
                <button
                  key={l.id}
                  type="button"
                  lang={l.tag}
                  className={`parent-chip${lang === l.id ? ' is-active' : ''}`}
                  onClick={() => setLang(l.id)}
                >
                  {l.name}
                </button>
              ))}
            </div>
            {lang === 'zh' && voiceMissing && (
              <p className="parent-note">
                {t('This device has no Chinese voice, so the games will not speak. You can add Chinese (Mandarin) under text-to-speech in the device’s settings.')}
              </p>
            )}
          </div>

          {/* Child profiles */}
          <div className="parent-section">
            <span className="parent-label">{t('Child Profile')}</span>
            <div className="parent-pill-row">
              {store.profiles.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className={`parent-chip${p.id === active.id ? ' is-active' : ''}`}
                  onClick={() => switchProfile(p.id)}
                >
                  <AvatarSvg id={p.avatar} size={20} />
                  <span>{childName(p)}</span>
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
                {t('Remove {name}', { name: childName(active) })}
              </button>
            )}
            {removingId === active.id && store.profiles.length > 1 && (
              <div className="backup-confirm" role="alert">
                <p className="parent-note">
                  {t('Remove {name}, with all their stickers and levels? This cannot be undone.', {
                    name: childName(active),
                  })}
                </p>
                <div className="parent-pill-row">
                  <button
                    type="button"
                    className="tkq-btn tkq-btn--danger"
                    onClick={() => {
                      forgetProfile(active.id);
                      forgetDrawings(active.id);
                      deleteProfile(active.id);
                      setRemovingId(null);
                    }}
                  >
                    {t('Remove')}
                  </button>
                  <button type="button" className="tkq-btn" onClick={() => setRemovingId(null)}>
                    {t('Keep')}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Growth Stage */}
          <div className="parent-section">
            <span className="parent-label">{t('Growth Stage for {name}', { name: childName(active) })}</span>
            <div className="parent-pill-row">
              {STAGE_LIST.map((st) => (
                <button
                  key={st.id}
                  type="button"
                  className={`parent-chip${active.stage === st.id ? ' is-active' : ''}`}
                  onClick={() => changeStage(st.id)}
                >
                  {tx(st.label)} ({st.ageRange})
                </button>
              ))}
            </div>
            <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--ink-muted)' }}>
              {tx(STAGES[active.stage].description)}
            </p>
          </div>

          <ProgressSection profileId={active.id} stage={active.stage} name={childName(active)} />

          <HelpTipsSection child={active} />

          <StandardsSection stage={active.stage} />

          <MoneyTipsSection stage={active.stage} />

          {/* Session limit ("Quietly" timer) */}
          <div className="parent-section">
            <span className="parent-label">{t('Calm Session Limit')}</span>
            <div className="parent-pill-row">
              {[3, 5, 8].map((n) =>
                limitChip(t('{n} rounds', { n }), !active.sessionMinutes && active.sessionRoundLimit === n, {
                  sessionMinutes: 0,
                  sessionRoundLimit: n,
                  limitChosen: true,
                }),
              )}
            </div>
            <div className="parent-pill-row">
              {[5, 10, 15, 20, 30].map((n) =>
                limitChip(t('{n} minutes', { n }), active.sessionMinutes === n, { sessionMinutes: n }),
              )}
            </div>
            <div className="parent-pill-row">
              {limitChip(t('Unlimited'), !active.sessionMinutes && !active.sessionRoundLimit, {
                sessionMinutes: 0,
                sessionRoundLimit: 0,
                limitChosen: true,
              })}
            </div>
            <p className="parent-note">
              {t('Then the game says “All done for now” and suggests something to do away from the screen. An hour’s break starts a new session.')}
            </p>
            <p className="parent-note">
              {t('Minutes count in games and Free Drawing while they are on the screen. A round that has started can still be finished, for up to 2 minutes. Talking Board always stays open.')}
            </p>
          </div>

          {/* Theme, Sound & Speech */}
          <div className="parent-section">
            <span className="parent-label">{t('Look & Sound')}</span>
            <div className="parent-pill-row">
              {(['paper', 'bedtime', 'eink', 'auto'] as ThemeMode[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  className={`parent-chip${theme === m ? ' is-active' : ''}`}
                  onClick={() => setTheme(m)}
                >
                  {m === 'paper'
                    ? t('Paper Light')
                    : m === 'bedtime'
                      ? t('Bedtime Dark')
                      : m === 'eink'
                        ? t('E-Ink / Kindle')
                        : t('Auto')}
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
                  {t(SOUND_LABELS[m])}
                </button>
              ))}
              <button
                type="button"
                className={`parent-chip${active.speechEnabled ? ' is-active' : ''}`}
                onClick={() => updateActive({ speechEnabled: !active.speechEnabled })}
              >
                {active.speechEnabled ? t('Spoken Cues: On') : t('Spoken Cues: Off')}
              </button>
            </div>
          </div>

          {/* Per-Game Controls */}
          <div className="parent-section">
            <span className="parent-label">{t('Games & Current Level')}</span>
            {active.stage === 'early' && (
              <p className="parent-note">
                {t('At this age, games stop getting harder after the first few levels. To go further, choose a harder level here.')}
              </p>
            )}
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
                    {tx(g.name)}
                  </label>
                  <select
                    aria-label={t('{game} level', { game: tx(g.name) })}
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
                        {idx + 1}. {tx(lbl)}
                      </option>
                    ))}
                  </select>
                </div>
              );
            })}
            {[TALK_BOARD, FREE_DRAWING].map((page) => (
              <div key={page.id} className="parent-game-row">
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, fontSize: '0.9rem' }}>
                  <input
                    type="checkbox"
                    checked={!active.hiddenGames.includes(page.id)}
                    onChange={() => toggleGameHidden(page.id)}
                  />
                  {tx(page.name)}
                </label>
              </div>
            ))}
          </div>

          {/* Add another child */}
          <div className="parent-section">
            <span className="parent-label">{t('Add Another Child')}</span>
            <input
              type="text"
              className="parent-input"
              placeholder={t('Child’s name (e.g. Maya)')}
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
                  aria-label={tx(a.label)}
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
                  {tx(st.label)}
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
              {t('Add Profile')}
            </button>
          </div>

          <BackupSection
            onRestored={(backup) => {
              if (backup.theme) setTheme(backup.theme);
              if (backup.sound) setSoundState(backup.sound);
              if (backup.language) setLang(backup.language);
            }}
          />
        </div>
      </dialog>
    </main>
  );
}
