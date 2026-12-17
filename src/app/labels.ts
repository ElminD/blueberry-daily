// Display words for the daily flow, kept together so they are easy to change.
import { dateForDay } from '../daily/calendar';
import type { DayResult, MapDayResult, ShowDayResult, SudokuResult, WordDayResult } from '../daily/progress';
import { DIFFICULTY_NAMES, type Difficulty } from '../sudoku/difficulty';
import { formatDuration } from '../sudoku/play';

/** "Sunday, December 6" for a day number. */
export function dayDateLabel(day: number): string {
  return dateForDay(day).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
}

/** "14 of 35" for a saved result, or "Not played". */
export function savedScoreLabel(result: DayResult | null): string {
  return result ? `${result.total} of ${result.max}` : 'Not played';
}

/** "Solved in 12:34" for a saved Sudoku result. */
export function sudokuTimeLabel(result: Pick<SudokuResult, 'elapsedMs'>): string {
  return `Solved in ${formatDuration(result.elapsedMs)}`;
}

/** "Solved in 4", "Not solved", with " · hint" when Blueberry's hint was used. */
export function wordResultLabel(result: Pick<WordDayResult, 'solved' | 'guessesUsed' | 'hintUsed'>): string {
  const base = result.solved ? `Solved in ${result.guessesUsed}` : 'Not solved';
  return result.hintUsed ? `${base} · hint` : base;
}

/** "372 of 500" for a saved Where's Blueberry? result. */
export function mapScoreLabel(result: Pick<MapDayResult, 'total' | 'max'>): string {
  return `${result.total} of ${result.max}`;
}

/** "1,400 points" for a saved Blueberry Show result. */
export function showScoreLabel(result: Pick<ShowDayResult, 'score'>): string {
  return `${result.score.toLocaleString('en-US')} points`;
}

/** "Easy 9x9 Sudoku" */
export function sudokuDetail(difficulty: Difficulty): string {
  return `${DIFFICULTY_NAMES[difficulty]} 9x9 Sudoku`;
}

export const WORDS = {
  appName: 'Blueberry Daily',
  countdownLine: 'Something is coming on December 6',
  rareAnswers: 'Rare Answers',
  sudoku: 'Sudoku',
  word: "Blueberry's Word",
  map: "Where's Blueberry?",
  show: 'The Blueberry Show',
  promptsLine: '7 Prompts, 30 seconds each',
  wordLine: 'Find the word in 6 guesses',
  mapLine: '5 places on the world map',
  showLine: 'Nine clues and a final wager',
  play: 'Play',
  continue: 'Continue',
  seeResults: 'See results',
  notStarted: 'Not started',
  inProgress: 'In progress',
  notPlayed: 'Not played',
  earlierDays: 'Earlier days',
  moreGames: 'More games',
  back: 'Back',
  playAgain: 'Play again',
  nextUnlock: 'The next Daily Level unlocks tomorrow.',
  nappingHeading: 'Blueberry is napping',
  nappingLine: 'A new Daily Level is coming soon.',
  gameNappingLine: 'Blueberry is napping. A new one is coming soon.',
  replayNote: "Replays don't change your score",
  sudokuReplayNote: "Replays don't change your time",
  wordReplayNote: "Replays don't change your result",
  noEarlierDays: 'No earlier Daily Levels yet.',
} as const;

export function streakLabel(streak: number): string {
  return `${streak}-day streak`;
}
