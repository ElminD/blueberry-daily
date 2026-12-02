// Seedable randomness for the arcade. Everything random in a game (who walks up, what they order,
// what they look like) comes from a seed, so a test can replay it exactly.

/** One step of the mulberry32 generator: a number in [0, 1) and the state to pass to the next call. */
export function nextRandom(state: number): [value: number, next: number] {
  const next = (state + 0x6d2b79f5) | 0;
  let t = next;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return [((t ^ (t >>> 14)) >>> 0) / 4294967296, next];
}

/** A stream of random numbers from a seed, with the helpers the games need. */
export class Rng {
  constructor(public state: number) {}
  next(): number {
    const [value, state] = nextRandom(this.state);
    this.state = state;
    return value;
  }
  /** A whole number from min to max, both included. */
  int(min: number, max: number): number {
    return min + Math.floor(this.next() * (max - min + 1));
  }
  chance(probability: number): boolean {
    return this.next() < probability;
  }
  pick<T>(list: readonly T[]): T {
    return list[Math.floor(this.next() * list.length)]!;
  }
  /** Picks by weight: an item with weight 2 comes up twice as often as one with weight 1. */
  weighted<T extends { readonly weight: number }>(list: readonly T[]): T {
    let roll = this.next() * list.reduce((sum, item) => sum + item.weight, 0);
    for (const item of list) {
      roll -= item.weight;
      if (roll < 0) return item;
    }
    return list[list.length - 1]!;
  }
}

/** A steady number in [0, 1) for a seed and a grid position: the same every time it is asked. */
export function hashAt(seed: number, x: number, y: number): number {
  let h = (Math.imul(seed | 0, 2654435761) ^ Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h = Math.imul(h ^ (h >>> 15), 2246822519);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Soft blotchy noise in [0, 1): random values on a coarse grid, blended between the grid points. */
export function blotch(seed: number, x: number, y: number, cell: number): number {
  const gx = x / cell;
  const gy = y / cell;
  const x0 = Math.floor(gx);
  const y0 = Math.floor(gy);
  const fx = gx - x0;
  const fy = gy - y0;
  const top = hashAt(seed, x0, y0) * (1 - fx) + hashAt(seed, x0 + 1, y0) * fx;
  const bottom = hashAt(seed, x0, y0 + 1) * (1 - fx) + hashAt(seed, x0 + 1, y0 + 1) * fx;
  return top * (1 - fy) + bottom * fy;
}
