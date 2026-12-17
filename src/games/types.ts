// What a game in src/games/ has to provide. The app does the rest: its tile on the home screen,
// earlier days, resuming, recording the first finish, replays, accounts, leaderboard points and the
// Share button. A game is a folder with:
//
//   score.ts   a GameScore: reads a finished result and says what it is worth. The server imports
//              this too, so it must not pull in React, styles or the puzzles.
//   index.ts   a MiniGame: the score plus its name, words and lazily loaded screens.
//
// and one line in each of scores.ts and index.ts next to this file.
import type { ComponentType, ReactNode } from 'react';

/** How a game's finished result is read back and scored. `D` is the game's own plain-JSON detail of a finished play. */
export interface GameScore<D = any> {
  /** Short and permanent: it names saves and leaderboard rows. Lower-case letters and dashes. */
  id: string;
  /** Checks a stored or received detail. Null when it is damaged or could not have happened. */
  read(detail: unknown): D | null;
  /** 0 to 100, from the detail alone. Every game is worth the same on the leaderboard. */
  points(detail: D): number;
}

export interface GamePlayProps {
  day: number;
  /** Which puzzle to play: 1 for the game's first day, and up from there. */
  puzzle: number;
  /** What `onSave` was last given for this day, to pick up where she left off. Null for a fresh start. */
  saved: string | null;
  /** Keep this text for the day. Call it on every move. */
  onSave: (text: string) => void;
  /** Call once, with the detail of the finished play. Wait for any last animation first. */
  onFinished: (detail: unknown) => void;
  /** Leaves the puzzle. Her place is kept by onSave. */
  onBack: () => void;
}

export interface GameResultProps<D = any> {
  day: number;
  puzzle: number;
  detail: D;
  /** From the points: below 40 low, 80 and up great. Pick Blueberry's reaction with reactionKindFor. */
  band: 'low' | 'good' | 'great';
  /** The Share, photo and Back area. Show it last. */
  footer: ReactNode;
}

export interface MiniGame<D = any> extends GameScore<D> {
  name: string;
  /** A few words under the name on its tile: "Sort 16 words into 4". */
  line: string;
  /** The Daily Level day its first puzzle is for. */
  firstDay: number;
  /** How many puzzles there are, one a day. 0 keeps the game out of the app. */
  puzzles: number;
  /** The badge for a finished day: "4 of 4", "Solved in 1:20". */
  label(detail: D): string;
  /** The lines of the Share text between the title and the link. Never give an answer away. */
  share(detail: D): string[];
  /** Load both with React.lazy, so the puzzles stay out of the main bundle. */
  Play: ComponentType<GamePlayProps>;
  Result: ComponentType<GameResultProps<D>>;
}
