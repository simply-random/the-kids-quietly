import { t } from '../../shared/i18n';
import type { WordPicture } from '../../shared/WordPictures';

export interface PictureWord {
  word: string;
  pinyin: string;
  picture: WordPicture;
}

const sticker = (word: string, pinyin: string, id: Extract<WordPicture, { set: 'sticker' }>['id']): PictureWord => ({
  word,
  pinyin,
  picture: { set: 'sticker', id },
});
const animal = (word: string, pinyin: string, id: Extract<WordPicture, { set: 'animal' }>['id']): PictureWord => ({
  word,
  pinyin,
  picture: { set: 'animal', id },
});
const item = (word: string, pinyin: string, id: Extract<WordPicture, { set: 'item' }>['id']): PictureWord => ({
  word,
  pinyin,
  picture: { set: 'item', id },
});

/** Everyday words with a picture. Level 1 uses all of them, level 3 the one-character ones. */
export const PICTURE_WORDS: readonly PictureWord[] = [
  sticker('鱼', 'yú', 'fish'),
  sticker('树', 'shù', 'tree'),
  sticker('花', 'huā', 'flower'),
  sticker('心', 'xīn', 'heart'),
  animal('熊', 'xióng', 'bear'),
  item('猫', 'māo', 'cat'),
  item('书', 'shū', 'book'),
  item('球', 'qiú', 'ball'),
  item('船', 'chuán', 'boat'),
  item('车', 'chē', 'bus'),
  item('门', 'mén', 'door'),
  item('灯', 'dēng', 'lamp'),
  item('鼓', 'gǔ', 'drum'),
  item('蛋', 'dàn', 'egg'),
  item('山', 'shān', 'mountain'),
  item('火', 'huǒ', 'fire'),
  item('水', 'shuǐ', 'water'),
  item('雨', 'yǔ', 'rain'),
  item('云', 'yún', 'cloud'),
  item('伞', 'sǎn', 'umbrella'),
  sticker('太阳', 'tàiyáng', 'sun'),
  sticker('月亮', 'yuèliang', 'moon'),
  sticker('星星', 'xīngxing', 'star'),
  sticker('树叶', 'shùyè', 'leaf'),
  sticker('火箭', 'huǒjiàn', 'rocket'),
  animal('兔子', 'tùzi', 'bunny'),
  animal('狐狸', 'húli', 'fox'),
  animal('乌龟', 'wūguī', 'turtle'),
  animal('鲸鱼', 'jīngyú', 'whale'),
  animal('猫头鹰', 'māotóuyīng', 'owl'),
  item('杯子', 'bēizi', 'cup'),
  item('帽子', 'màozi', 'hat'),
  item('钥匙', 'yàoshi', 'key'),
  item('房子', 'fángzi', 'house'),
  item('蛋糕', 'dàngāo', 'cake'),
  item('风筝', 'fēngzheng', 'kite'),
  item('铃铛', 'língdang', 'bell'),
];

/**
 * Level 2: characters that began as drawings of the thing (象形字), so the picture explains the character.
 * Simplest and most useful first: a child starts with FIRST_MATCHES of them and meets the rest in this order.
 */
export const MATCH_WORDS: readonly PictureWord[] = [
  sticker('日', 'rì', 'sun'),
  sticker('月', 'yuè', 'moon'),
  item('山', 'shān', 'mountain'),
  item('水', 'shuǐ', 'water'),
  item('火', 'huǒ', 'fire'),
  item('人', 'rén', 'person'),
  item('口', 'kǒu', 'mouth'),
  item('手', 'shǒu', 'hand'),
  item('门', 'mén', 'door'),
  sticker('木', 'mù', 'tree'),
  item('雨', 'yǔ', 'rain'),
  sticker('鱼', 'yú', 'fish'),
  item('牛', 'niú', 'cow'),
  item('云', 'yún', 'cloud'),
  item('鸟', 'niǎo', 'bird'),
  sticker('心', 'xīn', 'heart'),
  item('田', 'tián', 'field'),
  item('羊', 'yáng', 'sheep'),
  item('耳', 'ěr', 'ear'),
  item('车', 'chē', 'bus'),
  item('马', 'mǎ', 'horse'),
  item('目', 'mù', 'eye'),
  item('米', 'mǐ', 'rice'),
  item('虫', 'chóng', 'bug'),
  item('伞', 'sǎn', 'umbrella'),
  item('竹', 'zhú', 'bamboo'),
  item('瓜', 'guā', 'melon'),
  animal('兔', 'tù', 'bunny'),
];

