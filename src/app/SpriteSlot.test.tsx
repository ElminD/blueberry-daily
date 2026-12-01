import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import { SLOT_SPRITES, SpriteSlot, reactionKindFor, type SpriteKind } from './SpriteSlot';

afterEach(cleanup);

const KINDS = Object.keys(SLOT_SPRITES) as SpriteKind[];

test.each([
  ['countdown', 'Blueberry, waiting'],
  ['greeting', 'Blueberry in his tie, looking happy'],
  ['napping', 'Blueberry, asleep'],
  ['watching', 'Blueberry, watching'],
  ['reaction-low', "Blueberry's Score Reaction: low"],
  ['reaction-good', "Blueberry's Score Reaction: good"],
  ['reaction-great', "Blueberry's Score Reaction: great"],
] as const)('the %s slot draws a sprite labeled "%s"', (kind, label) => {
  const { container } = render(<SpriteSlot kind={kind} />);
  const img = screen.getByRole('img', { name: label });
  expect(img.tagName.toLowerCase()).toBe('svg');
  expect(img.querySelectorAll('rect').length).toBeGreaterThan(20);
  // The only image is the sprite; the backdrop is hidden from screen readers.
  expect(screen.getAllByRole('img')).toHaveLength(1);
  expect(container.querySelector('.sprite-slot__backdrop')?.getAttribute('aria-hidden')).toBe('true');
  expect(container.querySelector('[data-kind]')?.getAttribute('data-kind')).toBe(kind);
});

test('every big slot is drawn at a whole-number scale, 160 to 192 CSS pixels wide', () => {
  for (const kind of KINDS.filter((k) => k !== 'watching')) {
    render(<SpriteSlot kind={kind} />);
    const width = Number(screen.getByRole('img').getAttribute('width'));
    expect(Number.isInteger(SLOT_SPRITES[kind].scale)).toBe(true);
    expect(width).toBeGreaterThanOrEqual(160);
    expect(width).toBeLessThanOrEqual(192);
    cleanup();
  }
});

test('each score band has its own reaction', () => {
  expect(SLOT_SPRITES[reactionKindFor('great')].sprite.reaction).toBe('awe');
  expect(SLOT_SPRITES[reactionKindFor('good')].sprite.reaction).toBe('smug');
  expect(SLOT_SPRITES[reactionKindFor('low')].sprite.reaction).toBe('unimpressed');
  expect(SLOT_SPRITES.watching.scale).toBe(2);
  expect(SLOT_SPRITES.greeting.sprite).toEqual({ pose: 'sit', reaction: 'blissful', outfit: 'tie' });
});
