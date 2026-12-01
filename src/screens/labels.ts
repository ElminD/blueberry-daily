// Display words for the play screens, kept together so they are easy to change.
import type { ScoreBand } from '../game/score';
import type { Category, Rarity } from '../levels/types';

/** Name of each Rarity tier as shown on its badge. */
export const RARITY_NAMES: Readonly<Record<Rarity, string>> = {
  1: 'Common',
  2: 'Uncommon',
  3: 'Rare',
  4: 'Legendary',
};

/** Name of each Category as shown on its badge. */
export const CATEGORY_NAMES: Readonly<Record<Category, string>> = {
  fashion: 'Fashion',
  'pop-culture': 'Pop culture',
  'reality-tv': 'Reality TV',
  animals: 'Animals',
  'game-show': 'Game shows',
  internet: 'Internet',
  blueberry: 'Stolen foods',
};

/** The short line under the score on the results screen, by band. */
export const BAND_LINES: Readonly<Record<ScoreBand, string>> = {
  low: 'A gentle warm-up. Tomorrow brings new Prompts.',
  good: 'Nicely done! Some lovely finds in there.',
  great: 'Wonderful! What a rare mind.',
};

/** "+3" style points label. */
export function pointsLabel(points: number): string {
  return `+${points}`;
}

/** "12 seconds left", rounding up so the bar never says 0 while time remains. */
export function secondsLeftLabel(timeLeftMs: number): string {
  const seconds = Math.max(0, Math.ceil(timeLeftMs / 1000));
  return `${seconds} ${seconds === 1 ? 'second' : 'seconds'} left`;
}