export const FIRST_MATCHES = 12;

/** How many of them a child meets after this many rounds at the level: two more every five rounds. */
export const matchesMet = (rounds: number): number =>
  Math.min(MATCH_WORDS.length, FIRST_MATCHES + 2 * Math.floor(Math.max(0, rounds) / 5));

/** Characters a beginner could mix up by eye or ear, so level 2 never sets them side by side. */
const SIMILAR_SHAPES = [
  '日月目田口耳', '水火木米', '水手', '人火木伞', '牛羊手', '牛车', '羊米', '马鸟', '门雨口', '云雨', '鱼雨', '鱼田',
  '山伞', '虫口', '木目',
];

export interface ToneCharacter {
  word: string;
  pinyin: string;
  /** How a grown-up would say which one they mean: "the mǎ in riding a horse". */
  context: string;
}

const tone = (word: string, pinyin: string, context: string): ToneCharacter => ({ word, pinyin, context });

/** Characters that differ only by tone. No two sound exactly alike, so the pinyin alone settles it. */
export const TONE_GROUPS: readonly (readonly ToneCharacter[])[] = [
  [tone('妈', 'mā', '妈妈的妈'), tone('马', 'mǎ', '骑马的马')],
  [tone('花', 'huā', '开花的花'), tone('画', 'huà', '画画的画')],
  [tone('鱼', 'yú', '小鱼的鱼'), tone('雨', 'yǔ', '下雨的雨')],
  [tone('书', 'shū', '看书的书'), tone('鼠', 'shǔ', '老鼠的鼠'), tone('树', 'shù', '大树的树')],
  [tone('水', 'shuǐ', '喝水的水'), tone('睡', 'shuì', '睡觉的睡')],
  [tone('天', 'tiān', '蓝天的天'), tone('田', 'tián', '种田的田')],
  [tone('猫', 'māo', '小猫的猫'), tone('毛', 'máo', '羽毛的毛'), tone('帽', 'mào', '帽子的帽')],
  [tone('汤', 'tāng', '喝汤的汤'), tone('糖', 'táng', '吃糖的糖')],
  [tone('买', 'mǎi', '买东西的买'), tone('卖', 'mài', '卖东西的卖')],
  [tone('包', 'bāo', '书包的包'), tone('抱', 'bào', '拥抱的抱')],
  [tone('灯', 'dēng', '电灯的灯'), tone('等', 'děng', '等一等的等')],
  [tone('八', 'bā', '八个苹果的八'), tone('爸', 'bà', '爸爸的爸')],
  [tone('七', 'qī', '七个苹果的七'), tone('骑', 'qí', '骑车的骑'), tone('起', 'qǐ', '起床的起')],
  [tone('国', 'guó', '中国的国'), tone('果', 'guǒ', '水果的果')],
  [tone('杯', 'bēi', '杯子的杯'), tone('北', 'běi', '北边的北')],
];

