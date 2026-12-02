import { describe, expect, test } from 'vitest';
import { TOWER_CATS } from '../sprites/tower';
import { MIN_GAP, TOWER_SPOTS, createTowerPlan } from './towerPlan';

const floorsOf = (day: number, count: number, gap = MIN_GAP) => {
  const plan = createTowerPlan(day, gap);
  return Array.from({ length: count }, (_, index) => plan.floor(index));
};

describe('the cat tower plan', () => {
  test.each([8, 9, 12])('no cat is twice within %d floors, on any day', (gap) => {
    for (let day = 1; day <= 40; day++) {
      const lastSeen = new Map<string, number>();
      for (const floor of floorsOf(day, 300, gap)) {
        if (!floor.cat) continue;
        const before = lastSeen.get(floor.cat);
        if (before !== undefined) expect(floor.index - before).toBeGreaterThanOrEqual(gap);
        lastSeen.set(floor.cat, floor.index);
      }
    }
  });

  test('the same day builds the same tower, and floors can be asked for in any order', () => {
    const plan = createTowerPlan(3);
    const late = plan.floor(120);
    expect(floorsOf(3, 121)[120]).toEqual(late);
    expect(plan.floor(4)).toEqual(floorsOf(3, 5)[4]);
    expect(floorsOf(4, 60)).not.toEqual(floorsOf(3, 60));
  });

  test('the top floor has a cat out on the board', () => {
    for (let day = 1; day <= 20; day++) {
      const top = createTowerPlan(day).floor(0);
      expect(top.cat).toBeDefined();
      expect(top.spot).toBe('perch');
    }
  });

  test('every cat and every spot turns up, and the tower is never bare for long', () => {
    const floors = floorsOf(1, 400);
    expect(new Set(floors.map((floor) => floor.cat).filter(Boolean))).toEqual(new Set(TOWER_CATS));
    expect(new Set(floors.map((floor) => floor.spot).filter(Boolean))).toEqual(new Set(TOWER_SPOTS));
    let bare = 0;
    for (const floor of floors) {
      bare = floor.cat ? 0 : bare + 1;
      expect(bare).toBeLessThan(MIN_GAP);
    }
  });

  test('each floor is built to suit its cat', () => {
    for (const floor of floorsOf(2, 400)) {
      if (floor.spot === 'hammock') expect(floor.structure).toBe(floor.cat === 'coconut' ? 'heavy-hammock' : 'hammock');
      if (floor.spot === 'cubby') expect(floor.structure).toBe('cubby');
      if (floor.spot === 'scratch') expect(floor.structure).toBe(`sisal-${floor.side}`);
      if (floor.spot === 'hang') expect(floor.index).toBeGreaterThan(0);
      if (floor.spot === 'perch') expect(floor.pose).toBeDefined();
      if (floor.cat) expect(floor.pompom).toBe(false);
      // Only Coconut stretches a hammock like that.
      if (floor.structure === 'heavy-hammock') expect(floor.cat).toBe('coconut');
    }
  });
});
