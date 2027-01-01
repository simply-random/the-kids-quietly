import { useCallback, useEffect, useRef, useState } from 'react';
import { kidSfx, MANDARIN, speakCalm } from '../../shared/audio';
import { t, useLang } from '../../shared/i18n';
import { KidIcon } from '../../shared/Icons';
import { KidShell } from '../../shared/KidShell';
import { getInitialTier, nextReview, recordRoundCompletion, setManualTier } from '../../shared/mastery';
import { awardSticker, useProfiles } from '../../shared/profiles';
import { incrementSessionRound } from '../../shared/session';
import { STAGES } from '../../shared/stages';
import { Board } from './Board';
import { follow, generateDrawRound, isAstray, isDone, missesFrom, NOT_YET, type DrawRound } from './engine';
import type { Pt } from './paths';

/** Something due to come back if there is any, otherwise a fresh round. */
function nextRound(profileId: string, tier: number, previous?: DrawRound): DrawRound {
  const due = nextReview(profileId, 'draw', tier, previous?.key);
  return generateDrawRound(due?.tier ?? tier, previous?.key, Math.random, due?.key);
}

const DEMO_STEPS = 24;

export function DrawApp() {
  const lang = useLang();
  const { active } = useProfiles();
  const stageCfg = STAGES[active.stage];

  const [tier, setTier] = useState<number>(() => getInitialTier(active.id, active.stage, 'draw'));
  const [round, setRound] = useState<DrawRound>(() => nextRound(active.id, tier));
  /** Kept in a ref as well, because a finger moves several times between two renders. */
  const place = useRef({ current: 0, at: NOT_YET });
  const [{ current, at }, showPlace] = useState(place.current);
  const [demo, setDemo] = useState<number | null>(null);
  const [nudge, setNudge] = useState(false);
  const [sticker, setSticker] = useState<string | null>(null);
  const [sessionTick, setSessionTick] = useState(0);
  const finger = useRef<Pt | null>(null);
  const astray = useRef(false);
  const slips = useRef(0);
  /** Times a finger came down away from where the line goes on, since it last did get going. */
  const lost = useRef(0);
  const helped = useRef(false);
  const nextTimer = useRef<number | undefined>(undefined);
  const nudgeTimer = useRef<number | undefined>(undefined);
  const demoTimer = useRef<number | undefined>(undefined);

  const stopTimers = () => {
    window.clearTimeout(nextTimer.current);
    window.clearTimeout(nudgeTimer.current);
    window.clearInterval(demoTimer.current);
  };
  useEffect(() => stopTimers, []);

  const say = useCallback(
    (r: DrawRound, always = false) => {
      // A character is always read in Mandarin, whatever language the app is in.
      if (r.character) speakCalm(r.character.word, always || active.speechEnabled, MANDARIN);
      else speakCalm(r.prompt, always || active.speechEnabled);
    },
    [active.speechEnabled],
  );

  const moveTo = (next: { current: number; at: number }) => {
    place.current = next;
    showPlace(next);
  };

  const startFresh = useCallback(
    (nextTier: number, previous: DrawRound) => {
      stopTimers();
      const next = nextRound(active.id, nextTier, previous);
      place.current = { current: 0, at: NOT_YET };
      finger.current = null;
      astray.current = false;
      slips.current = 0;
      lost.current = 0;
      helped.current = false;
      setRound(next);
      showPlace(place.current);
      setDemo(null);
      setNudge(false);
      setSticker(null);
      say(next);
    },
    [active.id, say],
  );

  useEffect(() => {
    say(round);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** A dot runs along the line to be drawn next. */
  const showHow = () => {
    const stroke = round.strokes[place.current.current];
    if (!stroke) return;
    helped.current = true;
    window.clearInterval(demoTimer.current);
    let step = 0;
    const from = Math.max(0, place.current.at);
    setDemo(from);
    demoTimer.current = window.setInterval(() => {
      step++;
      if (step > DEMO_STEPS) {
        window.clearInterval(demoTimer.current);
        setDemo(null);
      } else {
        setDemo(Math.round(from + ((stroke.length - 1 - from) * step) / DEMO_STEPS));
      }
    }, 70);
  };

  const finish = () => {
    kidSfx.celebrate();
    if (round.character || round.kind === 'letter') {
      speakCalm(round.key, active.speechEnabled, round.character ? MANDARIN : undefined);
    }
    setSticker(awardSticker(active.id));
    incrementSessionRound(active.id);
    setSessionTick((n) => n + 1);
    const misses = missesFrom(slips.current);
    const res = recordRoundCompletion(active.id, active.stage, 'draw', misses, {
      tier: round.tier,
      key: round.key,
      stumbled: misses > 1 || helped.current,
    });
    setTier(res.next.tier);
    nextTimer.current = window.setTimeout(() => startFresh(res.next.tier, round), 2400);
  };

  const pointAgain = () => {
    setNudge(true);
    window.clearTimeout(nudgeTimer.current);
    nudgeTimer.current = window.setTimeout(() => setNudge(false), 700);
  };

  const handlePoint = (kind: 'down' | 'move' | 'up', p: Pt) => {
    const { current: n, at: before } = place.current;
    const stroke = round.strokes[n];
    if (kind === 'up' || !stroke) {
      finger.current = null;
      return;
    }
    if (kind === 'down' && demo !== null) {
      window.clearInterval(demoTimer.current);
      setDemo(null);
    }
    const now = follow(stroke, before, finger.current ?? p, p, round.reach);
    finger.current = p;

    if (now !== before) {
      astray.current = false;
      lost.current = 0;
      if (!isDone(stroke, now)) return moveTo({ current: n, at: now });
      moveTo({ current: n + 1, at: NOT_YET });
      if (n + 1 === round.strokes.length) finish();
      else kidSfx.step(n);
      return;
    }
    if (kind === 'down') {
      const far = isAstray(stroke, before, p, round.reach);
      astray.current = far;
      if (!far) return;
      slips.current++;
      lost.current++;
      pointAgain();
      if (lost.current >= stageCfg.hintAfterMisses) {
        lost.current = 0;
        showHow();
      }
    } else if (before !== NOT_YET && !astray.current && isAstray(stroke, before, p, round.reach)) {
      // Counted once each time the finger leaves, with nothing more than a glance back at the line.
      astray.current = true;
      slips.current++;
      pointAgain();
    }
  };

  const { character } = round;

  return (
    <KidShell
      gameId="draw"
      tier={tier}
      onTierChange={(nextTier) => {
        setTier(nextTier);
        setManualTier(active.id, 'draw', nextTier);
        startFresh(nextTier, round);
      }}
      onRestart={() => startFresh(tier, round)}
      onHint={showHow}
      spokenPrompt={character ? undefined : round.prompt}
      celebrationSticker={sticker}
      sessionTick={sessionTick}
    >
      {character ? (
        <div className="draw-word">
          <strong lang="zh-CN">{character.word}</strong>
          <span>
            {character.pinyin}
            {lang === 'en' && <small>{character.means}</small>}
          </span>
          <button type="button" className="kid-icon-btn" onClick={() => say(round, true)} aria-label={t('Listen again')}>
            <KidIcon name="soundOn" size={24} />
          </button>
        </div>
      ) : (
        stageCfg.showTextLabels && <p className="kid-prompt">{round.prompt}</p>
      )}
      <Board round={round} current={current} at={at} demo={demo} nudge={nudge} label={round.prompt} onPoint={handlePoint} />
    </KidShell>
  );
}
