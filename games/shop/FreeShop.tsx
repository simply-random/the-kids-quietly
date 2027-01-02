import { useEffect, useState } from 'react';
import { kidSfx, speakCalm } from '../../shared/audio';
import { FreePlay, type SideProps } from '../../shared/Game';
import { t } from '../../shared/i18n';
import { GOODS, type GoodId } from './engine';
import { GoodPicture, PlayCoin } from './pictures';

const SHELF: readonly (readonly [good: GoodId, price: number])[] = [
  ['balloon', 1], ['candy', 2], ['cup', 3], ['ball', 4], ['book', 5], ['hat', 6], ['kite', 8], ['drum', 9], ['boat', 12],
];
const PURSE = 20;

/** A shop with a full purse: put things in the basket and take them out again. */
export function FreeShop({ speech, onSay, onDone }: SideProps) {
  const [basket, setBasket] = useState<readonly GoodId[]>([]);
  const left = PURSE - SHELF.reduce((sum, [id, price]) => sum + (basket.includes(id) ? price : 0), 0);
  const words = t('Coins left: {n}', { n: left });

  useEffect(() => {
    onSay(words);
    const timer = window.setTimeout(() => speakCalm(words, speech), 350);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [words]);

  return (
    <FreePlay say={t('You have {n} coins. Put things in your basket, and take them out again.', { n: PURSE })} onDone={onDone}>
      <p className="teach-big shop-left">
        <PlayCoin size={30} /> {words}
      </p>
      <div className="shop-choices shop-choices--sort" role="group" aria-label={t('Things in the shop')}>
        {SHELF.map(([id, price]) => {
          const mine = basket.includes(id);
          return (
            <button
              key={id}
              type="button"
              className={`shop-choice shop-choice--free${mine ? ' is-picked' : ''}`}
              disabled={!mine && price > left}
              aria-pressed={mine}
              onClick={() => {
                kidSfx.tap();
                setBasket(mine ? basket.filter((g) => g !== id) : [...basket, id]);
              }}
            >
              <GoodPicture good={id} size={44} />
              <small>{t(GOODS[id])}</small>
              <span className="shop-price">
                {price}
                <PlayCoin size={18} />
              </span>
            </button>
          );
        })}
      </div>
    </FreePlay>
  );
}
