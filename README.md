# The Kids, Quietly

A few calm minutes of offline play.

A standalone, 100% client-side, offline-first PWA suite designed to **grow with a child from age 3–4 through 10+**: zero ads, zero accounts, zero fail screens, warm pentatonic Web Audio, and progressive maturity stages.

Live on GitHub Pages: **https://simply-random.github.io/the-kids-quietly/**

## The Four Growth Stages

| Stage | Ages | Experience |
|---|---|---|
| **Early** | 3–5 | Picture-first Hub, simple top bar (Home, Listen, Replay), Parent Gate, zero timers, Sticker Jar |
| **Emerging** | 5–7 | Icons + short readable labels, Hint button, early math & multi-rule tiers |
| **Independent** | 7–9 | Tier switcher, deeper logic & spatial challenges |
| **Sharp** | 9+ | Full clean Hub, self-guided challenge tiers, personal milestones |

## Games Included (v1)

| App | Domain | Tiers (Age 4 → 10+) | Subpath | Local Dev |
|---|---|---|---|---|
| **Hub & Parent Corner** (`hub/`) | Launcher + Profiles + Sticker Jar + Progress + Backup | Stage-adaptive | `/` | `npm run dev:hub` (`:5290`) |
| **Pattern Train** (`games/patterns/`) | Pattern & Logic | ABAB → AABB/ABC → Missing Car → Skip-Counting → Number Sequences | `/patterns/` | `npm run dev:patterns` (`:5291`) |
| **Count & Balance** (`games/numbers/`) | Number & Quantity | Count → More & Fewer → Make 10 → Within 20 → Balance → Tens & Ones → Two-Digit Sums → Hundreds → Three-Digit Sums → Times Tables → Division → Fractions → Story Problems (14 levels) | `/numbers/` | `npm run dev:numbers` (`:5292`) |
| **Shadow & Shapes** (`games/shapes/`) | Spatial & Geometry | Shadow Match (3, 4, then 6) → Turn to Fit → Mirror Images | `/shapes/` | `npm run dev:shapes` (`:5293`) |
| **Little Memory** (`games/memory/`) | Memory & Attention | 2×2 → 2×3 → 2×4 → 3×4 → 4×4 Pairs | `/memory/` | `npm run dev:memory` (`:5294`) |
| **Sound & Echo** (`games/echo/`) | Music & Recall | Free Xylophone → 2-Note Echo → 4-Note → 6-Note Melody | `/echo/` | `npm run dev:echo` (`:5295`) |
| **Letters & Words** (`games/letters/`) | Letters & Reading | Match Letters → Big & Small → First Sounds → Rhymes → Read Words → Build Words → Read Sentences → Spell from Clues → Word Parts (9 levels) | `/letters/` | `npm run dev:letters` (`:5296`) |
| **Tick Tock** (`games/clock/`) | Time & Clocks | Match Clocks → Short Hand → O'Clock → Half & Quarter → Five Minutes → To the Minute → Minutes Later | `/clock/` | `npm run dev:clock` (`:5297`) |
| **Chinese Words** (`games/chinese/`) | Mandarin, Simplified Characters | Hear & Find → Match Characters → Read Characters → Sounds & Tones → Make Words | `/chinese/` | `npm run dev:chinese` (`:5298`) |
| **Sort & Solve** (`games/sorting/`) | Sorting & Logic | What Belongs → Odd One Out → Small Tables → Big Tables → Clues → In Order | `/sorting/` | `npm run dev:sorting` (`:5299`) |
| **Say It with Pictures** (`games/talk/`) | Communication & Feelings | Hear & Find → Feelings → What to Say → Build a Message → Who, What, Where | `/talk/` | `npm run dev:talk` (`:5300`) |
| **Story Time** (`games/story/`) | Stories & Understanding | How They Feel → What They Say → What Comes Next → Put in Order → Why It Happened | `/story/` | `npm run dev:story` (`:5306`) |
| **Coins & Rulers** (`games/measure/`) | Money & Measuring | Long & Short → Count Blocks → Name Coins → Read a Ruler → Count Coins → Making Change → Bills & Coins → Change from Bills | `/measure/` | `npm run dev:measure` (`:5302`) |
| **Little Shop** (`games/shop/`) | Money Choices | Can I Buy It? → Need or Want → Pick Two → Save Up → Better Buy → Plan the Money | `/shop/` | `npm run dev:shop` (`:5303`) |
| **Trace & Draw** (`games/draw/`) | Drawing & Writing | Follow the Road → Lines & Shapes → Finish the Picture → Letters & Numbers → Write Characters | `/draw/` | `npm run dev:draw` (`:5304`) |
| **Free Drawing** (`games/paint/`) | Drawing paper, not a game | No levels | `/paint/` | `npm run dev:paint` (`:5305`) |
| **Talking Board** (`games/board/`) | Communication tool, not a game | No levels | `/board/` | `npm run dev:board` (`:5301`) |

