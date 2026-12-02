// Who is where on the cat tower. The tower is endless, so floors are worked out one after another as
// she scrolls, from the day's number: the same day always builds the same tower.
//
// Every floor has two bays, each with its own thing in it (a house with a door, a house with a
// window, a hammock, a box, a bed, a shelf, or nothing), and at most one cat. The one rule: a cat is never
// on screen twice. Each cat stays off the tower for `gap` floors after a floor they are on, and
// `gap` is more floors than fit on the screen.
import { TOWER_CATS, type BayIndex, type BayKind, type PostIndex, type TowerCat } from '../sprites/tower';

export const TOWER_SPOTS = ['perch', 'door', 'window', 'hammock', 'box', 'bed', 'scratch', 'hang'] as const;
export type TowerSpot = (typeof TOWER_SPOTS)[number];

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
  readonly bays: readonly [BayKind, BayKind];
  /** The post wound in rope, if any. */
  readonly sisal?: PostIndex;
  readonly cat?: TowerCat;
  readonly spot?: TowerSpot;
  /** The bay the cat is in. */
  readonly bay: BayIndex;
  readonly pose?: PerchPose;
  /** An empty bay with a pompom hanging in it. */
  readonly pompom?: BayIndex;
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

/** What a bay holds when no cat has picked it. */
const FURNITURE: Readonly<Partial<Record<BayKind, number>>> = { open: 3, door: 2, window: 2, box: 1.5, bed: 1.5, hammock: 1.5, shelf: 1 };

/** The bay a cat needs for what they are doing. */
function bayFor(spot: TowerSpot, cat: TowerCat): BayKind {
  if (spot === 'hammock') return cat === 'coconut' ? 'heavy-hammock' : 'hammock';
  if (spot === 'hang') return 'shelf';
  if (spot === 'door' || spot === 'window' || spot === 'box' || spot === 'bed') return spot;
  return 'open';
}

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
  let lastCat = 0;
  // Four cats share every `gap` floors, so they are spread out a couple of floors apart, not bunched
  // together with a long bare stretch after them.
  const spacing = Math.max(1, Math.floor(gap / TOWER_CATS.length));

  const build = (index: number): TowerFloor => {
    const free = TOWER_CATS.filter((cat) => index - (lastSeen.get(cat) ?? -Infinity) >= gap);
    const since = index - lastCat;
    const roll = next();
    const bay: BayIndex = next() < 0.5 ? 0 : 1;
    const other = (1 - bay) as BayIndex;
    const decor: PostIndex | undefined = next() < 0.4 ? pick<PostIndex>(next, [0, 1, 2]) : undefined;
    const furniture = () => weighted<BayKind>(next, FURNITURE);
    const pair = (mine: BayKind, theirs: BayKind): [BayKind, BayKind] => (bay === 0 ? [mine, theirs] : [theirs, mine]);

    // The top floor is bare boards with a cat out in the open.
    if (index === 0) {
      const cat = pick(next, free);
      lastSeen.set(cat, index);
      lastSpot = 'perch';
      return { index, bays: ['open', 'open'], cat, spot: 'perch', bay, pose: pick(next, PERCH_POSES[cat]) };
    }

    if (free.length > 0 && since >= spacing && (since > spacing || roll < 0.6)) {
      const cat = pick(next, free);
      lastSeen.set(cat, index);
      lastCat = index;
      const weights: Partial<Record<TowerSpot, number>> = {
        perch: 3,
        door: 2,
        window: 1.5,
        // It is her hammock that nearly breaks, so she is in one more often.
        hammock: cat === 'coconut' ? 4 : 2,
        box: 2,
        bed: 2,
        scratch: 1.5,
        hang: 2,
      };
      if (lastSpot) delete weights[lastSpot];
      const spot = weighted(next, weights);
      lastSpot = spot;
      const theirs = furniture();
      const bays = pair(bayFor(spot, cat), theirs);
      const pompom = theirs === 'open' && next() < 0.5 ? other : undefined;
      // A cat raking a post needs the rope on a post beside their bay.
      const sisal = spot === 'scratch' ? ((bay + (next() < 0.5 ? 0 : 1)) as PostIndex) : decor;
      return { index, bays, sisal, cat, spot, bay, pose: spot === 'perch' ? pick(next, PERCH_POSES[cat]) : undefined, pompom };
    }

    const bays = pair(furniture(), furniture());
    const open = ([0, 1] as const).filter((b) => bays[b] === 'open');
    return { index, bays, sisal: decor, bay, pompom: open.length > 0 && next() < 0.6 ? pick(next, open) : undefined };
  };

  return {
    floor(index) {
      while (floors.length <= index) floors.push(build(floors.length));
      return floors[index]!;
    },
  };
}
