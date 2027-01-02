import { useState } from 'react';
import { ENGLISH, speakCalm, type Speech } from '../../shared/audio';
import { FreePlay, type SideProps } from '../../shared/Game';
import { t } from '../../shared/i18n';
import { TalkPicture, type TalkWordId } from '../../shared/TalkPictures';
import { WordPictureSvg } from '../../shared/WordPictures';
import { pictureOf } from './engine';

/** A word for every letter. Those without a picture show the word alone. */
const WORDS = [
  'apple', 'ball', 'cat', 'dog', 'egg', 'fish', 'girl', 'hat', 'igloo', 'jam', 'kite', 'leaf', 'moon', 'night', 'owl', 'park', 'queen', 'rocket',
  'sun', 'tree', 'umbrella', 'van', 'water', 'fox', 'yes', 'zoo',
] as const;
const DRAWN: Partial<Record<(typeof WORDS)[number], TalkWordId>> = {
  apple: 'apple', dog: 'dog', girl: 'girl', night: 'night', park: 'park', umbrella: 'umbrella', water: 'water', yes: 'yes',
};
const LETTERS = [...'abcdefghijklmnopqrstuvwxyz'];

/** Any letter: its two shapes, its name, and a word with it. */
export function FreeLetters({ onSay, onDone }: SideProps) {
  const [at, setAt] = useState(0);
  const letter = LETTERS[at];
  const word = WORDS[at];
  const place = word.indexOf(letter);
  const picture = pictureOf(word);
  const drawn = DRAWN[word];
  return (
    <FreePlay say={t('Tap any letter. Do you know another word with it?')} onDone={onDone}>
      <div className="letters-card letters-card--free">
        <span className="letters-target">
          {letter.toUpperCase()}
          {letter}
        </span>
        <span className="letters-free-word">
          {picture ? <WordPictureSvg picture={picture} size={64} /> : drawn ? <TalkPicture id={drawn} size={60} /> : null}
          <span>
            {word.slice(0, place)}
            <b>{letter}</b>
            {word.slice(place + 1)}
          </span>
        </span>
      </div>
      <div className="letters-keys" role="group" aria-label={t('Letters')}>
        {LETTERS.map((l, i) => (
          <button
            key={l}
            type="button"
            className={`letters-key${i === at ? ' is-on' : ''}`}
            aria-pressed={i === at}
            aria-label={t('Letter {letter}', { letter: l })}
            onClick={() => {
              setAt(i);
              const speech: Speech = [{ text: `${l.toUpperCase()}. ${WORDS[i]}.`, lang: ENGLISH }];
              onSay(speech);
              // Tapped on purpose, so it is heard even with reading aloud turned off.
              speakCalm(speech, true);
            }}
          >
            {l}
          </button>
        ))}
      </div>
    </FreePlay>
  );
}
