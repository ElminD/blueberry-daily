// The rules of Lemon's Lemonade Stand that do not depend on time: what a cat may order, how the
// stand gets harder as the day goes on, and how a finished drink turns into a tip.
// Plain functions and plain data, so they can be tested without a screen.
import type { Rng } from '../random';

/** What a customer asks for. */
export interface Recipe {
  /** How many lemons to squeeze, 1 to 4. The glass has a fill line for each. */
  readonly lemons: number;
  /** Spoons of sugar, 0 to 3. */
  readonly sugar: number;
  readonly ice: boolean;
  /** Pink lemonade: the fancy one, with sparkles. */
  readonly pink: boolean;
}

/** What is in the glass so far. */
export interface Drink {
  /** Juice in lemons, as a fraction: 2.1 is a little over the second line. */
  readonly juice: number;
  readonly sugar: number;
  readonly ice: boolean;
  readonly pink: boolean;
}

export const EMPTY_DRINK: Drink = { juice: 0, sugar: 0, ice: false, pink: false };

/** The glass holds a little more than the biggest order, so it can be overfilled. */
export const GLASS_LEMONS = 4.6;
export const MAX_LEMONS = 4;
export const MAX_SUGAR = 3;
/** A spoon too many is possible, so over-sweetening is a real mistake. */
export const SUGAR_LIMIT = 4;

/** How hard the stand is for one customer. */
export interface Difficulty {
  /** Average wait before the next cat walks up. */
  readonly arrivalMs: number;
  /** How long a cat waits before walking off. */
  readonly patienceMs: number;
  readonly maxLemons: number;
  readonly maxSugar: number;
  readonly pinkChance: number;
  /** How far from the fill line the juice may be and still count as perfect, in lemons. */
  readonly tolerance: number;
}

/** Where the creep stops: by then no stand, however well staffed, can keep every cat happy. */
export const MIN_ARRIVAL_MS = 1800;
export const MIN_PATIENCE_MS = 7000;

/**
 * The difficulty for the nth customer of a run (0 is the first). It climbs quickly at first and
 * then keeps creeping, so a run always ends sooner or later however well the stand is kitted out.
 */
export function difficultyAt(n: number): Difficulty {
  const ease = 1 - Math.exp(-n / 22);
  return {
    arrivalMs: Math.max(MIN_ARRIVAL_MS, 9500 - 5200 * ease - 18 * n),
    patienceMs: Math.max(MIN_PATIENCE_MS, 42000 - 18000 * ease - 70 * n),
    maxLemons: n < 3 ? 2 : n < 9 ? 3 : MAX_LEMONS,
    maxSugar: n < 2 ? 1 : n < 7 ? 2 : MAX_SUGAR,
    pinkChance: n < 3 ? 0 : Math.min(0.5, 0.12 + 0.38 * ease),
    tolerance: Math.max(0.15, 0.32 - 0.15 * ease),
  };
}

/** A random order that fits the difficulty. */
export function randomRecipe(rng: Rng, difficulty: Difficulty): Recipe {
  return {
    lemons: rng.int(1, difficulty.maxLemons),
    sugar: rng.int(0, difficulty.maxSugar),
    ice: rng.chance(0.55),
    pink: rng.chance(difficulty.pinkChance),
  };
}

/** "2 lemons, 1 sugar, ice, pink sparkle" */
export function recipeLabel(recipe: Recipe): string {
  const parts = [`${recipe.lemons} ${recipe.lemons === 1 ? 'lemon' : 'lemons'}`];
  parts.push(recipe.sugar === 0 ? 'no sugar' : `${recipe.sugar} sugar`);
  parts.push(recipe.ice ? 'ice' : 'no ice');
  if (recipe.pink) parts.push('pink sparkle');
  return parts.join(', ');
}

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

/** How far past the perfect zone the juice may be before it scores nothing, in lemons. */
const JUICE_FALLOFF = 0.8;

/** How close the juice is to the fill line, from 0 to 1. Inside the tolerance it is a full 1. */
export function juiceAccuracy(lemons: number, juice: number, tolerance: number): number {
  const miss = Math.abs(juice - lemons) - tolerance;
  return miss <= 1e-9 ? 1 : clamp01(1 - miss / JUICE_FALLOFF);
}

/**
 * How well a drink matches its order, from 0 to 1. The juice is half of it; sugar, ice and pink
 * share the rest. 1 means everything is right.
 */
export function drinkAccuracy(order: Recipe, drink: Drink, tolerance: number): number {
  const sugarOff = Math.abs(drink.sugar - order.sugar);
  const sugar = sugarOff === 0 ? 1 : sugarOff === 1 ? 0.5 : 0;
  const ice = drink.ice === order.ice ? 1 : 0;
  const pink = drink.pink === order.pink ? 1 : 0;
  const total = 0.5 * juiceAccuracy(order.lemons, drink.juice, tolerance) + 0.2 * sugar + 0.15 * ice + 0.15 * pink;
  // Rounded so that four right parts add up to exactly 1.
  return Math.round(total * 1000) / 1000;
}

/** Below this a cat pushes the glass back: no tip, and it counts against the stand. */
export const REFUSE_BELOW = 0.45;

export type Verdict = 'perfect' | 'yum' | 'fine' | 'meh' | 'refused';

export function verdictFor(accuracy: number): Verdict {
  if (accuracy >= 1) return 'perfect';
  if (accuracy >= 0.8) return 'yum';
  if (accuracy >= 0.62) return 'fine';
  if (accuracy >= REFUSE_BELOW) return 'meh';
  return 'refused';
}

export const VERDICT_WORDS: Readonly<Record<Verdict, string>> = {
  perfect: 'Perfect!',
  yum: 'Yum!',
  fine: 'Pretty good',
  meh: 'Hmm.',
  refused: 'Yuck! No tip',
};

/** What an order is worth before accuracy and speed: bigger and fancier drinks pay more. */
export function basePrice(order: Recipe): number {
  return 3 + order.lemons + order.sugar * 0.5 + (order.ice ? 0.5 : 0) + (order.pink ? 3 : 0);
}

/** Each perfect drink in a row adds this much to the next tip, up to the cap. */
export const STREAK_STEP = 0.1;
export const STREAK_CAP = 5;

export interface TipInput {
  readonly order: Recipe;
  readonly accuracy: number;
  /** How much patience the cat had left, 0 to 1. A quick drink tips better. */
  readonly patienceLeft: number;
  /** Perfect drinks in a row before this one. */
  readonly streak: number;
  /** 1 with no decor; each decor level adds to it. */
  readonly tipBoost: number;
}

/** The tip in whole dollars. A refused drink earns nothing; any accepted drink earns at least 1. */
export function tipFor({ order, accuracy, patienceLeft, streak, tipBoost }: TipInput): number {
  if (accuracy < REFUSE_BELOW) return 0;
  const speed = 0.4 + 0.6 * clamp01(patienceLeft);
  const streakBoost = 1 + STREAK_STEP * Math.min(streak, STREAK_CAP);
  return Math.max(1, Math.round(basePrice(order) * accuracy * speed * streakBoost * tipBoost));
}
