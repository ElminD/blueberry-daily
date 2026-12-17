# More games

Eight small daily games that sit under "More games" on the home screen. Each covers a kind of daily game the app did not have. Five-letter words, Sudoku, rare-answer trivia and map guessing are already covered, so they are not here.

| id | Name | Kind of game | Puzzles to start |
|---|---|---|---|
| `groups` | Four of a Kind | Sort 16 words into 4 hidden groups | 30 |
| `search` | Treat Trail | Themed word search that uses every letter | 30 |
| `mini` | Tiny Crossword | 5x5 crossword | 30 |
| `swap` | Word Lattice | Swap letters to fix a grid of six words | 30 |
| `senses` | Cat Senses | Five quick perception tests | made by code, 365 |
| `line` | Finish the Line | Draw how a real chart continues | 30 |
| `tune` | First Notes | Name a tune from its first notes | 30 |
| `quick` | Quick Ten | Ten fast trivia questions | 30 |

## Rules for every game

**Where it lives.** `src/games/<id>/`. Read `src/games/types.ts` first: it is the whole contract. A stub is already registered in `scores.ts` and `index.ts`, so a game only ever touches its own folder (and `scripts/games/<id>/` for a generator, if it has one). Keep the two exports: `score` in `score.ts` and `game` in `index.ts`.

- `score.ts` has no React, styles or puzzle data in it. `read` must reject anything malformed or impossible (the server runs it on what phones send).
- `index.ts` is in the main bundle. It must not import the puzzles: write the puzzle count as a number, and test that it matches. `Play` and `Result` load with `React.lazy`.
- Suggested files: `play.ts` (pure rules and the text form of a saved game), `puzzles.ts` or `puzzles.json`, `validate.ts`, `Play.tsx`, `Result.tsx`, `<id>.css`, and tests.
- `firstDay` is 12 for all of them.

**Playing.**

- One puzzle a day, one to three minutes.
- Save on every move through `onSave`. Reopening the app must land her exactly where she was, including mistakes and any running clock (a reload must not give time back). Damaged saved text starts fresh, never crashes.
- `onFinished` is called exactly once, also when a finished save is reopened and in React StrictMode.
- She always sees the answer at the end, win or lose.
- The first screen explains the game in one or two short lines, or the game is clear without it. No pop-up tutorials.
- The header has a Back button, the name and the day, like `src/word/WordLevelPlay.tsx`.

**Phones.**

- Must work on an iPhone SE (375x667) and an iPhone 14 (390x844), and down to 320 wide. The board and its controls fit without scrolling during play on 375x667 (results may scroll).
- Must work in Safari 15.4: no `Object.hasOwn`, `Array.prototype.at`, `findLast`, `structuredClone`, `color-mix()`, CSS nesting, `:has()` or container queries. Give `dvh` a `vh` fallback.
- Touch targets 44px where the board allows, never under 32. Dragging uses pointer events with `touch-action: none` on the board only, and there is always a tap way to do the same thing.
- Work with a keyboard and a screen reader: real buttons, labels, an `aria-live` line for feedback. Never show right and wrong by color alone.
- Respect Reduce Motion.

**Look.** Pixel art. Use the kit in `src/ui` and the colors, spacing and type in `src/ui/theme.css`; class names start with `g-<id>`. Blueberry reacts on the results with `<SpriteSlot kind={reactionKindFor(band)} />` from `src/app/SpriteSlot`. No new images or packages.

**Words.** Plain US English, short, kind, no em dashes. Blueberry is a male tabby who steals food (Cheez-Its, cookie cake, SunChips); Lemon is a female tortoiseshell; Coconut and Fig are the other two cats. Do not name another company's game anywhere, and do not copy puzzles, clues or wording from one. Write original ones.

**Content.** General trivia and general knowledge: history, science, geography, food, sports, music, film, books, nature, language, everyday life. A broad audience should feel at home. The players are mostly from Iowa, so now and then something about Iowa or the Midwest is welcome. About one item in eight can lean toward what the Recipient loves: animals and vet life, fashion, reality TV, game shows, the 2000s. Never name her or describe her life.

- Every fact must be true and stay true. Avoid "current", "latest", "most", records that can be broken, and anything that changes. If you are not sure of a fact, check it on the web, and if you cannot confirm it, use something else. Never guess.
- One right answer. Ask of every item: could a fair person argue for another?
- Start easy in the week and get a little harder, like a newspaper: puzzle 1 is for a Thursday (Day 12 is December 17, 2026). No trick that feels mean.
- Nothing grim, crude, political or unkind. No people known mainly for a scandal or a crime.
- No answer repeats within a game's set.

