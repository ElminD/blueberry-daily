import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, test } from 'vitest';
import { COCONUT_LOOK_WORDS, CoconutCorner, coconutLookOptions } from './CoconutCorner';
import { COCONUT_LOOKS, WARDROBE_STORAGE_KEY } from './wardrobeStore';

beforeEach(() => localStorage.clear());
afterEach(cleanup);

const tap = () => fireEvent.click(screen.getByRole('button', { name: "Change Coconut's look" }));

test('she starts out with her finger trap in her mouth', () => {
  render(<CoconutCorner />);
  expect(screen.getByRole('img', { name: 'Coconut sitting, wide-eyed, carrying her red and white finger trap' })).toBeTruthy();
  expect(screen.getByText('With her finger trap')).toBeTruthy();
});

test('a tap goes through every look and wraps round', () => {
  render(<CoconutCorner />);
  const seen = [screen.getByRole('button').getAttribute('data-look')];
  for (let i = 1; i < COCONUT_LOOKS.length; i++) {
    tap();
    seen.push(screen.getByRole('button').getAttribute('data-look'));
  }
  expect(seen).toEqual([...COCONUT_LOOKS]);
  expect(screen.getByRole('img', { name: 'Coconut sitting, calm' })).toBeTruthy();
  tap();
  expect(screen.getByText(COCONUT_LOOK_WORDS.toy)).toBeTruthy();
});

test('each look maps to the right hat and toy', () => {
  expect(coconutLookOptions('hat')).toMatchObject({ hat: true, toy: undefined });
  expect(coconutLookOptions('hat-toy')).toMatchObject({ hat: true, toy: 'red' });
  expect(coconutLookOptions('toy-orange')).toMatchObject({ hat: false, toy: 'orange' });
  expect(coconutLookOptions('hat-toy-orange')).toMatchObject({ hat: true, toy: 'orange' });
  expect(coconutLookOptions('none')).toMatchObject({ hat: false, toy: undefined });
});

test("her look is remembered and leaves the other cats' outfits alone", () => {
  localStorage.setItem(WARDROBE_STORAGE_KEY, JSON.stringify({ blueberry: 'tie', lemon: 'bandana', face: 'smug' }));
  const first = render(<CoconutCorner />);
  tap();
  first.unmount();
  expect(JSON.parse(localStorage.getItem(WARDROBE_STORAGE_KEY)!)).toEqual({ blueberry: 'tie', lemon: 'bandana', face: 'smug', coconut: 'hat', fig: 'harness' });
  render(<CoconutCorner />);
  expect(screen.getByText('Pink cowboy hat')).toBeTruthy();
});
