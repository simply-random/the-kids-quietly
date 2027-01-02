import { GameFrame, useRounds } from '../../shared/Game';
import { t } from '../../shared/i18n';
import { nextReview } from '../../shared/mastery';
import { COINS, countUp, dollars, generateMeasureRound, money, type CoinId, type MeasureRound } from './engine';
import { FreeMeasure } from './FreeMeasure';
import { BillPicture, CoinPicture, ThingAlone, ThingOnBlocks, ThingOnRuler } from './pictures';
import { measureTeacher } from './teach';

/** Something due to come back if there is any, otherwise a fresh round. */
function nextRound(profileId: string, tier: number, previous?: MeasureRound): MeasureRound {
  const due = nextReview(profileId, 'measure', tier, previous?.key);
  return generateMeasureRound(due?.tier ?? tier, previous, Math.random, due?.key);
}

/** `helped` adds the counting or the values that the child is meant to work out. */
function ScenePicture({ round, helped }: { round: MeasureRound; helped: boolean }) {
  const { scene } = round;
  switch (scene.kind) {
    case 'blocks':
      return <ThingOnBlocks thing={scene.thing} length={scene.length} counted={helped} />;
    case 'ruler':
      return <ThingOnRuler thing={scene.thing} start={scene.start} length={scene.length} counted={helped} />;
    case 'coins':
      return (
        <div className="measure-coins">
          {scene.coins.map((coin, i) => (
            <span key={i} role="img" aria-label={t(COINS[coin].name)}>
              <CoinPicture coin={coin} />
              {helped && <small>{money(COINS[coin].cents)}</small>}
            </span>
          ))}
        </div>
      );
    case 'price':
      return <div className="measure-price">{money(scene.cents)}</div>;
    case 'cash':
      return (
        <>
          <div className="measure-coins">
            {scene.bills.map((bill, i) => (
              <span key={i} role="img" aria-label={t('{n}-dollar bill', { n: bill })}>
                <BillPicture dollars={bill} />
              </span>
            ))}
          </div>
          <div className="measure-coins">
            {scene.coins.map((coin, i) => (
              <span key={i} role="img" aria-label={t(COINS[coin].name)}>
                <CoinPicture coin={coin} size={56} />
                {helped && <small>{money(COINS[coin].cents)}</small>}
              </span>
            ))}
          </div>
        </>
      );
    case 'written':
      return <Working shown={helped} lines={[`$${scene.dollars} + ${money(scene.cents)}`]} />;
    case 'pay':
      return (
        <>
          <div className="measure-coins">
            <div className="measure-price">{dollars(scene.price)}</div>
            <BillPicture dollars={scene.paid / 100} />
          </div>
          <Working shown={helped} lines={countUp(scene.price, scene.paid).map((s) => `+ ${s.add < 100 ? money(s.add) : `$${s.add / 100}`} → ${dollars(s.to)}`)} />
        </>
      );
    case 'prices': {
      const [a, b] = scene.prices;
      const whole = [a, b].map((p) => Math.floor(p / 100));
      const cents = [a % 100, b % 100];
      return (
        <>
          <div className="measure-coins">
            <div className="measure-price">{dollars(a)}</div>
            <div className="measure-price">{dollars(b)}</div>
          </div>
          <Working
            shown={helped}
            lines={[`$${whole[0]} + $${whole[1]} = $${whole[0] + whole[1]}`, `${money(cents[0])} + ${money(cents[1])} = ${money(cents[0] + cents[1])}`]}
          />
        </>
      );
    }
    default:
      return null;
  }
}

/** Steps shown as help. Always in the layout, so nothing moves when they appear. */
function Working({ lines, shown }: { lines: readonly string[]; shown: boolean }) {
  return (
    <div className="measure-working" style={{ visibility: shown ? 'visible' : 'hidden' }}>
      {lines.map((line) => (
        <span key={line}>{line}</span>
      ))}
    </div>
  );
}

/** Amounts that are only in the question stay on the card, where they can be read again. */
const isLong = (round: MeasureRound) => /\d/.test(round.prompt) && round.scene.kind !== 'pickCoin';

export function MeasureApp() {
  const g = useRounds<MeasureRound>({ gameId: 'measure', teacher: measureTeacher, next: nextRound, ask: (round) => round.prompt });
  return (
    <GameFrame
      game={g}
      prompt={isLong(g.round) ? t('Take your time.') : g.round.prompt}
      free={{ label: g.tier <= 2 || g.tier === 4 ? 'Play with lengths' : 'Play with coins', icon: 'sparkle', view: (props) => <FreeMeasure {...props} /> }}
      play={({ round, helped, solved, glow, wobble, onChoose }) => {
        const { scene } = round;
        return (
          <>
            {scene.kind !== 'lengths' && scene.kind !== 'pickCoin' && (
              <div className="measure-card">
                {isLong(round) && <p>{round.prompt}</p>}
                <ScenePicture round={round} helped={helped} />
              </div>
            )}
            <div className={`measure-choices measure-choices--${scene.kind}`} role="group" aria-label={t('Choices')}>
              {round.choices.map((choice) => {
                const isAnswer = choice === round.answer;
                const coin = scene.kind === 'pickCoin' ? (choice as CoinId) : null;
                return (
                  <button
                    key={choice}
                    type="button"
                    className={`measure-choice${solved && isAnswer ? ' is-right' : ''}${wobble === choice ? ' is-wobble' : ''}${glow && isAnswer ? ' is-hint-pulse' : ''}`}
                    onClick={() => onChoose(choice)}
                    aria-label={
                      scene.kind === 'lengths' ? t('{n} long', { n: choice }) : coin ? t(COINS[coin].name) : choice
                    }
                  >
                    {scene.kind === 'lengths' ? (
                      <ThingAlone thing={scene.thing} length={Number(choice)} />
                    ) : coin ? (
                      <>
                        <CoinPicture coin={coin} size={88} />
                        {/* Always in the layout, so nothing moves when it appears. */}
                        <small style={{ visibility: helped ? 'visible' : 'hidden' }}>
                          {t(COINS[coin].name)} · {money(COINS[coin].cents)}
                        </small>
                      </>
                    ) : (
                      choice
                    )}
                  </button>
                );
              })}
            </div>
          </>
        );
      }}
    />
  );
}