## Bringing Missed Items Back

In Letters & Words, Count & Balance, Tick Tock, Pattern Train, Chinese Words, Sort & Solve, Coins & Rulers, Little Shop, Trace & Draw, Story Time and Say It with Pictures, anything a child stumbles on comes back a couple of rounds later, then after longer gaps (2, 5 and 12 rounds) until it goes well three times. It never comes back twice in a row, and the Parent Corner lists what each child is still learning. The rules are in `shared/review.ts`.

## Chinese Words

Spoken by the device's own Mandarin voice, so nothing is downloaded. A device without one shows a note for grown-ups; levels 1 and 2 always show the word and its pinyin so it can be read aloud. Level 2 uses 象形字, characters that began as drawings, starting with 12 and adding two every five rounds (`MATCH_WORDS`). It only asks for the character that looks the same, so nothing has to be known beforehand; ages 3–5 stop there, and finding a character from memory starts at level 3.

## Coins & Rulers

Uses US coins, plain drawings of bills, and centimetres. The coins are in `games/measure/engine.ts` and our own drawings of their backs in `games/measure/pictures.tsx`; change both for another currency.

## Little Shop

About deciding with money, not counting it: what it can buy, needs and wants, saving, prices and plans. Young levels use play coins; later ones use cents and dollars. In Pick Two any pair the child can pay for is right. Need or Want uses only clear cases, because families differ. Stickers are never money and nothing is for sale. Grown-Ups has things to try with real money for each age (`shared/moneyTips.ts`).

## Say It with Pictures

Everyday words, feelings and polite phrases, as on a playground communication board. The words and pictures are in `shared/TalkPictures.tsx`: the device's own emoji, or drawings of our own where no emoji is clear. Do not copy symbols from a published board; those sets are copyrighted. Messages in level 4 must have the same picture order in every language.

## Story Time

Twelve short stories of four pictures each, about ordinary days: a lost teddy, a turn on the swing, a storm at night. Texts and questions are in `games/story/stories.ts`, and our own drawings in `games/story/pictures.tsx`. Feelings and things to say use the words from Say It with Pictures, which also keeps apart choices that could both be right; a story adds more under `never`. The page with a feelings question shows the feeling but never names it. The last level ends with the child telling the story aloud; nothing listens or checks.

## Trace & Draw, Free Drawing

Lines are lists of points in a 300 × 300 box (`games/draw/paths.ts`), all drawn by us. `follow` in `engine.ts` moves along a line with the finger: a wobble, a lifted finger or a cut corner is fine, jumping ahead is not. Tapping along the line works too, for children who cannot drag. Nothing is marked wrong; wandering far off only affects how soon the level changes. Ages 3–5 stop before letters. Level 5 follows mainland Chinese stroke order.

Free Drawing has no rounds or stickers, and only a time limit ends it. A child can keep up to six drawings (`shared/drawings.ts`). They stay on the device as lines, not images, and are not in backups.

## Talking Board

