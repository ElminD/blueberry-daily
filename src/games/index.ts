// The games under "More games" on the home screen, in order. See types.ts for how to add one.
import { game as groups } from './groups';
import { game as line } from './line';
import { game as mini } from './mini';
import { game as quick } from './quick';
import { game as search } from './search';
import { game as senses } from './senses';
import { game as swap } from './swap';
import { game as tune } from './tune';
import type { MiniGame } from './types';

export const ALL_GAMES: readonly MiniGame[] = [groups, quick, mini, search, swap, line, tune, senses];

/** A game with no puzzles yet stays out of the app. */
export const GAMES = ALL_GAMES.filter((game) => game.puzzles > 0);
