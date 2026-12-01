import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import { HEADER_KINDS, SLOT_SPRITES, SpriteSlot, homeKindFor, reactionKindFor, type SpriteKind } from './SpriteSlot';

afterEach(cleanup);

const KINDS = Object.keys(SLOT_SPRITES) as SpriteKind[];

test.each([
  ['countdown', 'Blueberry, waiting'],
  ['greeting', 'Blueberry in his tie, looking happy'],
  ['napping', 'Blueberry, asleep'],
  ['watching', 'Blueberry, watching'],
  ['cheering', 'Blueberry, happy'],
  ['sad', 'Blueberry, sad'],
  ['alert', 'Blueberry, wide-eyed'],
  ['pouncing', 'Blueberry, ready to pounce'],
  ['doubtful', 'Blueberry, not convinced'],
  ['home-start', 'Blueberry, ready for today'],
  ['home-some', 'Blueberry, pleased with your progress'],
  ['home-all', 'Blueberry, delighted: all done today'],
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

const HOME_KINDS: readonly SpriteKind[] = ['home-start', 'home-some', 'home-all'];
const SMALL_KINDS: readonly SpriteKind[] = [...HEADER_KINDS, ...HOME_KINDS];

test('every header slot is 64 CSS pixels wide and every home slot 96', () => {
  for (const kind of HEADER_KINDS) {
    render(<SpriteSlot kind={kind} />);
    expect(screen.getByRole('img').getAttribute('width')).toBe('64');
    cleanup();
  }
  for (const kind of HOME_KINDS) {
    render(<SpriteSlot kind={kind} />);
    expect(screen.getByRole('img').getAttribute('width')).toBe('96');
    cleanup();
  }
});

test('Blueberry on the home screen gets happier as more of the open Games are done', () => {
  expect(homeKindFor(0, 5)).toBe('home-start');
  expect(homeKindFor(0, 0)).toBe('home-start');
  expect(homeKindFor(2, 5)).toBe('home-some');
  expect(homeKindFor(4, 4)).toBe('home-all');
});

test('every big slot is drawn at a whole-number scale, 160 to 192 CSS pixels wide', () => {
  for (const kind of KINDS.filter((k) => !SMALL_KINDS.includes(k))) {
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

test('a header Blueberry animates and hops once when his face changes', () => {
  const { container, rerender } = render(<SpriteSlot kind="watching" className="sprite-slot--header" />);
  const svg = () => container.querySelector('svg.pixel-sprite')!;
  expect(svg().classList.contains('pixel-sprite--pop')).toBe(false);
  act(() => rerender(<SpriteSlot kind="cheering" className="sprite-slot--header" />));
  expect(svg().classList.contains('pixel-sprite--pop')).toBe(true);
});
