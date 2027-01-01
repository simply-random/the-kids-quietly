import { useCallback, useEffect, useRef, useState } from 'react';
import { kidSfx, speakCalm } from '../../shared/audio';
import { t } from '../../shared/i18n';
import { KidShell } from '../../shared/KidShell';
import { getInitialTier, nextReview, recordRoundCompletion, setManualTier } from '../../shared/mastery';
import { awardSticker, useProfiles } from '../../shared/profiles';
import { incrementSessionRound } from '../../shared/session';
import { STAGES } from '../../shared/stages';
import { COINS, countUp, dollars, generateMeasureRound, money, type CoinId, type MeasureRound } from './engine';
import { BillPicture, CoinPicture, ThingAlone, ThingOnBlocks, ThingOnRuler } from './pictures';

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

export function MeasureApp() {
  const { active } = useProfiles();
  const stageCfg = STAGES[active.stage];

  const [tier, setTier] = useState<number>(() => getInitialTier(active.id, active.stage, 'measure'));
  const [round, setRound] = useState<MeasureRound>(() => nextRound(active.id, tier));
  const [solved, setSolved] = useState(false);
  const [misses, setMisses] = useState(0);
  const [wobble, setWobble] = useState<string | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [sticker, setSticker] = useState<string | null>(null);
  const [sessionTick, setSessionTick] = useState(0);
  const nextTimer = useRef<number | undefined>(undefined);
  /** A grown-up or child asked for a hint this round. */
  const helped = useRef(false);

  useEffect(() => () => window.clearTimeout(nextTimer.current), []);

  const startFresh = useCallback(
    (nextTier: number, previous: MeasureRound) => {
      helped.current = false;
      window.clearTimeout(nextTimer.current);
      const next = nextRound(active.id, nextTier, previous);
      setRound(next);
      setSolved(false);
      setMisses(0);
      setWobble(null);
      setShowHint(false);
      setSticker(null);
      speakCalm(next.prompt, active.speechEnabled);
    },
    [active.id, active.speechEnabled],
  );

  useEffect(() => {
    speakCalm(round.prompt, active.speechEnabled);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleChoice = (choice: string) => {
    if (solved) return;
    if (choice !== round.answer) {
      kidSfx.gentleNudge();
      const nextMisses = misses + 1;
      setMisses(nextMisses);
      setWobble(choice);
      if (nextMisses >= stageCfg.hintAfterMisses) setShowHint(true);
      window.setTimeout(() => setWobble(null), 360);
      return;
    }
    setSolved(true);
    setShowHint(false);
    kidSfx.celebrate();
    setSticker(awardSticker(active.id));
    incrementSessionRound(active.id);
    setSessionTick((n) => n + 1);
    const res = recordRoundCompletion(active.id, active.stage, 'measure', misses, {
      tier: round.tier,
      key: round.key,
      stumbled: misses > 0 || helped.current,
      pickOne: true,
    });
    setTier(res.next.tier);
    nextTimer.current = window.setTimeout(() => startFresh(res.next.tier, round), 1800);
  };

  const { scene } = round;
  const showWorking = showHint || solved;

  return (
    <KidShell
      gameId="measure"
      tier={tier}
      onTierChange={(nextTier) => {
        setTier(nextTier);
        setManualTier(active.id, 'measure', nextTier);
        startFresh(nextTier, round);
      }}
      onRestart={() => startFresh(tier, round)}
      onHint={() => {
        helped.current = true;
        setShowHint(true);
      }}
      spokenPrompt={round.prompt}
      celebrationSticker={sticker}
      sessionTick={sessionTick}
    >
      <div className="measure-card">
        <p>{round.prompt}</p>
        <ScenePicture round={round} helped={showWorking} />
      </div>

      <div className={`measure-choices measure-choices--${scene.kind}`} role="group" aria-label={t('Choices')}>
        {round.choices.map((choice) => {
          const isAnswer = choice === round.answer;
          const coin = scene.kind === 'pickCoin' ? (choice as CoinId) : null;
          return (
            <button
              key={choice}
              type="button"
              className={`measure-choice${solved && isAnswer ? ' is-right' : ''}${wobble === choice ? ' is-wobble' : ''}${showHint && isAnswer ? ' is-hint-pulse' : ''}`}
              onClick={() => handleChoice(choice)}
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
                  <small style={{ visibility: showWorking ? 'visible' : 'hidden' }}>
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
    </KidShell>
  );
}