/** Words made of characters that carry their own meaning, such as fire + vehicle = train. */
export const BUILD_WORDS: readonly { word: string; pinyin: string; clue: string }[] = [
  { word: '火车', pinyin: 'huǒchē', clue: 'Train' },
  { word: '飞机', pinyin: 'fēijī', clue: 'Airplane' },
  { word: '手机', pinyin: 'shǒujī', clue: 'Cell phone' },
  { word: '电脑', pinyin: 'diànnǎo', clue: 'Computer' },
  { word: '电视', pinyin: 'diànshì', clue: 'Television' },
  { word: '电影', pinyin: 'diànyǐng', clue: 'Movie' },
  { word: '雨伞', pinyin: 'yǔsǎn', clue: 'Umbrella' },
  { word: '老师', pinyin: 'lǎoshī', clue: 'Teacher' },
  { word: '学生', pinyin: 'xuésheng', clue: 'Student' },
  { word: '学校', pinyin: 'xuéxiào', clue: 'School' },
  { word: '朋友', pinyin: 'péngyou', clue: 'Friend' },
  { word: '月亮', pinyin: 'yuèliang', clue: 'Moon' },
  { word: '太阳', pinyin: 'tàiyáng', clue: 'Sun' },
  { word: '水果', pinyin: 'shuǐguǒ', clue: 'Fruit' },
  { word: '牛奶', pinyin: 'niúnǎi', clue: 'Milk' },
  { word: '面包', pinyin: 'miànbāo', clue: 'Bread' },
  { word: '蛋糕', pinyin: 'dàngāo', clue: 'Cake' },
  { word: '生日', pinyin: 'shēngrì', clue: 'Birthday' },
  { word: '医生', pinyin: 'yīshēng', clue: 'Doctor' },
  { word: '医院', pinyin: 'yīyuàn', clue: 'Hospital' },
  { word: '书包', pinyin: 'shūbāo', clue: 'School bag' },
  { word: '铅笔', pinyin: 'qiānbǐ', clue: 'Pencil' },
  { word: '地图', pinyin: 'dìtú', clue: 'Map' },
  { word: '冰箱', pinyin: 'bīngxiāng', clue: 'Refrigerator' },
  { word: '大象', pinyin: 'dàxiàng', clue: 'Elephant' },
  { word: '熊猫', pinyin: 'xióngmāo', clue: 'Panda' },
  { word: '雪人', pinyin: 'xuěrén', clue: 'Snowman' },
  { word: '春天', pinyin: 'chūntiān', clue: 'Spring, the season' },
  { word: '彩虹', pinyin: 'cǎihóng', clue: 'Rainbow' },
  { word: '中国', pinyin: 'Zhōngguó', clue: 'China' },
  { word: '火车站', pinyin: 'huǒchēzhàn', clue: 'Train station' },
  { word: '图书馆', pinyin: 'túshūguǎn', clue: 'Library' },
];

export interface ChineseRound {
  tier: number;
  /** find: hear it, tap the picture · match: tap the character that looks the same · read: picture to character · tone: sound to character · build: make a word */
  mode: 'find' | 'match' | 'read' | 'tone' | 'build';
  /** The word or character asked for; also what comes back later if it was missed. */
  key: string;
  pinyin: string;
  picture?: WordPicture;
  clue?: string;
  /** Words to choose from, or single characters to build with. */
  choices: string[];
  /** Mandarin, read aloud. */
  spokenPrompt: string;
  textPrompt: string;
}

/** Pictures that could each be taken for the other's word. */
const SIMILAR_PICTURES = ['雨云水'];

export const looksSimilar = (a: string, b: string): boolean => SIMILAR_SHAPES.some((g) => g.includes(a) && g.includes(b));

/** Whether two words would make an unfair pair: they share a character, or their pictures look alike. */
export function isUnfairPair(a: string, b: string): boolean {
  return [...a].some((c) => b.includes(c)) || SIMILAR_PICTURES.some((g) => g.includes(a) && g.includes(b));
}

