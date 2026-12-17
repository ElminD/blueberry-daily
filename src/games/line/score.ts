// How Finish the Line is read back and scored. Also runs on the server: see ../types.ts.
import type { GameScore } from '../types';

export const score: GameScore = {
  id: 'line',
  read: () => null,
  points: () => 0,
};
