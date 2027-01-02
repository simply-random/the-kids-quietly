import { useState, type ReactNode } from 'react';
import { kidSfx } from '../../shared/audio';
import { GameFrame, useRounds, type PlayProps } from '../../shared/Game';
import { t } from '../../shared/i18n';
import { nextReview } from '../../shared/mastery';
import { cheapestPair, dollars, generateShopRound, GOODS, packId, savedByWeek, type GoodId, type ShopRound } from './engine';
import { FreeShop } from './FreeShop';
import { GoodPicture, PencilPack, PlayCoin } from './pictures';
import { pairId, shopTeacher } from './teach';

/** Something due to come back if there is any, otherwise a fresh round. */
function nextRound(profileId: string, tier: number, previous?: ShopRound): ShopRound {
  const due = nextReview(profileId, 'shop', tier, previous?.key);
  return generateShopRound(due?.tier ?? tier, previous, Math.random, due?.key);
}

const inCoins = (n: number) => (n === 1 ? t('1 coin') : t('{n} coins', { n }));

function Coins({ n, size }: { n: number; size: number }) {
  return (
    <span className="shop-coins" role="img" aria-label={inCoins(n)}>
      {Array.from({ length: n }, (_, i) => (
        <PlayCoin key={i} size={size} />
      ))}
    </span>
  );
}

/** `helped` adds the steps that the child is meant to work out. */
function ScenePicture({ round, helped }: { round: ShopRound; helped: boolean }) {
  const { scene } = round;
  switch (scene.kind) {
    case 'buy':
      return <Coins n={scene.have} size={36} />;
    case 'pickTwo':
      return <Coins n={scene.have} size={24} />;
    case 'save':
      return (
        <div className="shop-save">
          <GoodPicture good={scene.good} size={56} />
          <ol className={helped ? '' : 'is-waiting'} aria-hidden={!helped}>
            {savedByWeek(scene).map((sum, i) => (
              <li key={i}>
                <small>{t('Week {n}', { n: i + 1 })}</small>
                {sum}
              </li>
            ))}
          </ol>
        </div>
      );
    case 'plan':
      return (
        <dl className="shop-plan">
          {scene.rows.map((row) => (
            <div key={row.label}>
              <dt>{t(row.label)}</dt>
              <dd>
                {row.value}
                {helped && row.worth !== undefined && ` = ${dollars(row.worth)}`}
              </dd>
            </div>
          ))}
        </dl>
      );
    default:
      return null;
  }
}

/** Amounts that are only in the question stay on the card, where they can be read again. */
const isLong = (round: ShopRound) => round.scene.kind === 'save' || round.scene.kind === 'plan';

export function ShopApp() {
  const g = useRounds<ShopRound>({ gameId: 'shop', teacher: shopTeacher, next: nextRound, ask: (round) => round.prompt });
  return (
    <GameFrame
      game={g}
      prompt={isLong(g.round) ? t('Take your time.') : g.round.prompt}
      free={{ label: 'Play shop', icon: 'sparkle', view: (props) => <FreeShop {...props} /> }}
      play={(props) => <Shop {...props} />}
    />
  );
}

function Shop({ round, helped, solved, glow, wobble, used, watching, onChoose }: PlayProps<ShopRound>) {
  const { scene } = round;
  /** The first of two things, while the second is still to come. */
  const [first, setFirst] = useState<string | null>(null);
  const picked = used.length ? used[0].split(',') : first ? [first] : [];

  const tap = (choice: string) => {
    if (solved || watching) return;
    if (scene.kind !== 'pickTwo') return onChoose(choice);
    if (first === null || first === choice) {
      kidSfx.tap();
      setFirst(first ? null : choice);
      return;
    }
    setFirst(null);
    onChoose(pairId([first, choice]));
  };
  const right = scene.kind === 'pickTwo' ? (used.length ? picked : cheapestPair(scene.goods)) : [round.answer];

  const look = (choice: string): { label: string; face: ReactNode } => {
    if (scene.kind === 'packs') {
      const pack = scene.packs.find((p) => packId(p) === choice)!;
      const label = t('{n} for {price}', { n: pack.count, price: `${pack.cents}¢` });
      return {
        label,
        face: (
          <>
            <PencilPack count={pack.count} />
            {label}
            {/* Always in the layout, so nothing moves when it appears. */}
            <small style={{ visibility: helped ? 'visible' : 'hidden' }}>{t('{price} each', { price: `${pack.cents / pack.count}¢` })}</small>
          </>
        ),
      };
    }
    if (scene.kind === 'save' || scene.kind === 'plan') return { label: choice, face: choice };
    const good = choice as GoodId;
    const name = t(GOODS[good]);
    const price = scene.kind === 'sort' ? null : scene.goods.find((g) => g.id === good)!.price;
    return {
      label: price === null ? name : t('{thing}, {price}', { thing: name, price: inCoins(price) }),
      face: (
        <>
          <GoodPicture good={good} size={scene.kind === 'pickTwo' ? 46 : 64} />
          <small>{name}</small>
          {price !== null && (
            <span className="shop-price">
              {price}
              {scene.kind === 'buy' ? <Coins n={price} size={18} /> : <PlayCoin size={22} />}
            </span>
          )}
        </>
      ),
    };
  };

  return (
    <>
      {scene.kind !== 'sort' && scene.kind !== 'packs' && (
        <div className="shop-card">
          {isLong(round) && <p>{round.prompt}</p>}
          <ScenePicture round={round} helped={helped} />
        </div>
      )}

      <div className={`shop-choices shop-choices--${scene.kind}`} role="group" aria-label={t('Choices')}>
        {round.choices.map((choice) => {
          const { label, face } = look(choice);
          const isRight = right.includes(choice);
          return (
            <button
              key={choice}
              type="button"
              className={`shop-choice${solved && isRight ? ' is-right' : ''}${picked.includes(choice) ? ' is-picked' : ''}${(wobble ?? '').split(',').includes(choice) ? ' is-wobble' : ''}${glow && isRight ? ' is-hint-pulse' : ''}`}
              onClick={() => tap(choice)}
              aria-label={label}
              aria-pressed={scene.kind === 'pickTwo' ? picked.includes(choice) : undefined}
            >
              {face}
            </button>
          );
        })}
      </div>
    </>
  );
}
