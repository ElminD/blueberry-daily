import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, test } from 'vitest';
import { LEMON_OUTFIT_NAMES, OUTFIT_NAMES } from '../sprites';
import { WARDROBE_STORAGE_KEY, Wardrobe } from './Wardrobe';

beforeEach(() => localStorage.clear());
afterEach(cleanup);

const cat = (name: string) => screen.getByRole('region', { name });
const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));

test('shows both cats with no outfit to start', () => {
  render(<Wardrobe />);
  expect(within(cat('Blueberry')).getByRole('img', { name: 'Blueberry sitting, calm' })).toBeTruthy();
  expect(within(cat('Lemon')).getByRole('img', { name: 'Lemon sitting, calm' })).toBeTruthy();
  expect(within(cat('Blueberry')).getByText('No outfit')).toBeTruthy();
});

test('the arrows go through every Blueberry outfit and wrap round', () => {
  render(<Wardrobe />);
  click('Blueberry: next outfit');
  expect(screen.getByRole('img', { name: 'Blueberry sitting, calm, wearing a navy tie' })).toBeTruthy();
  expect(within(cat('Blueberry')).getByText('Tie')).toBeTruthy();
  for (let i = 1; i < OUTFIT_NAMES.length; i++) click('Blueberry: next outfit');
  expect(screen.getByRole('img', { name: 'Blueberry sitting, calm, wearing a Christmas sweater' })).toBeTruthy();
  click('Blueberry: next outfit');
  expect(within(cat('Blueberry')).getByText('No outfit')).toBeTruthy();
  click('Blueberry: previous outfit');
  expect(within(cat('Blueberry')).getByText('Christmas sweater')).toBeTruthy();
});

test("Lemon has her own outfits, and changing hers leaves Blueberry's alone", () => {
  render(<Wardrobe />);
  click('Lemon: previous outfit');
  expect(screen.getByRole('img', { name: 'Lemon sitting, calm, wearing a pink cowboy hat' })).toBeTruthy();
  expect(LEMON_OUTFIT_NAMES.at(-1)).toBe('cowboy-hat');
  expect(within(cat('Blueberry')).getByText('No outfit')).toBeTruthy();
});

test('remembers what each cat wore, and ignores a broken or unknown save', () => {
  const first = render(<Wardrobe />);
  click('Blueberry: next outfit');
  click('Lemon: next outfit');
  click('Lemon: next outfit');
  first.unmount();
  expect(JSON.parse(localStorage.getItem(WARDROBE_STORAGE_KEY)!)).toEqual({ blueberry: 'tie', lemon: 'bandana' });

  render(<Wardrobe />);
  expect(within(cat('Blueberry')).getByText('Tie')).toBeTruthy();
  expect(within(cat('Lemon')).getByText('Bandana')).toBeTruthy();
  cleanup();

  localStorage.setItem(WARDROBE_STORAGE_KEY, '{"blueberry":"tuxedo","lemon":');
  render(<Wardrobe />);
  expect(within(cat('Blueberry')).getByText('No outfit')).toBeTruthy();
});
