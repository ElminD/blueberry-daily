// Every game's scoring, for the progress record and the server. No React here: see types.ts.
import { score as groups } from './groups/score';
import { score as line } from './line/score';
import { score as mini } from './mini/score';
import { score as quick } from './quick/score';
import { score as search } from './search/score';
import { score as senses } from './senses/score';
import { score as swap } from './swap/score';
import { score as tune } from './tune/score';
import type { GameScore } from './types';

export const GAME_SCORES: readonly GameScore[] = [groups, quick, mini, search, swap, line, tune, senses];