function shuffle<T>(arr: readonly T[], rng: () => number): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Tier 1 (Early 3-5): hear a word and find its picture
 * Tier 2 (Early 3-5): see a picture with its character, and tap the same character. Nothing has to be remembered.
 * Tier 3 (Emerging 5-7): choose the character for a picture
 * Tier 4 (Independent 7-9): choose the character for a sound, among others that differ by tone
 * Tier 5 (Sharp 9+): build a word from its characters
 *
 * `avoid` is the previous answer, so the same word never comes up twice in a row.
 * `want` is an earlier round's key to ask again; anything unknown is ignored.
 * `met` is how many of MATCH_WORDS level 2 draws from.
 */
export function generateChineseRound(
  tier: number,
  avoid?: string,
  rng: () => number = Math.random,
  want?: string,
  met = MATCH_WORDS.length,
): ChineseRound {
  const clamped = Math.max(1, Math.min(5, tier));
  const choose = <T extends { word: string }>(all: readonly T[]): T => {
    const options = all.filter((w) => w.word !== avoid);
    return options.find((w) => w.word === want) ?? options[Math.floor(rng() * options.length)];
  };

  if (clamped === 2) {
    const pool = MATCH_WORDS.slice(0, Math.max(FIRST_MATCHES, met));
    const entry = choose(pool);
    const others = pool.filter((w) => w !== entry && !isUnfairPair(w.word, entry.word) && !looksSimilar(w.word, entry.word));
    return {
      tier: 2,
      mode: 'match',
      key: entry.word,
      pinyin: entry.pinyin,
      picture: entry.picture,
      choices: shuffle([entry.word, shuffle(others, rng)[0].word], rng),
      spokenPrompt: `${entry.word}。找一找，哪个字一样？`,
      textPrompt: t('Find the same character'),
    };
  }

  if (clamped <= 3) {
    const pool = clamped === 1 ? PICTURE_WORDS : PICTURE_WORDS.filter((w) => w.word.length === 1);
    const entry = choose(pool);
    const choices = [entry.word];
    for (const { word } of shuffle(pool, rng)) {
      if (choices.length < 3 && !choices.some((c) => isUnfairPair(c, word))) choices.push(word);
    }
    return {
      tier: clamped,
      mode: clamped === 1 ? 'find' : 'read',
      key: entry.word,
      pinyin: entry.pinyin,
      picture: entry.picture,
      choices: shuffle(choices, rng),
      spokenPrompt: clamped === 1 ? `${entry.word}，${entry.word}在哪里？` : `哪个字是${entry.word}？`,
      textPrompt: clamped === 1 ? t('Find the picture') : t('Find the character'),
    };
  }

  if (clamped === 4) {
    const entry = choose(TONE_GROUPS.flat());
    const group = TONE_GROUPS.find((g) => g.includes(entry)) ?? [];
    const others = shuffle(TONE_GROUPS.filter((g) => g !== group).flat(), rng);
    return {
      tier: 4,
      mode: 'tone',
      key: entry.word,
      pinyin: entry.pinyin,
      choices: shuffle([...group, ...others].slice(0, 4).map((w) => w.word), rng),
      spokenPrompt: `${entry.word}，${entry.context}。`,
      textPrompt: t('Which character do you hear?'),
    };
  }

  const entry = choose(BUILD_WORDS);
  const spare = [...new Set(BUILD_WORDS.flatMap((w) => [...w.word]))].filter((c) => !entry.word.includes(c));
  return {
    tier: 5,
    mode: 'build',
    key: entry.word,
    pinyin: entry.pinyin,
    clue: entry.clue,
    choices: shuffle([...entry.word, ...shuffle(spare, rng).slice(0, 3)], rng),
    spokenPrompt: entry.word,
    textPrompt: t('Build the word'),
  };
}

/** How many right taps finish the round. */
export function tapsNeeded(round: ChineseRound): number {
  return round.mode === 'build' ? round.key.length : 1;
}

export function isRightTap(round: ChineseRound, placed: number, choice: string): boolean {
  if (placed >= tapsNeeded(round)) return false;
  return round.mode === 'build' ? round.key[placed] === choice : round.key === choice;
}
