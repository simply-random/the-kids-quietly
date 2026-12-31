import { getProgress, lastPlayedLabel, STATUS_LABELS } from '../shared/progress';
import { reviewLabels } from '../shared/review';

export function ProgressSection({ profileId, name }: { profileId: string; name: string }) {
  const progress = getProgress(profileId);
  const total = progress.reduce((sum, p) => sum + p.record.roundsCompleted, 0);
  return (
    <div className="parent-section">
      <span className="parent-label">How {name} is doing</span>
      {progress.length === 0 ? (
        <p className="parent-note">Finish a round in any game and it will show up here.</p>
      ) : (
        <>
          <p className="parent-note">
            {total} {total === 1 ? 'round' : 'rounds'} finished across {progress.length}{' '}
            {progress.length === 1 ? 'game' : 'games'}
          </p>
          {progress.map(({ game, record, status }) => {
            const played = lastPlayedLabel(record.lastPlayed);
            const learning = reviewLabels(game.id, record.review);
            return (
              <div key={game.id} className="parent-game-row progress-row">
                <div>
                  <strong>{game.name}</strong>
                  <small>
                    {game.tierLabels[record.tier - 1]} · {record.roundsCompleted}{' '}
                    {record.roundsCompleted === 1 ? 'round' : 'rounds'}
                    {played && ` · ${played}`}
                  </small>
                </div>
                <span className={`progress-status progress-status--${status}`}>{STATUS_LABELS[status]}</span>
                {learning.length > 0 && (
                  <small className="progress-learning">
                    Still learning: {learning.slice(0, 5).join(', ')}
                    {learning.length > 5 && ` and ${learning.length - 5} more`}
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
