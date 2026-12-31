import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { getSoundMode, kidSfx, speakCalm, useMandarinVoiceMissing, type SoundMode } from '../../shared/audio';
import { t, useLang } from '../../shared/i18n';
import { KidIcon } from '../../shared/Icons';
import { getHubHref, SoundButton } from '../../shared/KidShell';
import { registerOfflineSW, reloadWhenRestored } from '../../shared/pwa';
import { TALK_BOARD } from '../../shared/stages';
import { TALK_WORDS, TalkPicture, type TalkWordId } from '../../shared/TalkPictures';
import { useTheme } from '../../shared/theme';
import { BOARD_GROUPS, MAX_MESSAGE } from './groups';

const labelOf = (id: TalkWordId) => t(TALK_WORDS[id].label);

/**
 * A board to talk with, not a game: no rounds, levels, stickers or session limit, so it is there whenever
 * a child needs it. Messages are never saved.
 */
export function BoardApp() {
  useTheme();
  const lang = useLang();
  const voiceMissing = useMandarinVoiceMissing();
  const [sound, setSound] = useState<SoundMode>(() => getSoundMode());
  const [groupId, setGroupId] = useState<(typeof BOARD_GROUPS)[number]['id']>('main');
  const [message, setMessage] = useState<TalkWordId[]>([]);
  const messageRef = useRef<HTMLDivElement | null>(null);

  const title = t('Talking Board');
  useEffect(() => {
    registerOfflineSW('game');
    reloadWhenRestored();
  }, []);
  useEffect(() => {
    document.title = `${title} — The Kids, Quietly`;
  }, [title]);
  useEffect(() => {
    // Keep the newest picture in view.
    if (messageRef.current) messageRef.current.scrollLeft = messageRef.current.scrollWidth;
  }, [message]);

  const add = (id: TalkWordId) => {
    // Always spoken: turning off reading aloud in the games should not take a child's voice here.
    speakCalm(labelOf(id), true);
    if (message.length < MAX_MESSAGE) setMessage([...message, id]);
  };

  const group = BOARD_GROUPS.find((g) => g.id === groupId) ?? BOARD_GROUPS[0];

  return (
    <div className="kid-shell board" style={{ '--game-accent': TALK_BOARD.accent } as CSSProperties}>
      <header className="kid-topbar">
        <div className="kid-topbar-left">
          <a href={getHubHref()} className="kid-icon-btn" aria-label={t('Home page')} title={t('Home page')}>
            <KidIcon name="home" size={26} />
          </a>
          <h1 className="kid-title">{title}</h1>
        </div>
        <div className="kid-topbar-right">
          <SoundButton mode={sound} onChange={setSound} />
        </div>
      </header>

      <section className="board-strip" aria-label={t('Your message')}>
        <div className="board-message" ref={messageRef}>
          {message.length === 0 && <p className="board-empty">{t('Tap pictures to say something')}</p>}
          {message.map((id, i) => (
            <span key={i} className="board-word">
              <TalkPicture id={id} size={38} />
              <span>{labelOf(id)}</span>
            </span>
          ))}
        </div>
        <div className="board-actions">
          <button
            type="button"
            className="kid-icon-btn kid-icon-btn--accent board-say"
            disabled={message.length === 0}
            onClick={() => speakCalm(message.map(labelOf).join(t(' ')), true)}
          >
            <KidIcon name="soundOn" size={26} />
            <span>{t('Say it all')}</span>
          </button>
          <button
            type="button"
            className="kid-icon-btn"
            disabled={message.length === 0}
            onClick={() => {
              kidSfx.tap();
              setMessage(message.slice(0, -1));
            }}
            aria-label={t('Take back the last picture')}
            title={t('Take back the last picture')}
          >
            <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M9 5H21V19H9L2 12Z M12 9.5L17 14.5 M17 9.5L12 14.5" />
            </svg>
          </button>
          <button
            type="button"
            className="kid-icon-btn"
            disabled={message.length === 0}
            onClick={() => {
              kidSfx.tap();
              setMessage([]);
            }}
            aria-label={t('Start again')}
            title={t('Start again')}
          >
            <KidIcon name="replay" size={24} />
          </button>
        </div>
      </section>

      {sound === 'off' && <p className="board-note">{t('Sound is off. Tap the speaker at the top to turn it on.')}</p>}
      {sound !== 'off' && lang === 'zh' && voiceMissing && (
        <p className="board-note">
          {t('This device has no Chinese voice, so the games will not speak. You can add Chinese (Mandarin) under text-to-speech in the device’s settings.')}
        </p>
      )}

      <div className="board-tabs" role="group" aria-label={t('Kinds of words')}>
        {BOARD_GROUPS.map((g) => (
          <button
            key={g.id}
            type="button"
            className={`board-tab${g.id === group.id ? ' is-active' : ''}`}
            aria-pressed={g.id === group.id}
            onClick={() => {
              kidSfx.tap();
              setGroupId(g.id);
            }}
          >
            {t(g.label)}
          </button>
        ))}
      </div>

      <main className="board-grid">
        {group.words.map((id) => (
          <button key={id} type="button" className="board-tile" onClick={() => add(id)}>
            <TalkPicture id={id} size={46} />
            <span>{labelOf(id)}</span>
          </button>
        ))}
      </main>
    </div>
  );
}
