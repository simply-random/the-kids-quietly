import { getProgress, lastPlayedLabel, skillSummary, STATUS_LABELS } from '../shared/progress';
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
            const { now, done } = skillSummary(game, record);
            const learning = reviewLabels(game.id, record.review);
            return (
              <div key={game.id} className="parent-game-row progress-row">
                <div>
                  <strong>{game.name}</strong>
                  <small>
                    {record.roundsCompleted}{' '}
                    {record.roundsCompleted === 1 ? 'round' : 'rounds'}
                    {played && ` · ${played}`}
                  </small>
                </div>
                <span className={`progress-status progress-status--${status}`}>{STATUS_LABELS[status]}</span>
                {now && (
                  <small className="progress-learning">
                    <strong>Working on:</strong> {now}
                  </small>
                )}
                {done.length > 0 && (
                  <small className="progress-learning">
                    <strong>Doing well with:</strong> {done.slice(0, 3).join('; ')}
                  </small>
                )}
                {learning.length > 0 && (
                  <small className="progress-learning">
                    <strong>Coming back for practice:</strong> {learning.slice(0, 5).join(', ')}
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
