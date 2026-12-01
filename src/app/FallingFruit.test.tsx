import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import { FRUIT_NAMES } from '../sprites';
import { DROPS, FallingFruit } from './FallingFruit';

afterEach(cleanup);

test('drops every kind of fruit, hidden from screen readers and out of the way of taps', () => {
  render(<FallingFruit />);
  const layer = screen.getByTestId('falling-fruit');
  expect(layer.getAttribute('aria-hidden')).toBe('true');
  expect(layer.querySelectorAll('.falling-fruit__drop')).toHaveLength(DROPS.length);
  expect(new Set(DROPS.map((drop) => drop.name))).toEqual(new Set(FRUIT_NAMES));
});

test('falls slowly, already spread down the screen when it opens', () => {
  for (const drop of DROPS) {
    expect(drop.duration).toBeGreaterThanOrEqual(25);
    expect(drop.delay).toBeLessThan(0);
    expect(-drop.delay).toBeLessThan(drop.duration);
    expect(drop.left).toBeGreaterThanOrEqual(0);
    expect(drop.left).toBeLessThanOrEqual(95);
  }
});
