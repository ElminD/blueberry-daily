import type { RoundId } from './rules';

export const GAME_NAME = 'Cat Senses';

export const ROUND_NAMES: Readonly<Record<RoundId, string>> = {
  count: 'Count',
  aim: 'Aim',
  angle: 'Angle',
  beat: 'Beat',
  halve: 'Halve',
};

export function scoreWord(score: number): string {
  if (score >= 90) return 'Whisker perfect!';
  if (score >= 75) return 'Sharp senses.';
  if (score >= 50) return 'Pretty close.';
  if (score >= 25) return 'Not quite.';
  return 'Way off, but it was tricky.';
}

export function pointsText(points: number): string {
  return points === 1 ? '1 point' : `${points} points`;
}
