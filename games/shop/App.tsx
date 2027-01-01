import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { kidSfx, speakCalm } from '../../shared/audio';
import { t } from '../../shared/i18n';
import { KidShell } from '../../shared/KidShell';
import { getInitialTier, nextReview, recordRoundCompletion, setManualTier } from '../../shared/mastery';
import { awardSticker, useProfiles } from '../../shared/profiles';
import { incrementSessionRound } from '../../shared/session';
import { STAGES } from '../../shared/stages';
import { cheapestPair, dollars, generateShopRound, GOODS, packId, pairCost, savedByWeek, type GoodId, type ShopRound } from './engine';
import { GoodPicture, PencilPack, PlayCoin } from './pictures';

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

export function ShopApp() {
  const { active } = useProfiles();
  const stageCfg = STAGES[active.stage];

  const [tier, setTier] = useState<number>(() => getInitialTier(active.id, active.stage, 'shop'));
  const [round, setRound] = useState<ShopRound>(() => nextRound(active.id, tier));
  const [solved, setSolved] = useState(false);
  const [misses, setMisses] = useState(0);
  const [wobble, setWobble] = useState<readonly string[]>([]);
  const [picked, setPicked] = useState<readonly string[]>([]);
  /** What the last two things picked came to. */
  const [note, setNote] = useState('');
  const [showHint, setShowHint] = useState(false);
  const [sticker, setSticker] = useState<string | null>(null);
  const [sessionTick, setSessionTick] = useState(0);
  const nextTimer = useRef<number | undefined>(undefined);
  /** A grown-up or child asked for a hint this round. */
  const helped = useRef(false);

  useEffect(() => () => window.clearTimeout(nextTimer.current), []);

  const startFresh = useCallback(
    (nextTier: number, previous: ShopRound) => {
      helped.current = false;
      window.clearTimeout(nextTimer.current);
      const next = nextRound(active.id, nextTier, previous);
      setRound(next);
      setSolved(false);
      setMisses(0);
      setWobble([]);
      setPicked([]);
      setNote('');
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

  const { scene } = round;

  const miss = (ids: readonly string[]) => {
    kidSfx.gentleNudge();
    const nextMisses = misses + 1;
    setMisses(nextMisses);
    setWobble(ids);
    if (nextMisses >= stageCfg.hintAfterMisses) setShowHint(true);
    window.setTimeout(() => setWobble([]), 360);
  };

  const finish = (pause: number) => {
    setSolved(true);
    setShowHint(false);
    kidSfx.celebrate();
    setSticker(awardSticker(active.id));
    incrementSessionRound(active.id);
    setSessionTick((n) => n + 1);
    const res = recordRoundCompletion(active.id, active.stage, 'shop', misses, {
      tier: round.tier,
      key: round.key,
      stumbled: misses > 0 || helped.current,
      pickOne: true,
    });
    setTier(res.next.tier);
    nextTimer.current = window.setTimeout(() => startFresh(res.next.tier, round), pause);
  };

  const handleChoice = (choice: string) => {
    if (solved) return;
    if (scene.kind !== 'pickTwo') {
      if (choice === round.answer) finish(1800);
      else miss([choice]);
      return;
    }
    const next = picked.includes(choice) ? picked.filter((id) => id !== choice) : [...picked, choice];
    if (next.length < 2) {
      kidSfx.tap();
      setPicked(next);
      setNote('');
      return;
    }
    const sum = pairCost(scene.goods, next);
    if (sum <= scene.have) {
      setPicked(next);
      setNote(t('That makes {sum} coins. You have {left} left.', { sum, left: scene.have - sum }));
      finish(2600);
    } else {
      setPicked([]);
      setNote(t('That makes {sum} coins, but you have {have}. Try another two.', { sum, have: scene.have }));
      miss(next);
    }
  };

  const showWorking = showHint || solved;
  const right = scene.kind === 'pickTwo' ? (solved ? picked : cheapestPair(scene.goods)) : [round.answer];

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
            <small style={{ visibility: showWorking ? 'visible' : 'hidden' }}>{t('{price} each', { price: `${pack.cents / pack.count}¢` })}</small>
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
    <KidShell
      gameId="shop"
      tier={tier}
      onTierChange={(nextTier) => {
        setTier(nextTier);
        setManualTier(active.id, 'shop', nextTier);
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
      <div className="shop-card">
        <p>{round.prompt}</p>
        <ScenePicture round={round} helped={showWorking} />
        {scene.kind === 'pickTwo' && (
          <p className="shop-note" aria-live="polite">
            {note}
          </p>
        )}
      </div>

      <div className={`shop-choices shop-choices--${scene.kind}`} role="group" aria-label={t('Choices')}>
        {round.choices.map((choice) => {
          const { label, face } = look(choice);
          const isRight = right.includes(choice);
          return (
            <button
              key={choice}
              type="button"
              className={`shop-choice${solved && isRight ? ' is-right' : ''}${picked.includes(choice) ? ' is-picked' : ''}${wobble.includes(choice) ? ' is-wobble' : ''}${showHint && isRight ? ' is-hint-pulse' : ''}`}
              onClick={() => handleChoice(choice)}
              aria-label={label}
              aria-pressed={scene.kind === 'pickTwo' ? picked.includes(choice) : undefined}
            >
              {face}
            </button>
          );
        })}
      </div>
    </KidShell>
  );
}
