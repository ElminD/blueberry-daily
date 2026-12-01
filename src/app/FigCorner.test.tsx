import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { FIG_LOOK_WORDS, FigCorner, HUNT_MS } from './FigCorner';
import { FIG_LOOKS, WARDROBE_STORAGE_KEY } from './wardrobeStore';

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const outfit = () => screen.getByRole('button', { name: "Change Fig's outfit" });

test('she starts in her blue and magenta harness', () => {
  render(<FigCorner />);
  expect(screen.getByRole('img', { name: 'Fig sitting, calm, wearing her blue and magenta harness' })).toBeTruthy();
  expect(screen.getByText('In her harness')).toBeTruthy();
});

test('a tap on her goes through every outfit and wraps round', () => {
  render(<FigCorner />);
  const seen = [outfit().getAttribute('data-look')];
  for (let i = 1; i < FIG_LOOKS.length; i++) {
    fireEvent.click(outfit());
    seen.push(outfit().getAttribute('data-look'));
  }
  expect(seen).toEqual([...FIG_LOOKS]);
  expect(screen.getByRole('img', { name: 'Fig sitting, calm' })).toBeTruthy();
  fireEvent.click(outfit());
  expect(screen.getByText(FIG_LOOK_WORDS.harness)).toBeTruthy();
});

test('a tap on the butterfly sends her hunting, and she keeps count', () => {
  render(<FigCorner />);
  const butterfly = screen.getByRole('button', { name: 'A butterfly. Tap it and Fig hunts' });
  fireEvent.click(butterfly);
  expect(screen.getByText('Fig is hunting!')).toBeTruthy();
  expect(screen.getByRole('img', { name: /^Fig sitting, wide-eyed/ })).toBeTruthy();
  // A second tap mid-pounce does not count twice.
  fireEvent.click(butterfly);
  act(() => {
    vi.advanceTimersByTime(HUNT_MS);
  });
  expect(screen.getByText('Butterflies chased: 1')).toBeTruthy();
  fireEvent.click(butterfly);
  act(() => {
    vi.advanceTimersByTime(HUNT_MS);
  });
  expect(screen.getByText('Butterflies chased: 2')).toBeTruthy();
  // Dressing her shows the outfit again.
  fireEvent.click(outfit());
  expect(screen.getByText('Christmas sweater')).toBeTruthy();
});

test("her outfit is remembered and leaves the other cats' alone", () => {
  localStorage.setItem(WARDROBE_STORAGE_KEY, JSON.stringify({ blueberry: 'tie', lemon: 'bandana', face: 'smug', coconut: 'hat' }));
  const first = render(<FigCorner />);
  fireEvent.click(outfit());
  first.unmount();
  expect(JSON.parse(localStorage.getItem(WARDROBE_STORAGE_KEY)!)).toEqual({
    blueberry: 'tie',
    lemon: 'bandana',
    face: 'smug',
    coconut: 'hat',
    fig: 'sweater',
  });
  render(<FigCorner />);
  expect(screen.getByText('Christmas sweater')).toBeTruthy();
});
