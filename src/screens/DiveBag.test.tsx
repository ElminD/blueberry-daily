import { act, cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { DIVE_MS, DiveBag } from './DiveBag';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const bag = (container: HTMLElement) => container.querySelector('.dive-bag')!;

test('sinks, then lands with a puff of crumbs', () => {
  const { container } = render(<DiveBag depth={40} from={10} max={100} />);
  act(() => {
    vi.advanceTimersByTime(20);
  });
  expect(bag(container).classList.contains('dive-bag--sinking')).toBe(true);
  expect(container.querySelectorAll('.dive-crumb')).toHaveLength(0);
  act(() => {
    vi.advanceTimersByTime(DIVE_MS);
  });
  expect(bag(container).classList.contains('dive-bag--landed')).toBe(true);
  expect(container.querySelectorAll('.dive-crumb')).toHaveLength(4);
});

test('a diver already in place stays still', () => {
  const { container } = render(<DiveBag depth={40} max={100} />);
  act(() => {
    vi.advanceTimersByTime(DIVE_MS * 2);
  });
  expect(bag(container).className).not.toMatch(/sinking|landed/);
});

test('upside down, his body does not bob: only his face and tail animate', () => {
  const { container } = render(<DiveBag depth={40} max={100} />);
  const svg = container.querySelector('svg.pixel-sprite')!;
  expect(svg.getAttribute('data-mood')).toBe('still');
  expect([...svg.querySelectorAll('.pixel-sprite__on')].map((g) => g.getAttribute('data-frame'))).toContain('tail');
});
