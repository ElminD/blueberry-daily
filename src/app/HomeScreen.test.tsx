import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import { HomeScreen, type GameEntry } from './DailyScreens';

afterEach(cleanup);

const game = (name: string, status: GameEntry['status']): GameEntry => ({ name, detail: 'A short line', status });

test.each([
  ['nothing done yet', [game('A', 'new'), game('B', 'in-progress'), game('C', 'napping')], 'Blueberry, ready for today'],
  ['some done', [game('A', 'done'), game('B', 'new'), game('C', 'napping')], 'Blueberry, pleased with your progress'],
  ['every open Game done', [game('A', 'done'), game('B', 'done'), game('C', 'napping')], 'Blueberry, delighted: all done today'],
] as const)('Blueberry sits beside the day, %s', (_, games, label) => {
  render(<HomeScreen day={3} streak={1} games={[...games]} />);
  const blueberry = screen.getByRole('img', { name: label });
  expect(blueberry.closest('.daily-today')?.textContent).toContain('Day 3');
});
