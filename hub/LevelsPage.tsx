import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { kidSfx } from '../shared/audio';
import { t, tx } from '../shared/i18n';
import { getInitialTier } from '../shared/mastery';
import { practiceHash } from '../shared/practice';
import type { ChildProfile } from '../shared/profiles';
import { TOPICS, type GameCatalogEntry, type GameId } from '../shared/stages';

interface LevelsPageProps {
  child: ChildProfile;
  games: readonly GameCatalogEntry[];
  getHref: (game: GameCatalogEntry) => string;
  art: (id: GameId) => ReactNode;
  onClose: () => void;
}

/** Every level of every game, to play without changing the child's own level. */
export function LevelsPage({ child, games, getHref, art, onClose }: LevelsPageProps) {
  const titleRef = useRef<HTMLHeadingElement | null>(null);

  useEffect(() => {
    window.scrollTo(0, 0);
    titleRef.current?.focus({ preventScroll: true });
  }, []);

  return (
    <main className="hub-page">
      <header className="levels-header">
        <button type="button" className="tkq-btn" onClick={onClose}>
          {t('Back to Home')}
        </button>
        <h1 ref={titleRef} tabIndex={-1}>
          {t('All Levels')}
        </h1>
        <p className="parent-note">
          {t('Play any level. Rounds here earn stickers, but do not change the child’s own level or progress.')}
        </p>
      </header>

      {games.length === 0 && (
        <p className="hub-empty">{t('All games are hidden. A grown-up can turn them back on.')}</p>
      )}
      {TOPICS.map((topic) => {
        const inTopic = games.filter((g) => g.topic === topic.id);
        if (inTopic.length === 0) return null;
        return (
          <section key={topic.id} className="hub-topic" aria-labelledby={`levels-${topic.id}`}>
            <h2 id={`levels-${topic.id}`}>{tx(topic.name)}</h2>
            {inTopic.map((game) => {
              const own = getInitialTier(child.id, child.stage, game.id);
              return (
                <div
                  key={game.id}
                  className="levels-game"
                  style={{ '--tile-accent': game.accent, '--tile-soft': game.softBg } as CSSProperties}
                >
                  <h3>
                    <span className="levels-art">{art(game.id)}</span>
                    {tx(game.name)}
                  </h3>
                  <ol>
                    {game.tierLabels.map((label, i) => (
                      <li key={label}>
                        <a
                          href={`${getHref(game)}${practiceHash(i + 1)}`}
                          className={`levels-link${own === i + 1 ? ' is-own' : ''}`}
                          onClick={() => kidSfx.tap()}
                        >
                          {i + 1}. {tx(label)}
                          {own === i + 1 && <small>{t('Current level')}</small>}
                        </a>
                      </li>
                    ))}
                  </ol>
                </div>
              );
            })}
          </section>
        );
      })}
    </main>
  );
}
