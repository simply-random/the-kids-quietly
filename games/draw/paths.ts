/** Everything here is drawn by us in a 300 × 300 box, as lists of points about STEP apart. */
export type Pt = readonly [x: number, y: number];
export type Stroke = readonly Pt[];

const STEP = 6;
export const distance = (a: Pt, b: Pt): number => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** The same line with points evenly spaced. Corners are kept. */
function even(points: readonly Pt[]): Stroke {
  const out: Pt[] = [points[0]];
  for (let i = 1; i < points.length; i++) {
    const from = points[i - 1];
    const to = points[i];
    const n = Math.ceil(distance(from, to) / STEP);
    for (let k = 1; k <= n; k++) out.push([from[0] + ((to[0] - from[0]) * k) / n, from[1] + ((to[1] - from[1]) * k) / n]);
  }
  return out;
}

/** Straight lines through the points given as x, y, x, y… */
export function line(...xy: number[]): Stroke {
  const points: Pt[] = [];
  for (let i = 0; i < xy.length; i += 2) points.push([xy[i], xy[i + 1]]);
  return even(points);
}

/** Part of an oval. Degrees: 0 is right, 90 is down, 180 left, 270 up. */
export function arc(cx: number, cy: number, rx: number, ry: number, from: number, to: number): Stroke {
  const n = Math.max(8, Math.ceil((Math.abs(to - from) * Math.PI * Math.max(rx, ry)) / 180 / STEP));
  return Array.from({ length: n + 1 }, (_, i): Pt => {
    const a = ((from + ((to - from) * i) / n) * Math.PI) / 180;
    return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)];
  });
}

/** A curve from a to d, pulled towards b and then c. */
export function curve(a: Pt, b: Pt, c: Pt, d: Pt): Stroke {
  const n = 24;
  return even(
    Array.from({ length: n + 1 }, (_, i): Pt => {
      const u = i / n;
      const v = 1 - u;
      const at = (k: 0 | 1) => v * v * v * a[k] + 3 * v * v * u * b[k] + 3 * v * u * u * c[k] + u * u * u * d[k];
      return [at(0), at(1)];
    }),
  );
}

/** Joins pieces into one stroke, drawn without lifting. */
export const join = (...pieces: readonly Stroke[]): Stroke => even(pieces.flat());
export const mirror = (s: Stroke): Stroke => s.map(([x, y]): Pt => [300 - x, y]);

const wave: Stroke = even(Array.from({ length: 50 }, (_, i): Pt => [45 + (210 * i) / 49, 150 - 60 * Math.sin((i / 49) * 4 * Math.PI)]));
const spiral: Stroke = even(
  Array.from({ length: 90 }, (_, i): Pt => {
    const a = (i / 89) * 2.1 * 2 * Math.PI;
    const r = 118 - 98 * (i / 89);
    return [150 + r * Math.cos(a), 150 + r * Math.sin(a)];
  }),
);

/** Level 1: wide roads from left to right, or top to bottom. */
export const ROADS: Record<string, Stroke> = {
  straight: line(45, 150, 255, 150),
  slope: line(50, 230, 250, 70),
  hill: curve([45, 215], [100, 10], [200, 10], [255, 215]),
  valley: curve([45, 85], [100, 290], [200, 290], [255, 85]),
  wave,
  zigzag: line(45, 215, 115, 85, 185, 215, 255, 85),
  stairs: line(45, 240, 115, 240, 115, 160, 185, 160, 185, 80, 255, 80),
  snake: join(curve([70, 50], [290, 50], [290, 150], [150, 150]), curve([150, 150], [10, 150], [10, 250], [230, 250])),
};

/** Level 2. */
export const SHAPES: Record<string, readonly Stroke[]> = {
  down: [line(150, 45, 150, 255)],
  across: [line(45, 150, 255, 150)],
  plus: [line(150, 50, 150, 250), line(50, 150, 250, 150)],
  cross: [line(65, 65, 235, 235), line(235, 65, 65, 235)],
  circle: [arc(150, 150, 95, 95, -90, -450)],
  square: [line(65, 65, 65, 235, 235, 235, 235, 65, 65, 65)],
  triangle: [line(150, 55, 50, 235, 250, 235, 150, 55)],
  diamond: [line(150, 45, 60, 150, 150, 255, 240, 150, 150, 45)],
  spiral: [spiral],
  loop: [join(line(40, 215, 150, 215), arc(150, 145, 70, 70, 90, -270), line(150, 215, 260, 215))],
  heart: [
    join(
      curve([150, 95], [130, 40], [45, 40], [45, 120]),
      curve([45, 120], [45, 180], [120, 220], [150, 260]),
      curve([150, 260], [180, 220], [255, 180], [255, 120]),
      curve([255, 120], [255, 40], [170, 40], [150, 95]),
    ),
  ],
};

