// The text the Share button copies at the end of each Game: a title line with the
// Game and the day, the score (and time where the Game has one), an emoji row or
// grid, then the link. Plain functions, so every format is easy to test. Nothing
// here gives away an answer: no letters, no place names, no clue text.
import type { Rarity } from '../levels/types';
import { DIFFICULTY_NAMES, type Difficulty } from '../sudoku/difficulty';
import { formatDuration } from '../sudoku/play';
import { MAX_GUESSES, scoreGuess, type Mark } from '../word/rules';
import { WORDS } from './labels';

export const SHARE_LINK = 'https://blueberry-daily-production.up.railway.app/';

function shareText(game: string, day: number, lines: readonly string[]): string {
  return [`🫐 ${WORDS.appName}, Day ${day} · ${game}`, ...lines, SHARE_LINK].join('\n');
}

/** Any of the games in src/games/: the game writes its own lines. */
export function gameShare(name: string, day: number, lines: readonly string[]): string {
  return shareText(name, day, lines);
}

/** One square per Rarity tier, from the most obvious answer to the rarest. */
export const RARITY_EMOJI: Readonly<Record<Rarity, string>> = { 1: '🟦', 2: '🟩', 3: '🟪', 4: '🫐' };
/** A timed-out Prompt. */
export const MISS_EMOJI = '⬛';

/** Rare Answers: how deep Blueberry dove into the bag, "Dove 21/35 crackers deep", then one square per Prompt by Rarity. */
export function rareAnswersShare(
  day: number,
  results: { total: number; max: number; prompts: ReadonlyArray<{ rarity: Rarity | null }> },
): string {
  const row = results.prompts.map((prompt) => (prompt.rarity === null ? MISS_EMOJI : RARITY_EMOJI[prompt.rarity])).join('');
  return shareText(WORDS.rareAnswers, day, [`Dove ${results.total}/${results.max} crackers deep 🧀`, row]);
}

/** Sudoku: the difficulty and the time. */
export function sudokuShare(day: number, result: { difficulty: Difficulty; elapsedMs: number }): string {
  return shareText(WORDS.sudoku, day, [`🧩 ${DIFFICULTY_NAMES[result.difficulty]}, solved in ${formatDuration(result.elapsedMs)}`]);
}

const MARK_EMOJI: Readonly<Record<Mark, string>> = { right: '🟩', elsewhere: '🟨', absent: '⬛' };

/** Blueberry's Word: "3/6" or "X/6", the colored squares of each guess, and a note for the hint. */
export function wordShare(
  day: number,
  result: { answer: string; guesses: readonly string[]; solved: boolean; guessesUsed: number; hintUsed: boolean },
): string {
  const score = `${result.solved ? result.guessesUsed : 'X'}/${MAX_GUESSES}`;
  const grid = result.guesses.map((guess) =>
    scoreGuess(guess, result.answer)
      .map((mark) => MARK_EMOJI[mark])
      .join(''),
  );
  return shareText(WORDS.word, day, [score, ...grid, ...(result.hintUsed ? ["🐾 Used Blueberry's Hint"] : [])]);
}

/** The square for one Place's points: 🎯 for full marks down to ⬛ for nothing. */
export function placeEmoji(points: number): string {
  if (points >= 100) return '🎯';
  if (points >= 80) return '🟩';
  if (points >= 50) return '🟨';
  if (points >= 20) return '🟧';
  if (points > 0) return '🟥';
  return '⬛';
}

/** "1,234 km" */
function kmLabel(km: number): string {
  return `${Math.round(km).toLocaleString('en-US')} km`;
}

/** Where's Blueberry?: the total, the emoji row, then each Place's points and distance (no place names). */
export function mapShare(
  day: number,
  result: { total: number; max: number; places: ReadonlyArray<{ points: number; distanceKm: number }> },
): string {
  const row = result.places.map((place) => placeEmoji(place.points)).join('');
  const lines = result.places.map((place) => `${placeEmoji(place.points)} ${place.points} · ${kmLabel(place.distanceKm)}`);
  return shareText(WORDS.map, day, [`${result.total}/${result.max}`, row, ...lines]);
}

/** The Blueberry Show: the score, the board as a grid (one column per category), then the Final Clue. */
export function showShare(
  day: number,
  result: {
    score: number;
    correctCount: number;
    clues: ReadonlyArray<{ column: number; row: number; correct: boolean }>;
    final: { wager: number; correct: boolean };
  },
): string {
  const rows: string[][] = [];
  for (const clue of result.clues) {
    (rows[clue.row] ??= [])[clue.column] = clue.correct ? '🟩' : '⬛';
  }
  const grid = rows.map((row) => Array.from(row, (cell) => cell ?? '⬛').join(''));
  const wager = result.final.wager.toLocaleString('en-US');
  const final = result.final.correct ? `✅ Final Clue right, +${wager}` : `❌ Final Clue missed, -${wager}`;
  return shareText(WORDS.show, day, [
    `${result.score.toLocaleString('en-US')} points`,
    `Board ${result.correctCount}/${result.clues.length}`,
    ...grid,
    final,
  ]);
}

export type ShareOutcome = 'copied' | 'shared' | 'failed';

/**
 * Copies the text to the clipboard. If that fails (an old phone browser, or no
 * permission), opens the phone's share sheet instead.
 */
export async function shareResult(text: string, nav: Partial<Pick<Navigator, 'clipboard' | 'share'>> = navigator): Promise<ShareOutcome> {
  try {
    if (nav.clipboard?.writeText) {
      await nav.clipboard.writeText(text);
      return 'copied';
    }
  } catch {
    // Fall through to the share sheet.
  }
  try {
    if (nav.share) {
      await nav.share({ text });
      return 'shared';
    }
  } catch {
    // Cancelled or not allowed.
  }
  return 'failed';
}
