import { useState } from 'react';
import { MANDARIN, speakCalm, type Speech } from '../../shared/audio';
import { FreePlay, type SideProps } from '../../shared/Game';
import { t } from '../../shared/i18n';
import { WordPictureSvg } from '../../shared/WordPictures';
import { MATCH_WORDS, PICTURE_WORDS } from './engine';

const PAGE = 12;
/** One-character words first, then the longer ones. */
const WORDS = [...MATCH_WORDS, ...PICTURE_WORDS.filter((w) => !MATCH_WORDS.some((m) => m.word === w.word))];
const PAGES = Math.ceil(WORDS.length / PAGE);

/** Pictures to tap, to see and hear their words. */
export function FreeChinese({ onSay, onDone }: SideProps) {
  const [page, setPage] = useState(0);
  const [at, setAt] = useState(0);
  const word = WORDS[at];
  return (
    <FreePlay say={t('Tap any picture to hear its word and see how it is written.')} onDone={onDone}>
      <div className="chinese-card chinese-card--free">
        <WordPictureSvg picture={word.picture} size={72} />
        <span className="chinese-word" lang="zh-CN">
          {word.word}
        </span>
        <span className="chinese-pinyin">{word.pinyin}</span>
      </div>
      <div className="chinese-keys" role="group" aria-label={t('Pictures')}>
        {WORDS.slice(page * PAGE, (page + 1) * PAGE).map((w, i) => (
          <button
            key={w.word}
            type="button"
            className={`chinese-key${WORDS[at] === w ? ' is-on' : ''}`}
            aria-pressed={WORDS[at] === w}
            aria-label={w.word}
            onClick={() => {
              setAt(page * PAGE + i);
              const speech: Speech = [{ text: w.word, lang: MANDARIN }];
              onSay(speech);
              // Tapped on purpose, so it is heard even with reading aloud turned off.
              speakCalm(speech, true);
            }}
          >
            <WordPictureSvg picture={w.picture} size={44} />
          </button>
        ))}
      </div>
      <button type="button" className="tkq-btn" onClick={() => setPage((page + 1) % PAGES)}>
        {t('More pictures')}
      </button>
    </FreePlay>
  );
}
