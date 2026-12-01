import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { AWAY_MS, CHASE_MS, LemonVisit } from './LemonVisit';

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

test('on a visit she loafs until tapped, then Blueberry chases her off', () => {
  render(<LemonVisit mood="visiting" />);
  expect(screen.getByRole('img', { name: 'Lemon, loafing' })).toBeTruthy();
  expect(screen.queryByRole('img', { name: 'Blueberry, chasing Lemon' })).toBeNull();

  fireEvent.click(screen.getByRole('button', { name: 'Lemon is visiting. Tap her' }));
  expect(screen.getByRole('img', { name: 'Blueberry, chasing Lemon' })).toBeTruthy();
  expect(screen.getByRole('img', { name: 'Lemon, running off' })).toBeTruthy();
  expect(screen.getByText('Hey! My spot!')).toBeTruthy();

  act(() => {
    vi.advanceTimersByTime(CHASE_MS);
  });
  expect(screen.queryByRole('button')).toBeNull();
  expect(screen.getByRole('status').textContent).toBe("Blueberry chased Lemon off. She'll be back.");

  // A few seconds later she is back in her spot.
  act(() => {
    vi.advanceTimersByTime(AWAY_MS);
  });
  expect(screen.getByRole('img', { name: 'Lemon, loafing' })).toBeTruthy();
});

test('on a cuddle day they sleep together and a tap gets a heart', () => {
  render(<LemonVisit mood="cuddling" />);
  expect(screen.getByRole('img', { name: 'Blueberry, curled up asleep' })).toBeTruthy();
  expect(screen.getByRole('img', { name: 'Lemon, curled up asleep' })).toBeTruthy();
  expect(document.querySelector('.lemon-visit__heart')).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Blueberry and Lemon, asleep together. Tap for a heart' }));
  expect(document.querySelector('.lemon-visit__heart')).toBeTruthy();
});
