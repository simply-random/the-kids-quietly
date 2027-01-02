import { useEffect, useState, type ReactNode } from 'react';
import { kidSfx } from './audio';
import { pickIdea } from './endings';
import { t, tx } from './i18n';
import { KidIcon } from './Icons';
import { ParentGate } from './ParentGate';
import { childName, type ChildProfile } from './profiles';
import { addPlayTime, isSessionLimitReached, isSessionOver, isTimeUp, minutesLeft, resetSession } from './session';

const COUNT_EVERY_MS = 5000;

/** Counts playing time for a child with a time limit, and says when the session is over. */
export function useCalmSession(child: ChildProfile, hasRounds = true) {
  const [, refresh] = useState(0);
  const { id, sessionMinutes: minutes } = child;
  // The last round may be finished in the game it was started in, but a new game does not bring more time.
  const [cameLate, setCameLate] = useState(() => isSessionOver(child));
  const over =
    minutes > 0
      ? isTimeUp(id, minutes, hasRounds && !cameLate)
      : hasRounds && isSessionLimitReached(id, child.sessionRoundLimit);

  useEffect(() => {
    if (minutes <= 0 || over) return;
    const showing = () => document.visibilityState !== 'hidden';
    const status = () => `${isTimeUp(id, minutes, hasRounds)} ${minutesLeft(id, minutes)}`;
    let last = Date.now();
    let wasShowing = showing();
    let shown = status();
    const count = () => {
      const now = Date.now();
      // A device that slept wakes up with a long gap: that was not playing.
      if (wasShowing) addPlayTime(id, Math.max(0, Math.min(now - last, COUNT_EVERY_MS * 2)));
      last = now;
      wasShowing = showing();
      // Draw again only when something changes: e-readers flash each time.
      if (shown !== status()) {
        shown = status();
        refresh((n) => n + 1);
      }
    };
    const timer = window.setInterval(count, COUNT_EVERY_MS);
    document.addEventListener('visibilitychange', count);
    window.addEventListener('pagehide', count);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', count);
      window.removeEventListener('pagehide', count);
    };
  }, [id, minutes, over, hasRounds]);

  return {
    over,
    restart: () => {
      resetSession(id);
      setCameLate(false);
      refresh((n) => n + 1);
    },
  };
}

/** The same session, for the home page: it is not counted there, and nothing opens once it is over. */
export function useSessionAtHome(child: ChildProfile) {
  const [, refresh] = useState(0);
  const over = isSessionOver(child);
  useEffect(() => {
    // A long enough break starts a new session while this page is open.
    const look = () => {
      if (isSessionOver(child) !== over) refresh((n) => n + 1);
    };
    const timer = window.setInterval(look, 30_000);
    document.addEventListener('visibilitychange', look);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', look);
    };
  }, [child, over]);
  return {
    over,
    restart: () => {
      resetSession(child.id);
      refresh((n) => n + 1);
    },
  };
}

/** How much playing time is left, as a bar that empties once a minute. No numbers and no ticking. */
export function TimeLeft({ child }: { child: ChildProfile }) {
  if (child.sessionMinutes <= 0) return null;
  const left = minutesLeft(child.id, child.sessionMinutes);
  return (
    <div className="kid-time-left">
      <span
        className="kid-time-bar"
        role="img"
        aria-label={t('{n} of {total} minutes left', { n: left, total: child.sessionMinutes })}
      >
        <span style={{ width: `${(100 * left) / child.sessionMinutes}%` }} />
      </span>
      <KidIcon name="moon" size={18} />
      {left <= 1 && <span role="status">{t('Almost time for a break')}</span>}
    </div>
  );
}

interface CalmEndingProps {
  child: ChildProfile;
  /** Left out on the home page, where this is part of the page instead of lying over it. */
  hubHref?: string;
  onRestart: () => void;
  /** Something to finish before leaving, such as keeping a drawing. */
  children?: ReactNode;
}

export function CalmEnding({ child, hubHref, onRestart, children }: CalmEndingProps) {
  const [gateOpen, setGateOpen] = useState(false);
  const [idea] = useState(() => pickIdea(child.stage));
  const { sessionMinutes: minutes, sessionRoundLimit: rounds } = child;

  useEffect(() => {
    if (hubHref) kidSfx.windDown();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <>
      <div
        className={hubHref ? 'kid-winddown' : 'kid-winddown kid-winddown--home'}
        role={hubHref ? 'dialog' : 'status'}
        aria-modal={hubHref ? true : undefined}
        aria-label={t('All done for now')}
      >
        <div className="kid-winddown-card">
          <KidIcon name="moon" size={60} />
          <h2>{t('All done for now')}</h2>
          <p>
            {minutes > 0
              ? t('{name} played calmly for {n} minutes. Time for a little break.', { name: childName(child), n: minutes })
              : rounds === 1
                ? t('{name} played 1 calm round. Time for a little break.', { name: childName(child) })
                : t('{name} played {n} calm rounds. Time for a little break.', { name: childName(child), n: rounds })}
          </p>
          <p className="kid-winddown-idea">
            <strong>{t('Something to try next')}</strong>
            {tx(idea)}
          </p>
          {children}
          {hubHref && (
            <a href={hubHref} className="tkq-btn tkq-btn--primary" style={{ width: '100%', textDecoration: 'none' }}>
              {t('Back to Home')}
            </a>
          )}
          <button type="button" className="tkq-btn" style={{ width: '100%' }} onClick={() => setGateOpen(true)}>
            {minutes > 0 ? t('Grown-up: {n} more minutes', { n: minutes }) : t('Grown-up: Add more rounds')}
          </button>
        </div>
      </div>
      <ParentGate open={gateOpen} onClose={() => setGateOpen(false)} onUnlock={onRestart} />
    </>
  );
}
