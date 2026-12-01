// Everything Blueberry says while hosting, kept together so it is easy to change.
// Picks are deterministic (by day or clue number), so a resumed play says the same thing.
import type { ReactionName } from '../sprites';
import type { Category } from '../levels/types';
import type { ShowBand } from './play';

export const SHOW_NAME = 'The Blueberry Show';

/** Category names on the board badges. */
export const SHOW_CATEGORY_NAMES: Readonly<Record<Category, string>> = {
  fashion: 'Fashion',
  'pop-culture': 'Pop culture',
  'reality-tv': 'Reality TV',
  animals: 'Animals',
  'game-show': 'Game shows',
  internet: 'Internet',
  blueberry: 'Blueberry',
};

export interface HostLine {
  text: string;
  reaction: ReactionName;
}

const WELCOMES: readonly string[] = [
  "Welcome back to The Blueberry Show! I'm your host, Blueberry, freshly groomed and ready to roll.",
  'Lights, camera, catnip! Welcome to another episode of The Blueberry Show.',
  "Good evening and welcome! Your host Blueberry here, tie straightened, whiskers combed.",
  'The studio audience is one cat, and he is thrilled. Welcome to The Blueberry Show!',
  "It's showtime! I've cleared the counter, mostly. Let's play.",
  "Welcome, welcome! Tonight's board is fresh out of the oven. Paws off, it's yours.",
];

/** Blueberry's opening line. Day 1 is the Birthday episode. */
export function welcomeLine(day: number): HostLine {
  if (day === 1) {
    return {
      text: "Happy Birthday, and welcome to a very special episode of The Blueberry Show! I'm your host, Blueberry, in my finest tie. Tonight's contestant: the birthday girl herself!",
      reaction: 'awe',
    };
  }
  return { text: WELCOMES[(day - 2 + WELCOMES.length) % WELCOMES.length]!, reaction: 'blissful' };
}

export const RULES_LINE =
  'Pick any clue on the board. Bigger numbers mean harder clues. After all nine, there is one final clue, and you can wager your points on it.';

const RIGHT: readonly HostLine[] = [
  { text: 'Purr-fect!', reaction: 'blissful' },
  { text: 'Correct! Paws up!', reaction: 'awe' },
  { text: 'Nailed it. I knew you would.', reaction: 'smug' },
  { text: "Meow-velous! That's right!", reaction: 'blissful' },
  { text: "Right answer! I'm impressed.", reaction: 'awe' },
];

const WRONG: readonly HostLine[] = [
  { text: 'Not quite! Here is the answer.', reaction: 'sad' },
  { text: 'Oh no, so close!', reaction: 'wide-eyed' },
  { text: 'Hiss. Not that one.', reaction: 'pounce' },
  { text: 'Nope! But I still like you.', reaction: 'goofy' },
  { text: 'Not this time.', reaction: 'unimpressed' },
];

/** What Blueberry says when the answer is revealed. */
export function revealLine(correct: boolean, clueNumber: number, day: number): HostLine {
  const lines = correct ? RIGHT : WRONG;
  return lines[(clueNumber + day) % lines.length]!;
}

export const WAGER_LINE = 'Get it right and your wager is added. Get it wrong and it is taken away. How bold are you feeling?';
export const LOW_SCORE_WAGER_LINE = 'Your score is under 300, so I am letting you wager up to 300. The house is feeling generous.';

const BAND_LINES: Readonly<Record<ShowBand, HostLine>> = {
  low: { text: "Every great show has a cliffhanger. I'll see you tomorrow for a comeback!", reaction: 'goofy' },
  good: { text: 'What a show! The audience (me) is very impressed.', reaction: 'smug' },
  great: { text: 'A champion! Take a bow, superstar. I would even share my snacks. Almost.', reaction: 'awe' },
};

/** Blueberry's Score Reaction on the results screen. */
export function closingLine(band: ShowBand, day: number): HostLine {
  const line = BAND_LINES[band];
  return day === 1 ? { ...line, text: `${line.text} Happy Birthday!` } : line;
}

/** Button labels and short words. */
export const WORDS = {
  start: "Let's play!",
  next: 'Next',
  toFinal: 'On to the final clue',
  seeResults: 'See my results',
  done: 'Done',
  back: 'Back',
  score: 'Score',
  wagerTitle: 'Final clue',
  yourWager: 'Your wager',
  allIn: 'All in',
  double: 'Double Blueberry',
  nothing: 'Nothing',
  correctMark: 'Correct answer',
  yourPick: 'Your pick',
  right: 'Right',
  wrong: 'Wrong',
};

export function pointsLabel(points: number): string {
  return points.toLocaleString('en-US');
}

/** What Blueberry says when she uncovers the Double Blueberry. */
export const DOUBLE_LINE = 'You found the Double Blueberry! Wager before you see the clue. Right wins it, wrong loses it.';
export const DOUBLE_CLUE_LINE = 'Double Blueberry! Everything you wagered is riding on this one.';

/** His lead-in to each Category as he announces the board: "First up", "Then", "And finally". */
export function announceLead(step: number, count: number): string {
  if (step === 0) return "Today's Categories! First up:";
  return step >= count - 1 ? 'And finally:' : 'Then:';
}
