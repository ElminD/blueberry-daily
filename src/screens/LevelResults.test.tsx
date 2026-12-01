import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import { reduce, selectResults, startLevel, type PlayEvent } from '../game/play';
import { makeLevel } from '../levels/test-level';
import { Button } from '../ui';
import { LevelResults } from './LevelResults';

afterEach(cleanup);

/** Plays the sample Level: six answers and one timeout, 14 points of 35. */
function playedResults() {
  const events: PlayEvent[] = [];
  for (const answer of ['Whippet', 'Chanel', 'Cheshire', null, 'Folklore', 'Maru', 'Tuna']) {
    events.push(answer === null ? { type: 'tick', elapsedMs: 30_000 } : { type: 'submit', text: answer });
    events.push({ type: 'next' });
  }
  return selectResults(events.reduce(reduce, startLevel(makeLevel(1))));
}

test('shows the total, the band line and Blueberry’s Score Reaction', () => {
  render(<LevelResults results={playedResults()} />);
  expect(screen.getByText('of 35', { exact: false }).textContent).toBe('14 of 35');
  // 14 of 35 is 40 percent: a "good" band.
  expect(screen.getByText('Nicely done! Halfway to the cheese dust.')).toBeTruthy();
  const reaction = screen.getByRole('img', { name: "Blueberry's Score Reaction: good" });
  expect(reaction.querySelectorAll('rect').length).toBeGreaterThan(0);
  expect(reaction.closest('[data-kind]')?.getAttribute('data-kind')).toBe('reaction-good');
});

test('the fruit in the header are decorative and leave the heading alone', () => {
  render(<LevelResults results={playedResults()} />);
  expect(screen.getByRole('heading', { level: 1, name: 'Level complete' })).toBeTruthy();
  // A screen reader hears two images: the Score Reaction and the bag he dove into.
  expect(screen.getAllByRole('img')).toHaveLength(2);
  expect(document.querySelectorAll('.results-fruit[aria-hidden="true"]')).toHaveLength(2);
});

test('lists each Prompt with her answer, tier and points, or Time’s up', () => {
  render(<LevelResults results={playedResults()} />);
  const items = screen.getAllByRole('article');
  expect(items).toHaveLength(7);

  const first = within(items[0]!);
  expect(first.getByText('Whippet')).toBeTruthy();
  expect(first.getByText('+3')).toBeTruthy();

  const timedOut = within(items[3]!);
  expect(timedOut.getByText("Time's up")).toBeTruthy();
  expect(timedOut.getByText('+0')).toBeTruthy();
});

test('shows up to three rarest answers she could have given', () => {
  render(<LevelResults results={playedResults()} />);
  const first = within(screen.getAllByRole('article')[0]!);
  expect(first.getByText('Rarest answers')).toBeTruthy();
  // Whippet was hers, so the rarest others are the two Legendary ones and the next Rare one.
  expect(first.getByText('Otterhound')).toBeTruthy();
  expect(first.getByText('Lagotto Romagnolo')).toBeTruthy();
  expect(first.getByText('Shiba Inu')).toBeTruthy();
  expect(first.queryByText('Basenji')).toBeNull();
  expect(first.getAllByText('One in a blueberry')).toHaveLength(2);
});

test('renders the footer action passed in by the parent', () => {
  render(<LevelResults results={playedResults()} footer={<Button>Done</Button>} />);
  expect(screen.getByRole('button', { name: 'Done' })).toBeTruthy();
});

test('shows the dive: Blueberry in the bag at her score, with how deep he got', () => {
  const results = playedResults();
  render(<LevelResults results={results} />);
  const bag = screen.getByRole('img', { name: `Blueberry in the Cheez-It bag, ${results.total} crackers deep of ${results.max}` });
  expect(bag.getAttribute('data-depth')).toBe(String(results.total));
  expect(screen.getByText(`Blueberry dove ${results.total} crackers deep`)).toBeTruthy();
});
