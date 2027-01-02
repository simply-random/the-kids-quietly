import { HELP_TIPS } from '../shared/helpTips';
import { t, tx } from '../shared/i18n';
import { getInitialTier } from '../shared/mastery';
import type { ChildProfile } from '../shared/profiles';
import { GAME_CATALOG } from '../shared/stages';

/** One thing to say and one to try, for the level a child is on now. */
export function HelpTipsSection({ child }: { child: ChildProfile }) {
  const games = GAME_CATALOG.flatMap((game) => {
    const tier = getInitialTier(child.id, child.stage, game.id);
    const tip = HELP_TIPS[game.id]?.[tier - 1];
    return tip && !child.hiddenGames.includes(game.id) ? [{ game, tier, tip }] : [];
  });
  if (games.length === 0) return null;
  return (
    <div className="parent-section">
      <span className="parent-label">{t('How you can help')}</span>
      <p className="parent-note">{t('Talking it over with you teaches more than any app. This follows the child’s current level.')}</p>
      {games.map(({ game, tier, tip }) => (
        // Folded, so that a whole age group's games still fit on a page.
        <details key={game.id} className="parent-game-row standard-card">
          <summary>
            <strong>
              {tx(game.name)} · {tx(game.tierLabels[tier - 1])}
            </strong>
          </summary>
          <ul>
            <li>
              <strong>{t('Say:')}</strong> {t(tip.say)}
            </li>
            <li>
              <strong>{t('Try:')}</strong> {t(tip.try)}
            </li>
          </ul>
        </details>
      ))}
    </div>
  );
}
