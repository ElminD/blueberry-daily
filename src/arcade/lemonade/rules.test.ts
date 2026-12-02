import { describe, expect, it } from 'vitest';
import { Rng } from '../random';
import {
  EMPTY_DRINK,
  MAX_LEMONS,
  MAX_SUGAR,
  MIN_ARRIVAL_MS,
  MIN_PATIENCE_MS,
  REFUSE_BELOW,
  basePrice,
  difficultyAt,
  drinkAccuracy,
  juiceAccuracy,
  randomRecipe,
  recipeLabel,
  tipFor,
  verdictFor,
  type Drink,
  type Recipe,
} from './rules';

const order: Recipe = { lemons: 2, sugar: 1, ice: true, pink: false };
const right: Drink = { juice: 2, sugar: 1, ice: true, pink: false };

describe('difficulty', () => {
  it('starts gentle', () => {
    const first = difficultyAt(0);
    expect(first.arrivalMs).toBeGreaterThan(8000);
    expect(first.patienceMs).toBeGreaterThan(35000);
    expect(first.maxLemons).toBe(2);
    expect(first.maxSugar).toBe(1);
    expect(first.pinkChance).toBe(0);
  });

  it('only ever gets harder', () => {
    for (let n = 1; n <= 400; n++) {
      const before = difficultyAt(n - 1);
      const now = difficultyAt(n);
      expect(now.arrivalMs).toBeLessThanOrEqual(before.arrivalMs);
      expect(now.patienceMs).toBeLessThanOrEqual(before.patienceMs);
      expect(now.tolerance).toBeLessThanOrEqual(before.tolerance);
      expect(now.maxLemons).toBeGreaterThanOrEqual(before.maxLemons);
      expect(now.maxSugar).toBeGreaterThanOrEqual(before.maxSugar);
      expect(now.pinkChance).toBeGreaterThanOrEqual(before.pinkChance);
    }
  });

  it('keeps creeping long after the early ramp, down to a floor', () => {
    expect(difficultyAt(120).arrivalMs).toBeLessThan(difficultyAt(60).arrivalMs);
    const late = difficultyAt(2000);
    expect(late.arrivalMs).toBe(MIN_ARRIVAL_MS);
    expect(late.patienceMs).toBe(MIN_PATIENCE_MS);
    expect(late.tolerance).toBeGreaterThanOrEqual(0.15);
    expect(late.pinkChance).toBeLessThanOrEqual(0.5);
  });
});

describe('orders', () => {
  it('stay inside what the difficulty allows', () => {
    const rng = new Rng(11);
    for (const n of [0, 1, 2, 5, 8, 20, 100]) {
      const difficulty = difficultyAt(n);
      for (let i = 0; i < 200; i++) {
        const recipe = randomRecipe(rng, difficulty);
        expect(recipe.lemons).toBeGreaterThanOrEqual(1);
        expect(recipe.lemons).toBeLessThanOrEqual(Math.min(difficulty.maxLemons, MAX_LEMONS));
        expect(recipe.sugar).toBeGreaterThanOrEqual(0);
        expect(recipe.sugar).toBeLessThanOrEqual(Math.min(difficulty.maxSugar, MAX_SUGAR));
        if (difficulty.pinkChance === 0) expect(recipe.pink).toBe(false);
      }
    }
  });

  it('are the same for the same seed and vary within a day', () => {
    const make = (seed: number) => {
      const rng = new Rng(seed);
      return Array.from({ length: 30 }, () => recipeLabel(randomRecipe(rng, difficultyAt(30))));
    };
    expect(make(5)).toEqual(make(5));
    expect(make(5)).not.toEqual(make(6));
    expect(new Set(make(5)).size).toBeGreaterThan(8);
  });

  it('read naturally', () => {
    expect(recipeLabel({ lemons: 1, sugar: 0, ice: false, pink: false })).toBe('1 lemon, no sugar, no ice');
    expect(recipeLabel({ lemons: 3, sugar: 2, ice: true, pink: true })).toBe('3 lemons, 2 sugar, ice, pink sparkle');
  });
});

