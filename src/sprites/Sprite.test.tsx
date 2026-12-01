import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { Sprite } from './Sprite';

test('renders an SVG image with a readable label at the given scale', () => {
  render(<Sprite name="sit" reaction="grumpy" outfit="tie" scale={3} />);
  const img = screen.getByRole('img', { name: 'Blueberry sitting, grumpy, wearing a navy tie' });
  expect(img.getAttribute('width')).toBe('96');
  expect(img.querySelectorAll('rect').length).toBeGreaterThan(0);
});

test('uses the default face of a pose and accepts a custom label', () => {
  render(<Sprite name="sleep-curled" label="Blueberry is napping" />);
  expect(screen.getByRole('img', { name: 'Blueberry is napping' })).toBeTruthy();
});
