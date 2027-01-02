import { useState } from 'react';
import { speakCalm } from '../../shared/audio';
import { FreePlay, type SideProps } from '../../shared/Game';
import { t } from '../../shared/i18n';
import { TurnClock } from './Clock';
import { sayTime, timeKey, type ClockTime } from './engine';

interface FreeClockProps extends SideProps {
  start: ClockTime;
  /** Single minutes, for children who read them. */
  fine: boolean;
}

/** A clock to play with. Nothing is right or wrong: it only says what time it shows. */
export function FreeClock({ start, fine, speech, onSay, onDone }: FreeClockProps) {
  const [time, setTime] = useState(start);
  return (
    <FreePlay say={t('Turn the hands. What happens?')} onDone={onDone}>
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
    </FreePlay>
  );
}
