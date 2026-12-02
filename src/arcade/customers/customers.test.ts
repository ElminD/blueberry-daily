import { describe, expect, it } from 'vitest';
import { Rng } from '../random';
import { CUSTOMER_COATS, CUSTOMER_MOODS, CUSTOMER_SIZE, composeCustomer, customerLabel, describeCustomer } from '.';

/** Seeds the way a game makes them: drawn from one random stream. */
function seeds(count: number, from = 7): number[] {
  const rng = new Rng(from);
  return Array.from({ length: count }, () => rng.int(1, 0x7ffffffe));
}

const fingerprint = (seed: number) => composeCustomer(seed).pixels.map((color) => color ?? '-').join('');

describe('customer cats', () => {
  it('draws the same cat for the same seed', () => {
    for (const seed of seeds(20)) {
      expect(fingerprint(seed)).toBe(fingerprint(seed));
      expect(describeCustomer(seed)).toEqual(describeCustomer(seed));
    }
  });

  it('draws a full 32x32 sprite in real colors', () => {
    for (const seed of seeds(40)) {
      const sprite = composeCustomer(seed);
      expect(sprite.width).toBe(CUSTOMER_SIZE);
      expect(sprite.height).toBe(CUSTOMER_SIZE);
      expect(sprite.pixels).toHaveLength(CUSTOMER_SIZE * CUSTOMER_SIZE);
      const drawn = sprite.pixels.filter((color) => color !== null);
      expect(drawn.length).toBeGreaterThan(300);
      for (const color of drawn) expect(color).toMatch(/^#[0-9a-f]{6}$/);
    }
  });

  it('makes many different cats', () => {
    const looks = new Set(seeds(300).map(fingerprint));
    expect(looks.size).toBeGreaterThan(250);
  });

  it('uses every coat, and no coat crowds out the rest', () => {
    const counts = new Map<string, number>();
    const all = seeds(4000);
    for (const seed of all) {
      const { coat } = describeCustomer(seed);
      counts.set(coat, (counts.get(coat) ?? 0) + 1);
    }
    for (const coat of CUSTOMER_COATS) expect(counts.get(coat) ?? 0, coat).toBeGreaterThan(0);
    expect(Math.max(...counts.values())).toBeLessThan(all.length * 0.15);
  });

  it('covers the breeds and colors asked for', () => {
    const coats = CUSTOMER_COATS.join('; ');
    for (const word of ['tabby', 'tuxedo', 'orange', 'calico', 'Siamese', 'grey', 'white', 'black', 'tortoiseshell']) {
      expect(coats).toContain(word);
    }
    expect(seeds(200).some((seed) => describeCustomer(seed).longHaired)).toBe(true);
    expect(seeds(400).some((seed) => describeCustomer(seed).foldedEars)).toBe(true);
    expect(seeds(200).some((seed) => describeCustomer(seed).accessory !== null)).toBe(true);
  });

  it('changes the face with the mood, and nothing else', () => {
    const [seed] = seeds(1);
    const calm = composeCustomer(seed!, 'calm');
    for (const mood of CUSTOMER_MOODS) {
      if (mood === 'calm') continue;
      const other = composeCustomer(seed!, mood);
      const changed = other.pixels.map((color, i) => (color === calm.pixels[i] ? -1 : i)).filter((i) => i >= 0);
      expect(changed.length).toBeGreaterThan(0);
      // Faces are drawn on the head, which ends at row 20.
      for (const i of changed) expect(Math.floor(i / CUSTOMER_SIZE)).toBeLessThanOrEqual(20);
    }
  });

  it('gives long-haired cats a bigger outline', () => {
    const all = seeds(400);
    const fluffy = all.find((seed) => describeCustomer(seed).longHaired && !describeCustomer(seed).foldedEars)!;
    const sleek = all.find((seed) => !describeCustomer(seed).longHaired && !describeCustomer(seed).foldedEars)!;
    const size = (seed: number) => composeCustomer(seed).pixels.filter((color) => color !== null).length;
    expect(size(fluffy)).toBeGreaterThan(size(sleek));
  });

  it('describes a cat in one readable line', () => {
    for (const seed of seeds(200)) {
      const look = describeCustomer(seed);
      const label = customerLabel(seed);
      expect(label.startsWith(`${look.name}, a`)).toBe(true);
      expect(label).toContain(look.coat);
      expect(label).toContain(`${look.eyes} eyes`);
      expect(label).not.toMatch(/ a [aeiou]/i);
      expect(label).not.toContain('—');
    }
    const [seed] = seeds(1);
    expect(customerLabel(seed!, 'grumpy')).toBe(`${customerLabel(seed!)}, getting impatient`);
  });
});
