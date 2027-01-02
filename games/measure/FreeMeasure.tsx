import { useEffect, useState } from 'react';
import { speakCalm } from '../../shared/audio';
import { FreePlay, Stepper, type SideProps } from '../../shared/Game';
import { t } from '../../shared/i18n';
import { COINS, dollars, money, RULER, total, type CoinId } from './engine';
import { CoinPicture, ThingOnBlocks, ThingOnRuler } from './pictures';

const MOST_COINS = 12;

/** A ribbon to stretch over blocks or a ruler, or a purse to fill with coins. */
export function FreeMeasure({ tier, speech, onSay, onDone }: SideProps) {
  const lengths = tier <= 2 || tier === 4;
  const [start, setStart] = useState(0);
  const [length, setLength] = useState(4);
  const [coins, setCoins] = useState<readonly CoinId[]>([]);
  const sum = total(coins);
  const shown = sum < 100 ? money(sum) : dollars(sum);
  const words = !lengths ? (coins.length ? shown : '') : tier === 4 ? t('{n} cm long', { n: length }) : t('{n} blocks long', { n: length });

  // After a short rest, so that quick taps are not read out one by one.
  useEffect(() => {
    onSay(words);
    const timer = window.setTimeout(() => speakCalm(words, speech), 350);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [words]);

  return (
    <FreePlay say={lengths ? t('Make the ribbon longer and shorter. What happens?') : t('Put in any coins you like. How much do they make?')} onDone={onDone}>
      <div className="measure-card measure-free">
        {!lengths ? (
          <button type="button" className="measure-coins measure-purse" onClick={() => setCoins(coins.slice(0, -1))} aria-label={t('Take the last coin out')}>
            {coins.map((coin, i) => (
              <span key={i}>
                <CoinPicture coin={coin} size={46} />
              </span>
            ))}
          </button>
        ) : tier === 4 ? (
          <ThingOnRuler thing="ribbon" start={start} length={length} counted />
        ) : (
          <ThingOnBlocks thing="ribbon" length={length} counted />
        )}
      </div>
      <p className="teach-big">{words || money(0)}</p>
      {lengths ? (
        <>
          <Stepper label={t('Length')} value={length} min={2} max={RULER - start} onChange={setLength} />
          {tier === 4 && <Stepper label={t('Start')} value={start} min={0} max={RULER - length} onChange={setStart} />}
        </>
      ) : (
        <div className="measure-coins" role="group" aria-label={t('Coins to put in')}>
          {(Object.keys(COINS) as CoinId[]).map((coin) => (
            <button key={coin} type="button" className="tkq-btn measure-add" disabled={coins.length >= MOST_COINS} onClick={() => setCoins([...coins, coin])} aria-label={t(COINS[coin].name)}>
              <CoinPicture coin={coin} size={46} />
              <small>{money(COINS[coin].cents)}</small>
            </button>
          ))}
        </div>
      )}
    </FreePlay>
  );
}