export interface PicturePart {
  line: Stroke;
  /** Filled in once the line is there. */
  fill?: string;
  /** For the child to draw. */
  missing?: boolean;
}

const given = (l: Stroke, fill?: string): PicturePart => ({ line: l, fill });
const missing = (l: Stroke, fill?: string): PicturePart => ({ line: l, fill, missing: true });
const petal = (turn: number): Stroke => {
  const a = (turn * Math.PI) / 180;
  const at = (side: number, along: number): Pt => [
    150 + along * Math.cos(a) - side * Math.sin(a),
    115 + along * Math.sin(a) + side * Math.cos(a),
  ];
  return curve(at(-10, 24), at(-62, 92), at(62, 92), at(10, 24));
};
const ray = (turn: number): Stroke => {
  const [c, s] = [Math.cos((turn * Math.PI) / 180), Math.sin((turn * Math.PI) / 180)];
  return line(150 + 75 * c, 150 + 75 * s, 150 + 120 * c, 150 + 120 * s);
};
const halfHeart = join(curve([150, 95], [130, 40], [45, 40], [45, 120]), curve([45, 120], [45, 180], [120, 220], [150, 260]));
const topWing = join(curve([141, 140], [110, 45], [25, 25], [32, 95]), curve([32, 95], [36, 150], [100, 165], [141, 148]));
const lowWing = join(curve([141, 155], [80, 160], [40, 200], [70, 240]), curve([70, 240], [100, 265], [135, 220], [142, 175]));

/** Level 3: pictures with something left out. Later parts are drawn over earlier ones. */
export const PICTURES: Record<string, readonly PicturePart[]> = {
  butterfly: [
    given(topWing, '#d9779b'),
    given(lowWing, '#eab308'),
    missing(mirror(topWing), '#d9779b'),
    missing(mirror(lowWing), '#eab308'),
    given(arc(150, 155, 9, 62, -90, 270), '#6f6860'),
    given(curve([147, 94], [140, 70], [125, 62], [115, 62])),
    given(curve([153, 94], [160, 70], [175, 62], [185, 62])),
  ],
  heart: [given(halfHeart, '#e07a5f'), missing(mirror(halfHeart), '#e07a5f')],
  house: [
    given(line(75, 140, 75, 255, 225, 255, 225, 140), '#f7e3c5'),
    given(line(130, 255, 130, 190, 170, 190, 170, 255), '#b07d62'),
    missing(line(50, 140, 150, 45, 250, 140, 50, 140), '#e07a5f'),
  ],
  fish: [
    missing(line(195, 150, 265, 90, 265, 210, 195, 150), '#eab308'),
    given(join(curve([35, 150], [80, 70], [160, 80], [205, 150]), curve([205, 150], [160, 220], [80, 230], [35, 150])), '#3f9f9b'),
    given(arc(80, 138, 5, 5, 0, 360), '#2c2a29'),
  ],
  flower: [
    given(line(150, 145, 150, 270)),
    given(curve([150, 245], [180, 200], [220, 200], [235, 205]), '#7fae62'),
    given(petal(-90), '#d9779b'),
    given(petal(-18), '#d9779b'),
    given(petal(54), '#d9779b'),
    missing(petal(126), '#d9779b'),
    missing(petal(198), '#d9779b'),
    given(arc(150, 115, 25, 25, 0, 360), '#eab308'),
  ],
  face: [
    given(arc(150, 150, 110, 110, 0, 360), '#f6d77a'),
    given(arc(112, 120, 8, 11, 0, 360), '#2c2a29'),
    given(arc(188, 120, 8, 11, 0, 360), '#2c2a29'),
    missing(arc(150, 158, 62, 54, 170, 10)),
  ],
  boat: [
    given(line(40, 205, 260, 205, 220, 260, 80, 260, 40, 205), '#b07d62'),
    given(line(140, 205, 140, 40)),
    missing(line(150, 50, 245, 185, 150, 185, 150, 50), '#5b8def'),
  ],
  sun: [
    given(arc(150, 150, 55, 55, 0, 360), '#eab308'),
    ...[0, 90, 180, 270].map((a) => given(ray(a))),
    ...[-45, 45, 135, 225].map((a) => missing(ray(a))),
  ],
  cat: [
    missing(line(68, 120, 62, 42, 128, 82), '#f2a65a'),
    missing(line(172, 82, 238, 42, 232, 120), '#f2a65a'),
    given(arc(150, 165, 95, 88, 0, 360), '#f2a65a'),
    given(arc(115, 150, 7, 10, 0, 360), '#2c2a29'),
    given(arc(185, 150, 7, 10, 0, 360), '#2c2a29'),
    given(line(141, 180, 159, 180, 150, 190, 141, 180), '#d9779b'),
    given(curve([150, 190], [145, 212], [122, 212], [118, 200])),
    given(curve([150, 190], [155, 212], [178, 212], [182, 200])),
    given(line(20, 172, 70, 178)),
    given(line(230, 178, 280, 172)),
  ],
};

