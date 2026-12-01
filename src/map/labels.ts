// Words for "Where's Blueberry?", kept together so they are easy to change.
import type { ScoreBand } from '../game/score';

/** The game's name as shown to her. */
export const MAP_GAME_NAME = "Where's Blueberry?";

/** A short line on the reveal, by how close the guess was. */
export function pointsWord(points: number): string {
  if (points >= 100) return 'Right on the spot!';
  if (points >= 80) return 'So close!';
  if (points >= 50) return 'Not bad at all.';
  if (points > 0) return 'A bit of a wander.';
  return 'Blueberry got lost too.';
}

/** The line under the total on the results screen, by band. */
export const MAP_BAND_LINES: Readonly<Record<ScoreBand, string>> = {
  low: 'A scenic route today. Blueberry enjoyed the trip.',
  good: 'Nice navigating! Blueberry is quietly impressed.',
  great: 'Wonderful! You found Blueberry everywhere.',
};
