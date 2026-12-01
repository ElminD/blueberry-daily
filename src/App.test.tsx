import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import App from './App';

afterEach(() => {
  cleanup();
  window.history.replaceState({}, '', '/');
});

test('renders the Blueberry Daily heading', () => {
  render(<App />);
  expect(screen.getByRole('heading', { name: 'Blueberry Daily' })).toBeTruthy();
  expect(screen.getByText('Blueberry is getting ready.')).toBeTruthy();
});

test('renders the play screen with the sample Level when the URL has ?play', () => {
  window.history.replaceState({}, '', '/?play');
  render(<App />);
  expect(screen.getByText('Prompt 1 of 7')).toBeTruthy();
  expect(screen.getByText('A dog breed')).toBeTruthy();
  expect(screen.queryByRole('heading', { name: 'Blueberry Daily' })).toBeNull();
});

test('renders the kit preview when the URL has ?kit', () => {
  window.history.replaceState({}, '', '/?kit');
  render(<App />);
  expect(screen.getByRole('heading', { name: 'Pixel kit' })).toBeTruthy();
  expect(screen.queryByRole('heading', { name: 'Blueberry Daily' })).toBeNull();
  expect(screen.getAllByRole('progressbar').length).toBeGreaterThan(0);
});
