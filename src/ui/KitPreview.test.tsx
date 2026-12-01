import { render, screen, within } from '@testing-library/react';
import { expect, test } from 'vitest';
import { FRUIT_NAMES, POSE_NAMES, outfitsFor, reactionsFor } from '../sprites';
import { SLOT_SPRITES } from '../app/SpriteSlot';
import { KitPreview } from './KitPreview';

test('the Sprites section shows every drawn Blueberry combination, the slots and the fruit', () => {
  render(<KitPreview />);
  const section = screen.getByRole('heading', { name: 'Sprites' }).closest('section')!;
  const images = within(section).getAllByRole('img');

  const combinations = POSE_NAMES.reduce(
    (sum, pose) => sum + Math.max(1, reactionsFor(pose).length) * (1 + outfitsFor(pose).length),
    0,
  );
  const slots = Object.keys(SLOT_SPRITES).length + 2; // every slot on the page, then two in a cream panel
  const fruit = FRUIT_NAMES.length * 3; // on the page, in a cream panel and in a blue panel
  expect(images).toHaveLength(combinations + slots + fruit);
  expect(within(section).getByRole('img', { name: 'Blueberry sitting, blissful, wearing a navy tie' })).toBeTruthy();
  expect(within(section).getAllByRole('img', { name: 'A lemon' })).toHaveLength(3);
});
