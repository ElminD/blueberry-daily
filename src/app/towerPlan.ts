// Who is where on the cat tower. The tower is endless, so floors are worked out one after another as
// she scrolls, from the day's number: the same day always builds the same tower.
//
// The one rule: a cat is never on screen twice. Each cat stays off the tower for `gap` floors after
// a floor they are on, and `gap` is more floors than fit on the screen.
import { TOWER_CATS, type TowerCat, type TowerStructure } from '../sprites/tower';

export const TOWER_SPOTS = ['perch', 'hammock', 'cubby', 'scratch', 'hang'] as const;
export type TowerSpot = (typeof TOWER_SPOTS)[number];

export type TowerSide = 'left' | 'center' | 'right';

/** What a cat on a board can be doing. Not every cat has every pose drawn. */
export type PerchPose = 'sit' | 'loaf' | 'sleep-curled' | 'sleep-belly-up';

const PERCH_POSES: Readonly<Record<TowerCat, readonly PerchPose[]>> = {
  blueberry: ['sit', 'loaf', 'sleep-curled', 'sleep-belly-up'],
  lemon: ['sit', 'loaf', 'sleep-curled'],
  coconut: ['sit', 'loaf'],
  fig: ['sit', 'loaf'],
};

export interface TowerFloor {
  readonly index: number;
  readonly structure: TowerStructure;
  readonly cat?: TowerCat;
  readonly spot?: TowerSpot;
  /** Where along the board the cat is (perch and hang). */
  readonly side: TowerSide;
  readonly pose?: PerchPose;
  /** A pompom hangs here, on a floor with no cat. */
  readonly pompom: boolean;
}

/** The fewest floors a cat stays away for. */
export const MIN_GAP = 8;

/** A small seeded random number generator (mulberry32). */
function random(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pick<T>(next: () => number, list: readonly T[]): T {
  return list[Math.floor(next() * list.length)]!;
}

function weighted<T extends string>(next: () => number, weights: Readonly<Partial<Record<T, number>>>): T {
  const entries = Object.entries(weights) as [T, number][];
  let roll = next() * entries.reduce((sum, [, weight]) => sum + weight, 0);
  for (const [name, weight] of entries) {
    roll -= weight;
    if (roll < 0) return name;
  }
  return entries[entries.length - 1]![0];
}

const SIDES: readonly TowerSide[] = ['left', 'center', 'right'];

export interface TowerPlan {
  /** The floor at an index, counting down from 0 at the top. */
  floor(index: number): TowerFloor;
}

/** The tower for a day. `gap` is how many floors a cat stays away after appearing. */
export function createTowerPlan(day: number, gap = MIN_GAP): TowerPlan {
  const next = random(day * 7919 + 17);
  const floors: TowerFloor[] = [];
  const lastSeen = new Map<TowerCat, number>();
  let lastSpot: TowerSpot | undefined;

  const build = (index: number): TowerFloor => {
    const free = TOWER_CATS.filter((cat) => index - (lastSeen.get(cat) ?? -Infinity) >= gap);
    const previousEmpty = index > 0 && floors[index - 1]!.cat === undefined;
    const roll = next();
    if (free.length > 0 && (index === 0 || previousEmpty || roll < 0.7)) {
      const cat = pick(next, free);
      lastSeen.set(cat, index);
      const weights: Partial<Record<TowerSpot, number>> = {
        perch: 3,
        // It is her hammock that nearly breaks, so she is in one more often.
        hammock: cat === 'coconut' ? 4 : 2,
        cubby: 1.5,
        scratch: 1.5,
        hang: 1.5,
      };
      if (lastSpot) delete weights[lastSpot];
      // The top floor has no board above it to hang from, and it starts with a cat out in the open.
      const spot = index === 0 ? 'perch' : weighted(next, weights);
      lastSpot = spot;
      const side = pick(next, SIDES);
      if (spot === 'hammock') return { index, cat, spot, side: 'center', structure: cat === 'coconut' ? 'heavy-hammock' : 'hammock', pompom: false };
      if (spot === 'cubby') return { index, cat, spot, side: 'center', structure: 'cubby', pompom: false };
      if (spot === 'scratch') {
        const post = next() < 0.5 ? 'left' : 'right';
        return { index, cat, spot, side: post, structure: `sisal-${post}`, pompom: false };
      }
      if (spot === 'hang') return { index, cat, spot, side, structure: 'plain', pompom: false };
      return { index, cat, spot, side, structure: 'plain', pose: pick(next, PERCH_POSES[cat]), pompom: false };
    }
    const structure = weighted<TowerStructure>(next, { plain: 5, hammock: 2, cubby: 1.5, 'sisal-left': 1, 'sisal-right': 1 });
    return { index, structure, side: pick(next, SIDES), pompom: structure === 'plain' && next() < 0.6 };
  };

  return {
    floor(index) {
      while (floors.length <= index) floors.push(build(floors.length));
      return floors[index]!;
    },
  };
}