Tap pictures to build a message, then hear it. It has no rounds, stickers or session limit, speaks even when reading aloud is off for the games, and never saves messages. Words keep their places in `games/board/groups.ts`, so children can learn where they are: add new ones at the end. It is a simple aid, not a replacement for a communication app or a speech therapist.

## Levels and Skills

Each level practices one named skill (`skills` in `shared/stages.ts`), and the Parent Corner shows what a child is working on and doing well with. A stage sets the starting level. Three smooth rounds in a row move up; struggling moves down. Ages 3–5 move up after two smooth rounds, but no further than `earlyTopTier`, unless a grown-up picks a harder level in Grown-Ups. In pick-one games only a first-try answer counts as smooth.

Adding a level in the middle renumbers saved progress: bump `MASTERY_KEY` and `MASTERY_VERSION` in `shared/mastery.ts` and add a map to `LEVELS_MOVED`. Grown-Ups shows what US and Chinese standards expect at the child's age (`shared/standards.ts`). How the levels compare with published school standards is in [docs/standards.md](docs/standards.md).

## All Levels

The All Levels button on the home page lists every level of every game that is not hidden (`hub/LevelsPage.tsx`). Under 7 it is behind the grown-up check. A level opened there has `#level=N` in its address; its rounds earn stickers and count toward the session, but leave the child's level, history and missed items alone (`shared/practice.ts`).

## Teaching

Every game with levels teaches before it asks. What a game teaches is in its `teach.ts`, and `shared/Game.tsx` runs the rounds, lessons, hints and explanations:

- **Lesson** (`shared/Lesson.tsx`): a few steps to watch and one to do, shown the first time a child reaches a level (`taught` in `shared/mastery.ts`), and again from Show Me. It is never scored and can be skipped. Levels opened from All Levels do not start with one.
- **Mistakes** say what went wrong, without the answer.
- **Hints** go from where to look, to how to work it out, to the answer.
- **Right answers** say why before the next round.
- **Free play**, where it helps: a clock to turn, coins to add up, blocks to flip. Nothing is right or wrong there.
- **Grown-Ups** shows one thing to say and one to try for the child's current level (`shared/helpTips.ts`).

Texts always show, even at 3–5, so a grown-up can read them aloud.

## Calm Endings

A session ends after 5 rounds unless a parent picks 3, 8, a time (5 to 30 minutes) or unlimited, and suggests something to do off-screen (`shared/endings.ts`). A new session starts after an hour's break; closing the app does not start one (`shared/session.ts`).

Time counts only while a game or Free Drawing is on the screen (`shared/CalmEnding.tsx`). When it is up, a round that has started can be finished, for two more minutes at most. Free Drawing stops at once and offers to keep the drawing. Talking Board is never counted or closed.

A session is shared by all games. The home page shows the time left without counting it, and closes the games once the session is over, until a grown-up adds more or an hour has passed.

## Languages

English and Simplified Chinese, chosen under Grown-Ups (a new device follows its own language). Letters & Words always teaches English and Chinese Words always teaches Mandarin; only their instructions change.

Wrap visible text in `t('English text')` from `shared/i18n.ts`; the type check fails until `shared/locales/zh.ts` has it. To add a language, copy `zh.ts`, type it as `Record<TextKey, string>`, and list it in `LANGUAGES` and `TEXTS`.

## Older Browsers and Kindle

`vite.compat.ts` keeps the app working in older browsers, such as a Kindle's: the main code runs from Chrome 64 on, a separate copy loads only in browsers older than that, and flex spacing gets a margin fallback. If a page still cannot start, it says so after 20 seconds and shows the error and the browser's name, which is what to look at first. A Kindle gets the E-Ink theme by itself.

## Run & Build Locally

```bash
npm install
npm test                    # Run Vitest unit tests across all game engines & shared core
npm run build:hub:all       # Build unified Hub + all 14 games + the talking board and free drawing + offline sw.js into dist-hub/
npm run preview:hub         # Preview the unified dist-hub/ bundle locally
```
