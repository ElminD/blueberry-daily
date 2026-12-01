import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, test } from 'vitest';
import { LEMON_OUTFIT_NAMES, OUTFIT_NAMES, REACTION_NAMES } from '../sprites';
import { FACE_WORDS, WARDROBE_STORAGE_KEY, Wardrobe } from './Wardrobe';

beforeEach(() => localStorage.clear());
afterEach(cleanup);

const cat = (name: string) => screen.getByRole('region', { name });
const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));

test('shows both cats, Blueberry amazed, no outfits to start', () => {
  render(<Wardrobe />);
  expect(within(cat('Blueberry')).getByRole('img', { name: 'Blueberry sitting, awe' })).toBeTruthy();
  expect(within(cat('Lemon')).getByRole('img', { name: 'Lemon sitting, calm' })).toBeTruthy();
  expect(within(cat('Blueberry')).getByText('Amazed, no outfit')).toBeTruthy();
  expect(within(cat('Lemon')).getByText('No outfit')).toBeTruthy();
});

test('tapping Blueberry goes through every outfit and wraps round', () => {
  render(<Wardrobe />);
  click("Change Blueberry's outfit");
  expect(screen.getByRole('img', { name: 'Blueberry sitting, awe, wearing a navy tie' })).toBeTruthy();
  for (let i = 1; i < OUTFIT_NAMES.length; i++) click("Change Blueberry's outfit");
  expect(within(cat('Blueberry')).getByText('Amazed, christmas sweater')).toBeTruthy();
  click("Change Blueberry's outfit");
  expect(within(cat('Blueberry')).getByText('Amazed, no outfit')).toBeTruthy();
});

test("the arrows go through Blueberry's faces, keeping his outfit", () => {
  render(<Wardrobe />);
  click("Change Blueberry's outfit");
  click("Blueberry's next face");
  expect(screen.getByRole('img', { name: 'Blueberry sitting, blissful, wearing a navy tie' })).toBeTruthy();
  for (let i = 1; i < REACTION_NAMES.length; i++) click("Blueberry's next face");
  expect(within(cat('Blueberry')).getByText('Amazed, tie')).toBeTruthy();
  click("Blueberry's previous face");
  click("Blueberry's previous face");
  expect(within(cat('Blueberry')).getByText(`${FACE_WORDS.calm}, tie`)).toBeTruthy();
});

test('tapping Lemon changes only her outfit', () => {
  render(<Wardrobe />);
  for (let i = 0; i < LEMON_OUTFIT_NAMES.length; i++) click("Change Lemon's outfit");
  expect(screen.getByRole('img', { name: 'Lemon sitting, calm, wearing a pink cowboy hat' })).toBeTruthy();
  expect(within(cat('Blueberry')).getByText('Amazed, no outfit')).toBeTruthy();
});

test('remembers outfits and face, and ignores a broken or unknown save', () => {
  const first = render(<Wardrobe />);
  click("Change Blueberry's outfit");
  click("Blueberry's previous face");
  click("Change Lemon's outfit");
  first.unmount();
  expect(JSON.parse(localStorage.getItem(WARDROBE_STORAGE_KEY)!)).toEqual({ blueberry: 'tie', lemon: 'tie', face: 'wide-eyed', coconut: 'toy', fig: 'harness' });

  render(<Wardrobe />);
  expect(within(cat('Blueberry')).getByText('Wide-eyed, tie')).toBeTruthy();
  expect(within(cat('Lemon')).getByText('Tie')).toBeTruthy();
  cleanup();

  localStorage.setItem(WARDROBE_STORAGE_KEY, '{"blueberry":"tuxedo","face":');
  render(<Wardrobe />);
  expect(within(cat('Blueberry')).getByText('Amazed, no outfit')).toBeTruthy();
});
