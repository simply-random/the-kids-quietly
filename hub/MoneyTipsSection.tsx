import { t } from '../shared/i18n';
import { MONEY_TIPS, MONEY_TIPS_URL } from '../shared/moneyTips';
import { STAGES, type StageId } from '../shared/stages';

export function MoneyTipsSection({ stage }: { stage: StageId }) {
  return (
    <div className="parent-section">
      <span className="parent-label">{t('Money at home, for ages {ages}', { ages: STAGES[stage].ageRange })}</span>
      <p className="parent-note">{t('Little Shop practices the thinking. Real money and real choices teach the rest.')}</p>
      <div className="parent-game-row standard-card">
        <ul>
          {MONEY_TIPS[stage].map((tip) => (
            <li key={tip}>{t(tip)}</li>
          ))}
        </ul>
        <a href={MONEY_TIPS_URL} target="_blank" rel="noopener noreferrer">
          {t('More ideas from the US Consumer Financial Protection Bureau')}
        </a>
      </div>
    </div>
  );
}
