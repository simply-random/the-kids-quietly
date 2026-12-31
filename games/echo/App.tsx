import { useCallback, useEffect, useRef, useState } from 'react';
import { kidSfx, PENTATONIC_NOTES, playMarimba, speakCalm } from '../../shared/audio';
import { t } from '../../shared/i18n';
import { KidIcon } from '../../shared/Icons';
import { KidShell } from '../../shared/KidShell';
import { getInitialTier, recordRoundCompletion, setManualTier } from '../../shared/mastery';
import { awardSticker, useProfiles } from '../../shared/profiles';
import { incrementSessionRound } from '../../shared/session';
import { evaluateEchoTap, generateEchoRound, type EchoRound } from './engine';

export function EchoApp() {
  const { active } = useProfiles();
  const [tier, setTier] = useState<number>(() =>
    getInitialTier(active.id, active.stage, 'echo'),
  );
  const [mode, setMode] = useState<'echo' | 'free'>('echo');
  const [round, setRound] = useState<EchoRound>(() => generateEchoRound(tier));
  const [progress, setProgress] = useState(0);
  const [litBar, setLitBar] = useState<number | null>(null);
  const [playingDemo, setPlayingDemo] = useState(false);
  const [misses, setMisses] = useState(0);
  const [hintBar, setHintBar] = useState<number | null>(null);
  const [sticker, setSticker] = useState<string | null>(null);
  const [sessionTick, setSessionTick] = useState(0);
  const timeoutsRef = useRef<number[]>([]);

  const clearTimers = () => {
    timeoutsRef.current.forEach((id) => window.clearTimeout(id));
    timeoutsRef.current = [];
  };

  useEffect(() => clearTimers, []);

  useEffect(() => {
    speakCalm(t('Tap Listen, then play it back!'), active.speechEnabled);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const playSequence = useCallback((seq: readonly number[]) => {
    clearTimers();
    setPlayingDemo(true);
    setLitBar(null);
    seq.forEach((barIdx, stepIdx) => {
      const t1 = window.setTimeout(() => {
        setLitBar(barIdx);
        playMarimba(PENTATONIC_NOTES[barIdx].freq, 0.36, 0, 0.16);
      }, stepIdx * 520 + 200);
      const t2 = window.setTimeout(() => {
        setLitBar(null);
      }, stepIdx * 520 + 520);
      timeoutsRef.current.push(t1, t2);
    });
    const endTimer = window.setTimeout(() => {
      setPlayingDemo(false);
    }, seq.length * 520 + 260);
    timeoutsRef.current.push(endTimer);
  }, []);

  const startFresh = useCallback(
    (nextTier: number, play = mode === 'echo') => {
      clearTimers();
      const next = generateEchoRound(nextTier);
      setRound(next);
      setProgress(0);
      setMisses(0);
      setHintBar(null);
      setSticker(null);
      if (play) {
        playSequence(next.sequence);
      }
    },
    [mode, playSequence],
  );

  const solved = progress >= round.sequence.length;

  const handleBarTap = (barIdx: number) => {
    // Once solved, extra taps must not restart the melody or cancel the next round.
    if (mode === 'echo' && (playingDemo || solved)) return;

    playMarimba(PENTATONIC_NOTES[barIdx].freq, 0.32, 0, 0.16);
    setLitBar(barIdx);
    window.setTimeout(() => setLitBar((cur) => (cur === barIdx ? null : cur)), 180);

    if (mode === 'free') return;

    const outcome = evaluateEchoTap(round.sequence, progress, barIdx);
    if (outcome === 'completed') {
      setProgress(round.sequence.length);
      setHintBar(null);
      const earned = awardSticker(active.id);
      incrementSessionRound(active.id);
      const res = recordRoundCompletion(active.id, active.stage, 'echo', misses);
      setTier(res.next.tier);
      const tCheer = window.setTimeout(() => {
        kidSfx.celebrate();
        setSticker(earned);
        setSessionTick((n) => n + 1);
      }, 220);
      const tNext = window.setTimeout(() => startFresh(res.next.tier), 1520);
      timeoutsRef.current.push(tCheer, tNext);
    } else if (outcome === 'correct') {
      setProgress((p) => p + 1);
      setHintBar(null);
    } else {
      kidSfx.gentleNudge();
      const nextMisses = misses + 1;
      setMisses(nextMisses);
      setProgress(0);
      if (nextMisses >= 2) {
        setHintBar(round.sequence[0]);
      }
      const tReplay = window.setTimeout(() => playSequence(round.sequence), 480);
      timeoutsRef.current.push(tReplay);
    }
  };

  const bars = PENTATONIC_NOTES.slice(0, mode === 'free' ? 6 : round.barCount);

  return (
    <KidShell
      gameId="echo"
      tier={tier}
      onTierChange={(nextTier) => {
        setTier(nextTier);
        setManualTier(active.id, 'echo', nextTier);
        startFresh(nextTier);
      }}
      onRestart={() => startFresh(tier)}
      onHint={() => {
        if (mode === 'echo' && !solved) {
          setHintBar(round.sequence[progress] ?? round.sequence[0]);
          playSequence(round.sequence);
        }
      }}
      celebrationSticker={sticker}
      sessionTick={sessionTick}
    >
      <div className="echo-mode-row" role="group" aria-label={t('Play mode')}>
        <button
          type="button"
          className={`echo-mode-btn${mode === 'echo' ? ' is-active' : ''}`}
          onClick={() => {
            if (mode === 'echo' && solved) return;
            setMode('echo');
            if (solved) startFresh(tier, true);
            else playSequence(round.sequence);
          }}
        >
          <KidIcon name="music" size={18} />
          <span>{t('Echo')}</span>
        </button>
        <button
          type="button"
          className={`echo-mode-btn${mode === 'free' ? ' is-active' : ''}`}
          onClick={() => {
            clearTimers();
            setSticker(null);
            setLitBar(null);
            setPlayingDemo(false);
            setMode('free');
          }}
        >
          <KidIcon name="piano" size={18} />
          <span>{t('Free Play')}</span>
        </button>
        {mode === 'echo' && (
          <button
            type="button"
            className="echo-mode-btn"
            onClick={() => playSequence(round.sequence)}
            disabled={playingDemo || solved}
          >
            <KidIcon name="play" size={16} />
            <span>{t('Listen')}</span>
          </button>
        )}
      </div>

      {mode === 'echo' && (
        <div className="echo-progress" aria-label={t('{n} of {total} notes', { n: progress, total: round.sequence.length })}>
          {round.sequence.map((_, i) => (
            <span key={i} className={`echo-dot${i < progress ? ' is-done' : ''}`} />
          ))}
        </div>
      )}

      <div className="xylo-stage" role="group" aria-label={t('Xylophone')}>
        {bars.map((note, idx) => {
          const height = 220 - idx * 18;
          const isLit = litBar === idx;
          const isHint = mode === 'echo' && hintBar === idx;
          return (
            <button
              key={note.id}
              type="button"
              className={`xylo-bar${isLit ? ' is-lit' : ''}${isHint ? ' is-hint-pulse' : ''}`}
              style={{ height, background: note.color }}
              onClick={() => handleBarTap(idx)}
              aria-label={note.label}
            >
              <span className="xylo-pin" />
              <span>{note.label}</span>
              <span className="xylo-pin" />
            </button>
          );
        })}
      </div>
    </KidShell>
  );
}