describe('scoring a drink', () => {
  it('is perfect anywhere inside the tolerance and falls away outside it', () => {
    expect(juiceAccuracy(2, 2, 0.2)).toBe(1);
    expect(juiceAccuracy(2, 2.2, 0.2)).toBe(1);
    expect(juiceAccuracy(2, 1.8, 0.2)).toBe(1);
    const near = juiceAccuracy(2, 2.4, 0.2);
    const far = juiceAccuracy(2, 2.8, 0.2);
    expect(near).toBeLessThan(1);
    expect(far).toBeLessThan(near);
    expect(juiceAccuracy(2, 0, 0.2)).toBe(0);
    expect(juiceAccuracy(1, 4.6, 0.2)).toBe(0);
  });

  it('gives a pickier cat less for the same pour', () => {
    expect(juiceAccuracy(3, 3.3, 0.15)).toBeLessThan(juiceAccuracy(3, 3.3, 0.3));
  });

  it('scores a drink that matches the order as 1', () => {
    expect(drinkAccuracy(order, right, 0.2)).toBe(1);
    expect(verdictFor(1)).toBe('perfect');
  });

  it('takes something off for each part that is wrong', () => {
    const perfect = drinkAccuracy(order, right, 0.2);
    for (const wrong of [
      { ...right, juice: 3 },
      { ...right, sugar: 2 },
      { ...right, sugar: 3 },
      { ...right, ice: false },
      { ...right, pink: true },
    ]) {
      expect(drinkAccuracy(order, wrong, 0.2)).toBeLessThan(perfect);
    }
    expect(drinkAccuracy(order, { ...right, sugar: 3 }, 0.2)).toBeLessThan(drinkAccuracy(order, { ...right, sugar: 2 }, 0.2));
  });

  it('refuses an empty glass, and a glass with juice but everything else wrong', () => {
    expect(verdictFor(drinkAccuracy(order, EMPTY_DRINK, 0.2))).toBe('refused');
    const pinkOrder: Recipe = { lemons: 2, sugar: 2, ice: true, pink: true };
    expect(drinkAccuracy(pinkOrder, { juice: 0, sugar: 0, ice: false, pink: false }, 0.2)).toBeLessThan(REFUSE_BELOW);
  });

  it('accepts a drink with one small slip', () => {
    expect(verdictFor(drinkAccuracy(order, { ...right, sugar: 2 }, 0.2))).toBe('yum');
    expect(verdictFor(drinkAccuracy(order, { ...right, ice: false }, 0.2))).toBe('yum');
  });
});

describe('tips', () => {
  const tip = (over: Partial<Parameters<typeof tipFor>[0]> = {}) =>
    tipFor({ order, accuracy: 1, patienceLeft: 1, streak: 0, tipBoost: 1, ...over });

  it('pay more for bigger and fancier drinks', () => {
    const small: Recipe = { lemons: 1, sugar: 0, ice: false, pink: false };
    const fancy: Recipe = { lemons: 4, sugar: 3, ice: true, pink: true };
    expect(basePrice(fancy)).toBeGreaterThan(basePrice(small));
    expect(tip({ order: fancy })).toBeGreaterThan(tip({ order: small }));
    expect(basePrice({ ...small, pink: true })).toBeGreaterThan(basePrice(small) + 2);
  });

  it('pay more for accuracy and for speed', () => {
    expect(tip({ accuracy: 0.7 })).toBeLessThan(tip());
    expect(tip({ patienceLeft: 0.1 })).toBeLessThan(tip());
  });

  it('grow with a streak of perfect drinks, up to a cap', () => {
    const fancy: Recipe = { lemons: 4, sugar: 3, ice: true, pink: true };
    expect(tip({ order: fancy, streak: 3 })).toBeGreaterThan(tip({ order: fancy }));
    expect(tip({ order: fancy, streak: 50 })).toBe(tip({ order: fancy, streak: 5 }));
  });

  it('grow with decor', () => {
    expect(tip({ tipBoost: 1.4 })).toBeGreaterThan(tip());
  });

  it('are nothing for a refused drink and at least a dollar for any other', () => {
    expect(tip({ accuracy: REFUSE_BELOW - 0.01 })).toBe(0);
    expect(tip({ accuracy: REFUSE_BELOW, patienceLeft: 0, order: { lemons: 1, sugar: 0, ice: false, pink: false } })).toBeGreaterThanOrEqual(1);
    expect(Number.isInteger(tip({ accuracy: 0.83, patienceLeft: 0.37 }))).toBe(true);
  });
});
