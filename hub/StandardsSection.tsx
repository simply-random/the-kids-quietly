import { t } from '../shared/i18n';
import { STANDARDS } from '../shared/standards';
import { STAGES, type StageId } from '../shared/stages';

export function StandardsSection({ stage }: { stage: StageId }) {
  return (
    <div className="parent-section">
      <span className="parent-label">{t('What standards expect at {ages}', { ages: STAGES[stage].ageRange })}</span>
      <p className="parent-note">
        {t('Goals for the end of a stage, not a test. Children vary widely. The app practices some of these, not all.')}
      </p>
      {STANDARDS[stage].map((s) => (
        <div key={s.name} className="parent-game-row standard-card">
          <strong>{t(s.name)}</strong>
          {s.goals.length > 0 && (
            <ul>
              {s.goals.map((g) => (
                <li key={g}>{t(g)}</li>
              ))}
            </ul>
          )}
          {s.note && <small>{t(s.note)}</small>}
          <a href={s.url} target="_blank" rel="noopener noreferrer">
            {t('Read the original')}
          </a>
        </div>
      ))}
    </div>
  );
}
