import type { ScoreBand } from '../game/score';

/** Blueberry's reaction to a game's points. */
export function bandFor(points: number): ScoreBand {
  return points >= 80 ? 'great' : points >= 40 ? 'good' : 'low';
}
