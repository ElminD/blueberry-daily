import { describe, expect, it } from 'vitest';
import { FakeStorage } from '../../daily/test-helpers';
import {
  BASE_SQUEEZE_RATE,
  HIRES,
  HIRE_IDS,
  LEMONADE_STORAGE_KEY,
  NEW_SAVE,
  UPGRADES,
  UPGRADE_IDS,
  bankRun,
  buyUpgrade,
  hire,
  isNewBest,
  loadLemonade,
  perksFor,
  saveLemonade,
  upgradeCost,
  type LemonadeSave,
} from './shop';

const rich: LemonadeSave = { ...NEW_SAVE, money: 100000 };

describe('the shop', () => {
  it('sells an upgrade one level at a time and takes the money', () => {
    const first = buyUpgrade({ ...NEW_SAVE, money: 100 }, 'squeezer');
    expect(first.upgrades.squeezer).toBe(1);
    expect(first.money).toBe(100 - UPGRADES.squeezer.costs[0]!);
    expect(upgradeCost(first, 'squeezer')).toBe(UPGRADES.squeezer.costs[1]);
  });

  it('does nothing when she cannot afford it', () => {
    const poor = { ...NEW_SAVE, money: UPGRADES.squeezer.costs[0]! - 1 };
    expect(buyUpgrade(poor, 'squeezer')).toBe(poor);
    expect(hire(poor, 'fig')).toBe(poor);
  });

  it('stops at the top level', () => {
    let save = rich;
    for (let i = 0; i < 10; i++) save = buyUpgrade(save, 'tray');
    expect(save.upgrades.tray).toBe(UPGRADES.tray.costs.length);
    expect(upgradeCost(save, 'tray')).toBeNull();
    expect(buyUpgrade(save, 'tray')).toBe(save);
  });

  it('prices each level higher than the last', () => {
    for (const id of UPGRADE_IDS) {
      const { costs } = UPGRADES[id];
      for (let i = 1; i < costs.length; i++) expect(costs[i]!).toBeGreaterThan(costs[i - 1]!);
    }
  });

  it('hires each of the family once, each to a station of their own', () => {
    let save = rich;
    for (const id of HIRE_IDS) save = hire(save, id);
    expect(save.hires).toEqual(HIRE_IDS);
    expect(save.money).toBe(rich.money - HIRE_IDS.reduce((sum, id) => sum + HIRES[id].cost, 0));
    expect(hire(save, 'blueberry')).toBe(save);
    expect(new Set(HIRE_IDS.map((id) => HIRES[id].station)).size).toBe(HIRE_IDS.length);
  });

  it('banks a day: tips in the jar, best day kept', () => {
    const first = bankRun(NEW_SAVE, 40, 9);
    expect(first).toMatchObject({ money: 40, runs: 1, best: { earnings: 40, served: 9 } });
    expect(isNewBest(first, 41)).toBe(true);
    expect(isNewBest(first, 40)).toBe(false);
    expect(isNewBest(NEW_SAVE, 0)).toBe(false);
    const second = bankRun(first, 25, 12);
    expect(second).toMatchObject({ money: 65, runs: 2, best: { earnings: 40, served: 12 } });
  });
});

describe('perks', () => {
  it('start from the plain stand', () => {
    const perks = perksFor(NEW_SAVE);
    expect(perks).toMatchObject({ squeezeRate: BASE_SQUEEZE_RATE, toleranceBonus: 0, traySlots: 2, patienceBoost: 1, tipBoost: 1, maxStrikes: 3 });
    expect(perks.staff).toEqual({ blueberry: false, coconut: false, fig: false });
  });

  it('get better with every level of every upgrade', () => {
    const score = (save: LemonadeSave) => {
      const p = perksFor(save);
      return p.squeezeRate + p.toleranceBonus + p.traySlots + p.patienceBoost + p.orderRefill + p.tipBoost + p.maxStrikes;
    };
    for (const id of UPGRADE_IDS) {
      let save = rich;
      for (let level = 0; level < UPGRADES[id].costs.length; level++) {
        const next = buyUpgrade(save, id);
        expect(score(next), `${id} level ${level + 1}`).toBeGreaterThan(score(save));
        save = next;
      }
    }
  });

  it('put the hired family on their stations', () => {
    expect(perksFor(hire(rich, 'coconut')).staff).toEqual({ blueberry: false, coconut: true, fig: false });
  });
});

describe('the save', () => {
  it('comes back as it was stored', () => {
    const storage = new FakeStorage();
    const save = bankRun(hire(buyUpgrade(rich, 'decor'), 'fig'), 33, 7);
    saveLemonade(storage, save);
    expect(loadLemonade(storage)).toEqual(save);
  });

  it('starts fresh with no storage, nothing saved, or rubbish saved', () => {
    expect(loadLemonade(null)).toEqual(NEW_SAVE);
    const storage = new FakeStorage();
    expect(loadLemonade(storage)).toEqual(NEW_SAVE);
    storage.setItem(LEMONADE_STORAGE_KEY, 'not json');
    expect(loadLemonade(storage)).toEqual(NEW_SAVE);
    storage.setItem(LEMONADE_STORAGE_KEY, 'null');
    expect(loadLemonade(storage)).toEqual(NEW_SAVE);
  });

  it('mends values that are missing or out of range', () => {
    const storage = new FakeStorage();
    storage.setItem(
      LEMONADE_STORAGE_KEY,
      JSON.stringify({ money: -5, upgrades: { squeezer: 99, tray: 'two', mystery: 4 }, hires: ['fig', 'dog', 'fig'], best: { earnings: 12.7 } }),
    );
    const save = loadLemonade(storage);
    expect(save.money).toBe(0);
    expect(save.upgrades.squeezer).toBe(UPGRADES.squeezer.costs.length);
    expect(save.upgrades.tray).toBe(0);
    expect(Object.keys(save.upgrades).sort()).toEqual([...UPGRADE_IDS].sort());
    expect(save.hires).toEqual(['fig']);
    expect(save.best).toEqual({ earnings: 12, served: 0 });
    expect(save.runs).toBe(0);
  });

  it('does not throw when storage does', () => {
    const broken = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('full');
      },
    };
    expect(loadLemonade(broken)).toEqual(NEW_SAVE);
    expect(() => saveLemonade(broken, rich)).not.toThrow();
  });
});