**Tests.** Rules, saving and restoring, `read` rejecting bad details, points at both ends, the share text not giving an answer away, every puzzle passing `validate.ts`, and one component test that plays a puzzle to the end. Run only your own: `npx vitest run src/games/<id>`.

**Seeing it.** `?game=<id>&puzzle=<n>` opens one puzzle on its own, with its own save.

## The games

### `groups`: Four of a Kind

Sixteen words or short names in a 4x4 grid. Find four groups of four. Pick four, press Check. Four mistakes end it.

- Say "One away" when three of four are right. A repeated wrong guess is refused and costs nothing. Shuffle and Clear buttons.
- A found group collapses into a labeled bar at the top. The four groups have a difficulty, each with its own color and pixel symbol. At the end the rest are revealed.
- Points: 100 for no mistakes, 10 off each mistake. A loss scores 10 for each group found.
- Share: one row of four squares per guess, colored by each word's true group.
- Content is the whole game. Each puzzle needs at least two honest red herrings (words that seem to fit another group), and exactly one full solution. For each word, check it against all four groups and write down in the puzzle file why it fits only one when it looks like two. At least one group in each puzzle is wordplay (words that follow or hide another word, and so on). Tiles are at most 12 letters.
- `validate.ts`: 16 different tiles, 4 by 4, label lengths, no label word inside its own tiles, no group theme used twice in the set.

### `search`: Treat Trail

A grid of letters, 6 wide and 8 tall. Every letter belongs to exactly one theme word. Words snake in any of the eight directions. One long word or phrase, the Big Treat, names the theme and touches two opposite sides.

- Drag through letters or tap them one at a time, tapping the last again to submit. Found words stay marked with a line through them; the Big Treat has its own look.
- A theme hint shows on top. Blueberry's Sniff shows the letters of one unfound word (the order is hers to find). It is free to use but costs points.
- A valid path that is not a theme word gets a kind "not on the trail" and no penalty.
- Points: 100, less 12 for each Sniff, never under 20 once finished. It cannot be lost.
- Share: one mark per word in the order found, with Sniffs marked.
- Write a generator in `scripts/games/search/` that takes a theme's words (letters adding up to 48) and fills the grid by search, then checks: each word's path is connected, paths do not cross themselves, every cell is used once, and the Big Treat touches both sides. Also check no theme word can be traced in a second place; the game should accept any path that spells a theme word only if it is the stored one, so duplicates would feel unfair.
- 6 to 8 theme words plus the Big Treat. No rude word should appear in a straight line.

### `mini`: Tiny Crossword

A 5x5 crossword with 0 to 4 black squares in a symmetric or tidy pattern. A clock counts up.

- Tap a square to select it, tap again to switch direction. The current clue shows above an on-screen keyboard, with arrows to the next clue. A physical keyboard works too.
- Typing moves to the next empty square, and Backspace steps back. When the grid is full and right it ends by itself; full but wrong says so. A Check button marks wrong squares and costs points.
- Points: 100 up to 1:00, then 1 off for each 4 seconds, never under 40; each Check is 10 off, never under 20. It cannot be lost, but a Show answers button ends it for 0.
- Share: the time, and how many Checks.
- Every across and down entry is a common word or well-known name. No crosswordese, no obscure abbreviations, no two unfamiliar words crossing. Write a filler in `scripts/games/mini/` over a word list you can vouch for, then pick the fills by hand and write fresh clues.
- `validate.ts`: every run of 3 or more is an entry with a clue, no runs of 1 or 2, every square in an entry both ways, no entry twice in a puzzle, no answer inside its clue, numbering right.

### `swap`: Word Lattice

A 5x5 grid with four holes (row and column 2 and 4 crossings), so three words across and three down. The letters are scrambled. Swap pairs to fix it.

- Drag one tile onto another, or tap one and then the other. Right place, wrong place but in this word, and not in this word are marked with color and a small symbol. A tile at a crossing is "in this word" if it belongs to either of its words; follow the usual rule for repeated letters.
- Right tiles lock.
- Every puzzle can be solved in exactly 10 swaps; 15 are allowed. Compute the true smallest number of swaps, with repeated letters, rather than trusting the scramble.
- Points: 50 for solving plus 10 for each swap left over, up to 100. A loss scores 5 for each right word.
- Share: swaps left over, and a lattice of squares.
- Words are common five-letter words. The set must have one solution: no other arrangement of the same letters into common words. Generate with a script in `scripts/games/swap/`, then look over every word for tone.

