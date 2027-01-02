import { useEffect, useState } from 'react';
import { speakCalm } from '../../shared/audio';
import { FreePlay, Stepper, type SideProps } from '../../shared/Game';
import { t } from '../../shared/i18n';
import { Blocks, FractionBar, Hundreds, Rows } from './QuizView';

/** Blocks, rows or parts to change, with what they come to. Nothing is right or wrong. */
export function FreeNumbers({ tier, speech, onSay, onDone }: SideProps) {
  const kind = tier === 13 ? 'fraction' : tier > 10 ? 'rows' : 'blocks';
  const [a, setA] = useState(kind === 'rows' ? 3 : kind === 'fraction' ? 1 : tier > 8 ? 120 : tier > 3 ? 12 : 3);
  const [b, setB] = useState(4);
  const most = tier > 8 ? 399 : tier > 6 ? 99 : 20;
  const words =
    kind === 'rows' ? `${a} × ${b} = ${a * b}` : kind === 'fraction' ? t('{n} of {d} parts', { n: a, d: b }) : String(a);

  // After a short rest, so that quick taps are not read out one by one.
  useEffect(() => {
    onSay(words);
    const timer = window.setTimeout(() => speakCalm(words, speech), 350);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [words]);

  return (
    <FreePlay say={kind === 'blocks' ? t('Change the number. What happens to the blocks?') : t('Change the numbers. What happens?')} onDone={onDone}>
      <div className="numbers-card numbers-free">
        {kind === 'rows' ? <Rows rows={a} cols={b} /> : kind === 'fraction' ? <FractionBar value={`${a}/${b}`} /> : a < 100 ? <Blocks value={a} /> : <Hundreds value={a} />}
      </div>
      <p className="teach-big">{kind === 'rows' ? `${a} × ${b} = ${a * b}` : kind === 'fraction' ? `${a}/${b}` : a}</p>
      {kind === 'rows' && (
        <>
          <Stepper label={t('Rows')} value={a} min={1} max={10} onChange={setA} />
          <Stepper label={t('In each row')} value={b} min={1} max={10} onChange={setB} />
        </>
      )}
      {kind === 'fraction' && (
        <>
          <Stepper label={t('Shaded parts')} value={a} min={0} max={b} onChange={setA} />
          <Stepper label={t('All the parts')} value={b} min={Math.max(1, a)} max={12} onChange={setB} />
        </>
      )}
      {kind === 'blocks' && (
        <>
          {most > 100 && <Stepper label={t('Hundreds')} value={a} min={0} max={most} step={100} onChange={setA} />}
          {tier > 3 && <Stepper label={t('Tens')} value={a} min={0} max={most} step={10} onChange={setA} />}
          <Stepper label={t('Ones')} value={a} min={0} max={most} onChange={setA} />
        </>
      )}
    </FreePlay>
  );
}
