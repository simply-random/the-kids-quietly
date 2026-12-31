import { useCallback, useEffect, useRef, useState } from 'react';
import { kidSfx, speakCalm } from '../../shared/audio';
import { t, tx } from '../../shared/i18n';
import { KidIcon, StickerSvg } from '../../shared/Icons';
import { KidShell } from '../../shared/KidShell';
import { getInitialTier, recordRoundCompletion, setManualTier } from '../../shared/mastery';
import { awardSticker, useProfiles } from '../../shared/profiles';
import { incrementSessionRound } from '../../shared/session';
import { createMemoryDeck, isAllMatched, isForgottenPair, memoryMisses, type MemoryDeck } from './engine';

const prompt = () => t('Find the matching pairs!');

export function MemoryApp() {
  const { active } = useProfiles();
  const [tier, setTier] = useState<number>(() =>
    getInitialTier(active.id, active.stage, 'memory'),
  );
  const [deck, setDeck] = useState<MemoryDeck>(() => createMemoryDeck(tier));
  const [flipped, setFlipped] = useState<string[]>([]);
  const [locked, setLocked] = useState(false);
  const [misses, setMisses] = useState(0);
  const [hintUid, setHintUid] = useState<string | null>(null);
  const [sticker, setSticker] = useState<string | null>(null);
  const [sessionTick, setSessionTick] = useState(0);
  /** Cards the child has already had a look at this round. */
  const seen = useRef(new Set<string>());
  const nextTimer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(nextTimer.current), []);

  const startFresh = useCallback(
    (nextTier: number) => {
      // Starting early must cancel the round already queued after a celebration, or cards about to flip back.
      window.clearTimeout(nextTimer.current);
      setDeck(createMemoryDeck(nextTier));
      seen.current.clear();
      setFlipped([]);
      setLocked(false);
      setMisses(0);
      setHintUid(null);
      setSticker(null);
      speakCalm(prompt(), active.speechEnabled);
    },
    [active.speechEnabled],
  );

  useEffect(() => {
    speakCalm(prompt(), active.speechEnabled);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleCardTap = (uid: string) => {
    if (locked) return;
    const card = deck.cards.find((c) => c.uid === uid);
    if (!card || card.matched || flipped.includes(uid)) return;

    kidSfx.tap();
    setHintUid(null);
    const nextFlipped = [...flipped, uid];
    setFlipped(nextFlipped);

    if (nextFlipped.length === 2) {
      const [firstId, secondId] = nextFlipped;
      const c1 = deck.cards.find((c) => c.uid === firstId);
      const c2 = deck.cards.find((c) => c.uid === secondId);
      if (!c1 || !c2) return;

      if (c1.pairId === c2.pairId) {
        const nextCards = deck.cards.map((c) =>
          c.pairId === c1.pairId ? { ...c, matched: true } : c,
        );
        setDeck({ ...deck, cards: nextCards });
        setFlipped([]);
        kidSfx.step(nextCards.filter((c) => c.matched).length / 2);

        if (isAllMatched(nextCards)) {
          kidSfx.celebrate();
          const earned = awardSticker(active.id);
          setSticker(earned);
          incrementSessionRound(active.id);
          setSessionTick((n) => n + 1);
          const res = recordRoundCompletion(active.id, active.stage, 'memory', memoryMisses(misses, nextCards.length / 2));
          setTier(res.next.tier);
          nextTimer.current = window.setTimeout(() => startFresh(res.next.tier), 1300);
        }
      } else {
        setLocked(true);
        if (isForgottenPair(deck.cards, seen.current, c1, c2)) setMisses((m) => m + 1);
        seen.current.add(firstId).add(secondId);
        nextTimer.current = window.setTimeout(() => {
          setFlipped([]);
          setLocked(false);
        }, 950);
      }
    }
  };

  const triggerHint = () => {
    if (flipped.length === 1) {
      const openCard = deck.cards.find((c) => c.uid === flipped[0]);
      const mate = deck.cards.find((c) => c.pairId === openCard?.pairId && c.uid !== openCard?.uid);
      if (mate) setHintUid(mate.uid);
    } else {
      const firstUnmatched = deck.cards.find((c) => !c.matched);
      if (firstUnmatched) setHintUid(firstUnmatched.uid);
    }
  };

  return (
    <KidShell
      gameId="memory"
      tier={tier}
      onTierChange={(nextTier) => {
        setTier(nextTier);
        setManualTier(active.id, 'memory', nextTier);
        startFresh(nextTier);
      }}
      onRestart={() => startFresh(tier)}
      onHint={triggerHint}
      spokenPrompt={prompt()}
      celebrationSticker={sticker}
      sessionTick={sessionTick}
    >
      <div
        className="memory-grid"
        style={{ gridTemplateColumns: `repeat(${deck.cols}, minmax(0, 1fr))` }}
      >
        {deck.cards.map((card) => {
          const isOpen = card.matched || flipped.includes(card.uid);
          const isHinted = hintUid === card.uid;
          return (
            <button
              key={card.uid}
              type="button"
              className={`memory-card${isOpen ? ' is-open' : ''}${card.matched ? ' is-matched' : ''}${isHinted ? ' is-hint-pulse' : ''}`}
              onClick={() => handleCardTap(card.uid)}
              aria-label={isOpen ? tx(card.label) : t('Hidden card')}
            >
              {isOpen ? (
                <StickerSvg id={card.pairId} size={56} />
              ) : (
                <span className="memory-back-mark" aria-hidden="true">
                  <KidIcon name="sparkle" size={28} />
                </span>
              )}
            </button>
          );
        })}
      </div>
    </KidShell>
  );
}