### `senses`: Cat Senses

Five quick tests of judgment, made by code from the puzzle number, each themed on the cats. A round takes about two minutes.

1. **Count**: treats show for two seconds, then say how many (12 to 40) with a slider and step buttons.
2. **Aim**: a toy mouse flies in an arc and goes behind a couch; mark where it lands.
3. **Angle**: a tail shows at some angle; set a second tail to match it from memory.
4. **Beat**: a paw taps an even beat for four beats and stops; keep tapping the next four. Show it and play it, so it works with the sound off.
5. **Halve**: cut an odd-shaped cracker into two equal areas by sliding a line.

- Each scores 0 to 100 on a smooth curve where a careful person gets 75 to 95. The day's points are the average. Show what was right next to her answer after each round.
- The same puzzle number gives everyone the same tests. A round that has been shown cannot be seen again by reloading: save before showing, and continue from the answer step.
- With Reduce Motion, Aim draws the path as still dots instead of a moving one.
- Share: five squares and the average.
- Test that every puzzle from 1 to 365 is in range and differs from its neighbors, and that the halving line has exactly one right place.

### `line`: Finish the Line

A chart of something real over time stops partway. Draw how it goes on, then see the real line.

- Three charts a day. Drag across the empty part; it can be redrawn until she presses Check. For keyboards and screen readers, a step control moves each point. Draw as SVG with pixel-style lines, labeled axes and units.
- Score each chart on the average distance between her line and the real one, as a share of the range shown. 100 is near perfect, and a flat line from the cut should usually earn something like 30 to 60. Points are the average of three.
- After each: the real line over hers, one sentence on what happened, and the source.
- Share: three squares and the average.
- 90 charts of real numbers. **Every value must come from a source you opened**, with the source name and web address in the puzzle file. Never write numbers from memory or smooth them into shape. Good places: World Bank, US Census, Bureau of Labor Statistics, NOAA and National Weather Service climate normals, NASA, USDA, EIA, Social Security baby names, Our World in Data. Only finished periods, with the last year stated.
- Pick things people have a feel for: baby names, prices, phones, snowfall by month, movie tickets, corn yields in Iowa, how many people live somewhere. 8 to 30 points each, and cut where there is a real question about what comes next. Skip deaths, disease and politics.

### `tune`: First Notes

Name a tune from its first notes. It starts with one note's worth and grows with each miss.

- Six tries: 1, 2, 4, 7, 11 and then 16 notes. Type and pick from a list, or skip to hear more.
- **Only music in the public domain in the US** (published before 1930, or traditional): folk songs, nursery rhymes, carols, marches, classical themes, hymns everyone knows. Write each melody out as notes and lengths; the app plays it as a little pixel-game sound with Web Audio. No recordings, samples or lyrics.
- Each melody needs its source and year in the puzzle file, and must be checked note by note against sheet music or an ABC or MusicXML version you opened. A wrong note ruins the game. Write down the key and meter, and test that bar lengths add up.
- Sound starts only from a tap. Create or resume the audio on that tap (Safari). Stop it when she leaves. A small falling-notes picture shows the rhythm and rise and fall, so there is something with the sound off. Say once, in small type, that the phone's silent switch mutes it.
- The list has every tune in the set plus at least 60 more, so it does not give the answer away. Accept the other names a tune goes by.
- Points: 100, 85, 70, 55, 40, 25, or 0.
- Share: six squares.
- 30 tunes most Americans would know. Holiday tunes sit near the holidays (puzzle 1 is December 17, puzzle 9 is Christmas Day, puzzle 16 is New Year's Day).

### `quick`: Quick Ten

Ten multiple-choice questions, ten seconds each, four choices.

- A Start button, then one question at a time with a timer bar. A tap locks the answer, shows right or wrong and the right choice, with one short extra fact, then Next.
- The clock is saved as a deadline: a reload does not give time back, and a question that ran out while the app was closed counts as missed.
- Points: each right answer is 7 plus up to 3 for speed (3 in the first 4 seconds, 2 by 7, then 1). Ten fast right answers are 100.
- Share: ten squares and how many were right.
- 300 questions over 30 days. Each day mixes at least six subjects, runs from easy to hard, and has at most one of them about Iowa or the Midwest. The right choice is spread evenly over the four places. Wrong choices are believable and clearly wrong, about the same length as the right one.
- Short: a question is at most 90 letters and a choice at most 28, so it can be read in ten seconds on a phone.
- Check every answer. Put a source address in the file for anything that is not common knowledge.