/** The lines that letters and numbers stand on: capitals, small letters, base, and tails. */
export const WRITING_LINES = [40, 125, 210] as const;

const ball = (): Stroke => arc(145, 167.5, 45, 42.5, -30, -390);
const bowl = (): Stroke => arc(150, 167.5, 45, 42.5, 180, 540);
const dot = (x: number, y: number): Stroke => [[x, y]];

/** Level 4: one common way to print each, top to bottom and left to right. */
export const LETTERS: Record<string, readonly Stroke[]> = {
  A: [line(150, 40, 85, 210), line(150, 40, 215, 210), line(108, 150, 192, 150)],
  B: [
    line(95, 40, 95, 210),
    join(line(95, 40, 145, 40), arc(145, 82.5, 45, 42.5, -90, 90), line(145, 125, 95, 125, 150, 125), arc(150, 167.5, 50, 42.5, -90, 90), line(150, 210, 95, 210)),
  ],
  C: [arc(155, 125, 70, 85, -45, -315)],
  D: [line(90, 40, 90, 210), join(line(90, 40, 130, 40), arc(130, 125, 85, 85, -90, 90), line(130, 210, 90, 210))],
  E: [line(95, 40, 95, 210), line(95, 40, 205, 40), line(95, 125, 190, 125), line(95, 210, 205, 210)],
  F: [line(95, 40, 95, 210), line(95, 40, 205, 40), line(95, 125, 190, 125)],
  G: [join(arc(150, 125, 70, 85, -45, -360), line(220, 125, 160, 125))],
  H: [line(90, 40, 90, 210), line(210, 40, 210, 210), line(90, 125, 210, 125)],
  I: [line(150, 40, 150, 210), line(110, 40, 190, 40), line(110, 210, 190, 210)],
  J: [join(line(185, 40, 185, 160), arc(140, 160, 45, 50, 0, 180))],
  K: [line(95, 40, 95, 210), line(205, 40, 95, 130, 205, 210)],
  L: [line(100, 40, 100, 210, 205, 210)],
  M: [line(80, 40, 80, 210), line(80, 40, 150, 160, 220, 40, 220, 210)],
  N: [line(90, 40, 90, 210), line(90, 40, 210, 210, 210, 40)],
  O: [arc(150, 125, 72, 85, -90, -450)],
  P: [line(95, 40, 95, 210), join(line(95, 40, 145, 40), arc(145, 85, 52, 45, -90, 90), line(145, 130, 95, 130))],
  Q: [arc(150, 125, 72, 85, -90, -450), line(165, 165, 222, 222)],
  R: [
    line(95, 40, 95, 210),
    join(line(95, 40, 145, 40), arc(145, 85, 52, 45, -90, 90), line(145, 130, 95, 130)),
    line(135, 130, 208, 210),
  ],
  S: [
    join(
      curve([205, 70], [190, 32], [97, 25], [97, 80]),
      curve([97, 80], [97, 130], [207, 115], [207, 167]),
      curve([207, 167], [207, 225], [105, 222], [92, 178]),
    ),
  ],
  T: [line(150, 40, 150, 210), line(85, 40, 215, 40)],
  U: [join(line(90, 40, 90, 145), arc(150, 145, 60, 65, 180, 0), line(210, 145, 210, 40))],
  V: [line(85, 40, 150, 210, 215, 40)],
  W: [line(60, 40, 105, 210, 150, 70, 195, 210, 240, 40)],
  X: [line(90, 40, 210, 210), line(210, 40, 90, 210)],
  Y: [line(90, 40, 150, 125), line(210, 40, 150, 125), line(150, 125, 150, 210)],
  Z: [line(90, 40, 210, 40, 90, 210, 210, 210)],
  a: [ball(), line(190, 125, 190, 210)],
  b: [line(105, 40, 105, 210), bowl()],
  c: [arc(155, 167.5, 48, 42.5, -40, -320)],
  d: [ball(), line(190, 40, 190, 210)],
  e: [join(line(107, 167.5, 193, 167.5), arc(150, 167.5, 43, 42.5, 0, -310))],
  f: [join(arc(172, 72, 32, 32, -30, -180), line(140, 72, 140, 210)), line(105, 125, 180, 125)],
  g: [ball(), join(line(190, 125, 190, 250), arc(145, 250, 45, 38, 0, 150))],
  h: [line(105, 40, 105, 210), join(arc(150, 165, 45, 40, 180, 360), line(195, 165, 195, 210))],
  i: [line(150, 125, 150, 210), dot(150, 80)],
  j: [join(line(165, 125, 165, 250), arc(130, 250, 35, 38, 0, 140)), dot(165, 80)],
  k: [line(105, 40, 105, 210), line(185, 125, 105, 172, 190, 210)],
  l: [line(150, 40, 150, 210)],
  m: [
    line(75, 125, 75, 210),
    join(arc(112, 160, 37, 35, 180, 360), line(149, 160, 149, 210)),
    join(arc(186, 160, 37, 35, 180, 360), line(223, 160, 223, 210)),
  ],
  n: [line(105, 125, 105, 210), join(arc(150, 165, 45, 40, 180, 360), line(195, 165, 195, 210))],
  o: [arc(150, 167.5, 46, 42.5, -90, -450)],
  p: [line(105, 125, 105, 290), bowl()],
  q: [ball(), line(190, 125, 190, 290)],
  r: [line(120, 125, 120, 210), arc(160, 165, 40, 40, 180, 310)],
  s: [
    join(
      curve([185, 143], [175, 118], [117, 115], [117, 146]),
      curve([117, 146], [117, 173], [187, 162], [187, 188]),
      curve([187, 188], [187, 217], [120, 217], [112, 192]),
    ),
  ],
  t: [line(150, 60, 150, 210), line(110, 125, 190, 125)],
  u: [join(line(105, 125, 105, 165), arc(147, 165, 42, 45, 180, 0), line(189, 165, 189, 125)), line(189, 125, 189, 210)],
  v: [line(100, 125, 150, 210, 200, 125)],
  w: [line(75, 125, 112, 210, 150, 135, 188, 210, 225, 125)],
  x: [line(105, 125, 195, 210), line(195, 125, 105, 210)],
  y: [line(100, 125, 152, 210), line(200, 125, 108, 290)],
  z: [line(105, 125, 195, 125, 105, 210, 195, 210)],
  0: [arc(150, 125, 60, 85, -90, -450)],
  1: [line(150, 40, 150, 210)],
  2: [join(arc(150, 92, 55, 52, 195, 390), line(198, 118, 95, 210, 210, 210))],
  3: [join(arc(145, 82.5, 50, 42.5, 210, 450), arc(145, 167.5, 55, 42.5, -90, 150))],
  4: [line(115, 40, 92, 145, 212, 145), line(180, 40, 180, 210)],
  5: [join(line(108, 40, 100, 119), arc(145, 155, 60, 55, 221, 500)), line(108, 40, 202, 40)],
  6: [join(curve([185, 45], [130, 60], [95, 110], [95, 160]), arc(148, 160, 53, 50, 180, -180))],
  7: [line(90, 40, 210, 40, 125, 210)],
  8: [
    join(
      curve([195, 72], [185, 28], [105, 30], [105, 80]),
      curve([105, 80], [105, 122], [203, 118], [203, 165]),
      curve([203, 165], [203, 225], [97, 225], [97, 165]),
      curve([97, 165], [97, 120], [195, 120], [195, 72]),
    ),
  ],
  9: [join(arc(145, 88, 50, 48, -20, -380), line(192, 72, 182, 210))],
};

