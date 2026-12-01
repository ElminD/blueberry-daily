import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { CAT_SCENES, CatScene, RETURN_MS, catSceneFor } from './CatScene';
import { CHASE_MS } from './LemonVisit';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

test('the scenes take turns, starting with the hangout on day 1', () => {
  expect([1, 2, 3, 4, 5, 6, 7].map(catSceneFor)).toEqual([...CAT_SCENES, 'hangout']);
});

test('the hangout has Lemon, Coconut and Fig to tap', () => {
  render(<CatScene day={1} />);
  expect(screen.getByRole('button', { name: 'Lemon is visiting. Tap her' })).toBeTruthy();
  expect(screen.getByRole('button', { name: "Change Coconut's look" })).toBeTruthy();
  expect(screen.getByRole('button', { name: "Change Fig's outfit" })).toBeTruthy();
});

test('the cuddle puddle has all four cats and a tap gets a heart', () => {
  render(<CatScene day={2} />);
  for (const name of ['Coconut, loafing', 'Blueberry, curled up asleep', 'Lemon, curled up asleep', 'Fig, loafing']) {
    expect(screen.getByRole('img', { name })).toBeTruthy();
  }
  expect(document.querySelector('.cat-scene__heart')).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'A cuddle puddle of all four cats. Tap for a heart' }));
  expect(document.querySelector('.cat-scene__heart')).toBeTruthy();
});

test('some days Blueberry is asleep belly up between the sisters', () => {
  render(<CatScene day={3} />);
  expect(screen.getByRole('img', { name: 'Blueberry, asleep belly up' })).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Blueberry, asleep belly up. Tap for a belly rub' }));
  expect(document.querySelector('.cat-scene__heart')).toBeTruthy();
  expect(screen.getByRole('button', { name: "Change Coconut's look" })).toBeTruthy();
});

test('every scene draws', () => {
  for (let day = 1; day <= CAT_SCENES.length; day += 1) {
    const { container, unmount } = render(<CatScene day={day} />);
    expect(container.querySelectorAll('svg').length).toBeGreaterThan(1);
    unmount();
  }
});

test('in the hangout a chase clears the row, then Blueberry comes back and sleeps there', () => {
  vi.useFakeTimers();
  render(<CatScene day={1} />);
  fireEvent.click(screen.getByRole('button', { name: 'Lemon is visiting. Tap her' }));
  expect(document.querySelector('.cat-scene__row--running')).toBeTruthy();
  expect(screen.getByRole('img', { name: 'Blueberry, chasing Lemon' })).toBeTruthy();

  act(() => {
    vi.advanceTimersByTime(CHASE_MS);
  });
  expect(screen.getByRole('img', { name: 'Blueberry, strolling back' })).toBeTruthy();
  expect(screen.queryByRole('button')).toBeNull();

  act(() => {
    vi.advanceTimersByTime(RETURN_MS);
  });
  expect(screen.getByRole('img', { name: 'Blueberry, curled up asleep' })).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Blueberry, asleep in the spot he won. Tap for a heart' }));
  expect(document.querySelector('.cat-scene__heart')).toBeTruthy();
});
