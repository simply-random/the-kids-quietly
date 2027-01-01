import { getProgress, lastPlayedLabel, skillSummary, STATUS_LABELS } from '../shared/progress';
import { joinList, t, tx } from '../shared/i18n';
import { reviewLabels } from '../shared/review';
import type { StageId } from '../shared/stages';

export function ProgressSection({ profileId, stage, name }: { profileId: string; stage: StageId; name: string }) {
  const progress = getProgress(profileId, stage);
  const total = progress.reduce((sum, p) => sum + p.record.roundsCompleted, 0);
  return (
    <div className="parent-section">
      <span className="parent-label">{t('How {name} is doing', { name })}</span>
      {progress.length === 0 ? (
        <p className="parent-note">{t('Finish a round in any game and it will show up here.')}</p>
      ) : (
        <>
          <p className="parent-note">
            {t('Rounds finished: {n}. Games played: {games}.', { n: total, games: progress.length })}
          </p>
          {progress.map(({ game, record, status }) => {
            const played = lastPlayedLabel(record.lastPlayed);
            const { now, done } = skillSummary(game, record);
            const learning = reviewLabels(game.id, record.review);
            return (
              <div key={game.id} className="parent-game-row progress-row">
                <div>
                  <strong>{tx(game.name)}</strong>
                  <small>
                    {record.roundsCompleted === 1 ? t('1 round') : t('{n} rounds', { n: record.roundsCompleted })}
                    {played && ` · ${played}`}
                  </small>
                </div>
                <span className={`progress-status progress-status--${status}`}>{t(STATUS_LABELS[status])}</span>
                {now && (
                  <small className="progress-learning">
                    <strong>{t('Working on:')}</strong> {tx(now)}
                  </small>
                )}
                {done.length > 0 && (
                  <small className="progress-learning">
                    <strong>{t('Doing well with:')}</strong> {done.slice(0, 3).map(tx).join(t('; '))}
                  </small>
                )}
                {learning.length > 0 && (
                  <small className="progress-learning">
                    <strong>{t('Coming back for practice:')}</strong> {joinList(learning.slice(0, 5))}
                    {learning.length > 5 && t(' and {n} more', { n: learning.length - 5 })}
                  </small>
                )}
              </div>
            );
          })}
        </>
      )}
    </div>
  );
}
