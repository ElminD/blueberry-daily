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

  test('the top floor is bare boards with a cat out in the open', () => {
    for (let day = 1; day <= 20; day++) {
      const top = createTowerPlan(day).floor(0);
      expect(top.cat).toBeDefined();
      expect(top.spot).toBe('perch');
      expect(top.bays).toEqual(['open', 'open']);
    }
  });

  test('every cat and every spot turns up, and the cats are spread out, never a long bare stretch', () => {
    const floors = floorsOf(1, 500);
    expect(new Set(floors.map((floor) => floor.cat).filter(Boolean))).toEqual(new Set(TOWER_CATS));
    expect(new Set(floors.map((floor) => floor.spot).filter(Boolean))).toEqual(new Set(TOWER_SPOTS));
    let bare = 0;
    for (const floor of floors) {
      bare = floor.cat ? 0 : bare + 1;
      expect(bare).toBeLessThanOrEqual(4);
    }
  });

  test('floors often have a different thing in each bay', () => {
    const floors = floorsOf(1, 300);
    const mixed = floors.filter((floor) => floor.bays[0] !== floor.bays[1] && !floor.bays.includes('open'));
    expect(mixed.length).toBeGreaterThan(40);
    // A house with a door next to a house with a window turns up.
    expect(floors.some((floor) => floor.bays.includes('door') && floor.bays.includes('window'))).toBe(true);
  });

  test('each floor is built to suit its cat', () => {
    for (const floor of floorsOf(2, 500)) {
      const mine = floor.bays[floor.bay];
      if (floor.spot === 'hammock') expect(mine).toBe(floor.cat === 'coconut' ? 'heavy-hammock' : 'hammock');
      if (floor.spot === 'door' || floor.spot === 'window' || floor.spot === 'box' || floor.spot === 'bed') expect(mine).toBe(floor.spot);
      if (floor.spot === 'hang') expect(mine).toBe('shelf');
      if (floor.spot === 'perch') {
        expect(mine).toBe('open');
        expect(floor.pose).toBeDefined();
      }
      // The rope is on one of the two posts beside the cat's bay.
      if (floor.spot === 'scratch') expect([floor.bay, floor.bay + 1]).toContain(floor.sisal);
      if (floor.pompom !== undefined) {
        expect(floor.bays[floor.pompom]).toBe('open');
        if (floor.cat) expect(floor.pompom).not.toBe(floor.bay);
      }
      // Only Coconut stretches a hammock like that.
      if (floor.bays.includes('heavy-hammock')) expect(floor.cat).toBe('coconut');
    }
  });
});
