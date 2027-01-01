import { useState } from 'react';
import { speakCalm } from '../../shared/audio';
import { t } from '../../shared/i18n';
import { KidIcon } from '../../shared/Icons';
import { TurnClock } from './Clock';
import { sayTime, timeKey, type ClockTime } from './engine';

interface FreeClockProps {
  start: ClockTime;
  /** Single minutes, for children who read them. */
  fine: boolean;
  speech: boolean;
  onSay: (text: string) => void;
  onClose: () => void;
}

/** A clock to play with. Nothing is right or wrong: it only says what time it shows. */
export function FreeClock({ start, fine, speech, onSay, onClose }: FreeClockProps) {
  const [time, setTime] = useState(start);
  return (
    <section className="teach-lesson" aria-label={t('Turn the clock')}>
      <p className="teach-say">{t('Turn the hands. What happens?')}</p>
      <div className={`clock-big${fine ? ' clock-big--marks' : ''}`}>
        <TurnClock
          time={time}
          marks={fine}
          minutes={fine ? 'shown' : undefined}
          label={t('Turn the clock')}
          snap={fine ? 1 : 5}
          onMove={setTime}
          onLeave={(now) => {
            onSay(sayTime(now));
            speakCalm(sayTime(now), speech);
          }}
        />
      </div>
      <p className="clock-readout">
        {timeKey(time)}
        {/* "8 26" says nothing that 8:26 does not. */}
        <small>{sayTime(time).replace(/^\d+ (oh )?\d+$/, '') || '\u00a0'}</small>
      </p>
      <button type="button" className="tkq-btn tkq-btn--primary" onClick={onClose}>
        {t('Let’s play')}
        <KidIcon name="play" size={20} />
      </button>
    </section>
  );
}