export interface Character {
  word: string;
  pinyin: string;
  /** Shown to those using the app in English. */
  means: string;
  strokes: readonly Stroke[];
}

/** Level 5: simple characters, with the strokes in the order taught in mainland China. */
export const CHARACTERS: readonly Character[] = [
  { word: '一', pinyin: 'yī', means: 'one', strokes: [line(40, 150, 260, 150)] },
  { word: '二', pinyin: 'èr', means: 'two', strokes: [line(75, 95, 225, 95), line(40, 215, 260, 215)] },
  { word: '三', pinyin: 'sān', means: 'three', strokes: [line(65, 70, 235, 70), line(80, 147, 220, 147), line(40, 230, 260, 230)] },
  { word: '十', pinyin: 'shí', means: 'ten', strokes: [line(40, 130, 260, 130), line(150, 40, 150, 265)] },
  {
    word: '人',
    pinyin: 'rén',
    means: 'person',
    strokes: [curve([150, 45], [148, 130], [110, 215], [45, 255]), curve([147, 115], [165, 175], [205, 225], [260, 255])],
  },
  {
    word: '大',
    pinyin: 'dà',
    means: 'big',
    strokes: [line(45, 115, 255, 115), curve([150, 40], [150, 140], [115, 215], [45, 260]), curve([152, 120], [170, 185], [210, 235], [260, 260])],
  },
  {
    word: '小',
    pinyin: 'xiǎo',
    means: 'small',
    strokes: [line(150, 40, 150, 255, 122, 238), curve([90, 115], [80, 155], [65, 185], [45, 205]), curve([205, 115], [225, 140], [245, 170], [255, 200])],
  },
  { word: '口', pinyin: 'kǒu', means: 'mouth', strokes: [line(75, 75, 80, 225), line(75, 75, 225, 75, 220, 225), line(80, 218, 220, 218)] },
  {
    word: '日',
    pinyin: 'rì',
    means: 'sun',
    strokes: [line(90, 45, 90, 255), line(90, 45, 210, 45, 210, 255), line(90, 148, 210, 148), line(90, 250, 210, 250)],
  },
  {
    word: '月',
    pinyin: 'yuè',
    means: 'moon',
    strokes: [
      join(line(100, 45, 100, 160), curve([100, 160], [98, 210], [85, 240], [60, 262])),
      line(100, 45, 210, 45, 210, 255, 182, 240),
      line(100, 112, 210, 112),
      line(100, 178, 210, 178),
    ],
  },
  {
    word: '目',
    pinyin: 'mù',
    means: 'eye',
    strokes: [line(90, 35, 90, 265), line(90, 35, 210, 35, 210, 265), line(90, 110, 210, 110), line(90, 186, 210, 186), line(90, 260, 210, 260)],
  },
  {
    word: '田',
    pinyin: 'tián',
    means: 'field',
    strokes: [line(60, 60, 60, 245), line(60, 60, 240, 60, 240, 245), line(60, 150, 240, 150), line(150, 60, 150, 240), line(60, 240, 240, 240)],
  },
  { word: '山', pinyin: 'shān', means: 'mountain', strokes: [line(150, 45, 150, 235), line(65, 115, 65, 235, 235, 235), line(235, 115, 235, 250)] },
  {
    word: '木',
    pinyin: 'mù',
    means: 'tree, wood',
    strokes: [
      line(45, 110, 255, 110),
      line(150, 40, 150, 265),
      curve([147, 112], [125, 165], [90, 205], [45, 230]),
      curve([153, 112], [175, 165], [210, 205], [255, 230]),
    ],
  },
  {
    word: '水',
    pinyin: 'shuǐ',
    means: 'water',
    strokes: [
      line(150, 40, 150, 258, 122, 240),
      join(line(55, 110, 128, 110), curve([128, 110], [115, 165], [85, 205], [45, 230])),
      line(235, 80, 168, 132),
      curve([157, 122], [180, 175], [215, 215], [262, 235]),
    ],
  },
  {
    word: '火',
    pinyin: 'huǒ',
    means: 'fire',
    strokes: [
      line(75, 105, 98, 155),
      line(228, 92, 198, 145),
      curve([150, 40], [150, 150], [120, 220], [50, 262]),
      curve([150, 140], [170, 195], [210, 240], [255, 262]),
    ],
  },
  { word: '土', pinyin: 'tǔ', means: 'earth, soil', strokes: [line(70, 125, 230, 125), line(150, 45, 150, 245), line(40, 245, 260, 245)] },
  { word: '上', pinyin: 'shàng', means: 'up', strokes: [line(140, 45, 140, 245), line(140, 135, 220, 135), line(40, 245, 260, 245)] },
  { word: '下', pinyin: 'xià', means: 'down', strokes: [line(40, 65, 260, 65), line(145, 65, 145, 265), line(160, 125, 215, 165)] },
  {
    word: '中',
    pinyin: 'zhōng',
    means: 'middle',
    strokes: [line(65, 95, 65, 195), line(65, 95, 235, 95, 235, 195), line(65, 188, 235, 188), line(150, 35, 150, 270)],
  },
];
