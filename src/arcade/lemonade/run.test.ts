import { describe, expect, it } from 'vitest';
import {
  BLUEBERRY_ORDER_MS,
  FIG_DISTRACT_MS,
  LINE_SPOTS,
  activeCustomer,
  addIce,
  addPink,
  addSugar,
  callFigBack,
  closeUp,
  customersOf,
  dumpGlass,
  goTo,
  moodOf,
  openOrders,
  selectOrder,
  serve,
  setSqueezing,
  startRun,
  stationFor,
  takeOrder,
  tick,
  type RunState,
} from './run';
import { GLASS_LEMONS, SUGAR_LIMIT } from './rules';
import { HIRE_IDS, NEW_SAVE, UPGRADES, UPGRADE_IDS, perksFor, type LemonadeSave, type Perks } from './shop';

const PLAIN = perksFor(NEW_SAVE);
const withStaff = (...ids: (typeof HIRE_IDS)[number][]): Perks => perksFor({ ...NEW_SAVE, hires: ids });
const MAXED: LemonadeSave = {
  ...NEW_SAVE,
  hires: [...HIRE_IDS],
  upgrades: Object.fromEntries(UPGRADE_IDS.map((id) => [id, UPGRADES[id].costs.length])) as LemonadeSave['upgrades'],
};

/** Runs the clock in small steps, as the screen does. */
function wait(state: RunState, ms: number, step = 50): RunState {
  for (let t = 0; t < ms && !state.over; t += step) state = tick(state, step);
  return state;
}

/** Waits until someone is in line. */
function untilFirstCat(state: RunState): RunState {
  while (customersOf(state).length === 0) state = tick(state, 50);
  return state;
}

/** Lemon makes the active drink exactly right and serves it. */
function makeAndServe(state: RunState): RunState {
  const { order } = activeCustomer(state)!;
  state = setSqueezing(goTo(state, 'squeeze'), true);
  while (activeCustomer(state)!.drink.juice < order.lemons - 0.02) state = tick(state, 10);
  state = goTo(setSqueezing(state, false), 'mix');
  for (let i = activeCustomer(state)!.drink.sugar; i < order.sugar; i++) state = addSugar(state);
  if (order.ice) state = addIce(state);
  if (order.pink) state = addPink(state);
  return serve(goTo(state, 'serve'));
}

/**
 * A simple player: takes orders when the tray has room, makes each drink right (a little slower
 * than a perfect machine), and serves it. `handsOff` only serves what the staff have finished.
 */
function playDay(seed: number, perks: Perks, { handsOff = false, limitMs = 30 * 60 * 1000 } = {}): RunState {
  let state = startRun(seed, perks);
  const step = 50;
  let busyMs = 0;
  while (!state.over && state.clockMs < limitMs) {
    state = tick(state, step);
    if (state.over) break;
    if (busyMs > 0) {
      busyMs -= step;
      continue;
    }
    const ready = openOrders(state).find((c) => stationFor(c) === 'serve');
    if (ready) {
      state = serve(goTo(selectOrder(state, ready.id), 'serve'));
      busyMs = 400;
      continue;
    }
    if (handsOff) continue;
    const waiting = customersOf(state).find((c) => c.stage === 'waiting');
    const active = activeCustomer(state);
    if (!active || active.stage !== 'ordered') {
      if (waiting) state = takeOrder(state, waiting.id);
      busyMs = 300;
      continue;
    }
    const next = stationFor(active);
    if (next === 'squeeze') {
      state = setSqueezing(goTo(state, 'squeeze'), true);
      while (!state.over && activeCustomer(state)?.id === active.id && activeCustomer(state)!.drink.juice < active.order.lemons - 0.03) {
        state = tick(state, 10);
      }
      state = setSqueezing(state, false);
      busyMs = 300;
    } else if (next === 'mix') {
      state = goTo(state, 'mix');
      const { drink, order } = active;
      if (drink.sugar < order.sugar) state = addSugar(state);
      else if (order.ice && !drink.ice) state = addIce(state);
      else state = addPink(state);
      busyMs = 350;
    }
  }
  return state;
}

describe('a day at the stand', () => {
  it('opens empty, with Lemon at the counter', () => {
    const state = startRun(1, PLAIN);
    expect(state.spots).toHaveLength(LINE_SPOTS);
    expect(customersOf(state)).toHaveLength(0);
    expect(state).toMatchObject({ station: 'order', activeId: null, earnings: 0, served: 0, strikes: 0, over: false });
  });

  it('is the same day for the same seed, and a different one for another', () => {
    const day = (seed: number) => {
      const state = wait(startRun(seed, PLAIN), 20000);
      return JSON.stringify(state);
    };
    expect(day(42)).toBe(day(42));
    expect(day(42)).not.toBe(day(43));
  });

  it('gives the same day whatever size the time steps are', () => {
    const coarse = wait(startRun(9, PLAIN), 12000, 100);
    const fine = wait(startRun(9, PLAIN), 12000, 20);
    expect(customersOf(fine).map((c) => [c.id, c.seed, c.order])).toEqual(customersOf(coarse).map((c) => [c.id, c.seed, c.order]));
  });

  it('brings the first cat quickly and then more, each keeping its spot', () => {
    let state = wait(startRun(3, PLAIN), 1500);
    expect(customersOf(state)).toHaveLength(1);
    const first = customersOf(state)[0]!;
    const spot = state.spots.indexOf(first);
    state = wait(state, 15000);
    expect(customersOf(state).length).toBeGreaterThan(1);
    expect(state.spots[spot]?.id).toBe(first.id);
  });

  it('never has more cats than spots', () => {
    let state = startRun(5, perksFor({ ...NEW_SAVE, upgrades: { ...NEW_SAVE.upgrades, bench: 2 } }));
    while (!state.over) {
      state = tick(state, 100);
      expect(customersOf(state).length).toBeLessThanOrEqual(LINE_SPOTS);
    }
  });
});

describe('taking orders', () => {
  it('starts the drink and sends Lemon to the squeezer', () => {
    let state = untilFirstCat(startRun(1, PLAIN));
    const cat = customersOf(state)[0]!;
    expect(stationFor(cat)).toBe('order');
    state = takeOrder(state, cat.id);
    expect(activeCustomer(state)).toMatchObject({ id: cat.id, stage: 'ordered' });
    expect(state.station).toBe('squeeze');
  });

  it('wins back some patience, never more than the cat started with', () => {
    let state = wait(untilFirstCat(startRun(1, PLAIN)), 10000);
    const before = customersOf(state)[0]!;
    state = takeOrder(state, before.id);
    const after = activeCustomer(state)!;
    expect(after.patienceMs).toBeGreaterThan(before.patienceMs);
    expect(after.patienceMs).toBeLessThanOrEqual(after.patienceMaxMs);
    const samples = perksFor({ ...NEW_SAVE, upgrades: { ...NEW_SAVE.upgrades, samples: 3 } });
    let generous = wait(untilFirstCat(startRun(1, samples)), 10000);
    generous = takeOrder(generous, customersOf(generous)[0]!.id);
    expect(activeCustomer(generous)!.patienceMs).toBeGreaterThan(after.patienceMs);
  });

  it('stops when the tray is full, and a bigger tray holds more', () => {
    const fill = (perks: Perks) => {
      let state = startRun(8, { ...perks, patienceBoost: 50 });
      while (customersOf(state).length < LINE_SPOTS) state = tick(state, 100);
      for (const cat of customersOf(state)) state = takeOrder(state, cat.id);
      return openOrders(state).length;
    };
    expect(fill(PLAIN)).toBe(2);
    expect(fill(perksFor({ ...NEW_SAVE, upgrades: { ...NEW_SAVE.upgrades, tray: 2 } }))).toBe(4);
  });
});

describe('making a drink', () => {
  const ordered = () => {
    const state = untilFirstCat(startRun(1, PLAIN));
    return takeOrder(state, customersOf(state)[0]!.id);
  };

  it('fills the glass only while she holds the squeeze, at the squeezer', () => {
    let state = ordered();
    state = wait(state, 500);
    expect(activeCustomer(state)!.drink.juice).toBe(0);
    state = wait(setSqueezing(state, true), 1000, 10);
    expect(activeCustomer(state)!.drink.juice).toBeCloseTo(PLAIN.squeezeRate, 1);
    const held = activeCustomer(state)!.drink.juice;
    state = wait(setSqueezing(state, false), 1000);
    expect(activeCustomer(state)!.drink.juice).toBe(held);
    expect(setSqueezing(goTo(state, 'mix'), true).squeezing).toBe(false);
  });

  it('squeezes faster with the turbo squeezer', () => {
    const turbo = perksFor({ ...NEW_SAVE, upgrades: { ...NEW_SAVE.upgrades, squeezer: 3 } });
    expect(turbo.squeezeRate).toBeGreaterThan(PLAIN.squeezeRate);
  });

  it('can overfill, but only to the brim', () => {
    const state = wait(setSqueezing(ordered(), true), 10000, 10);
    expect(activeCustomer(state)!.drink.juice).toBe(GLASS_LEMONS);
  });

  it('stops squeezing when she walks away', () => {
    const state = goTo(setSqueezing(ordered(), true), 'mix');
    expect(state.squeezing).toBe(false);
  });

  it('adds sugar, ice and pink at the mix station only', () => {
    let state = ordered();
    expect(addSugar(state)).toBe(state);
    expect(addIce(state)).toBe(state);
    // She walks on to serve once a drink has all it needs, so walk back to add more than asked.
    const atMix = (s: RunState) => goTo(s, 'mix');
    state = addPink(atMix(addIce(atMix(addSugar(atMix(addSugar(atMix(state))))))));
    expect(activeCustomer(state)!.drink).toMatchObject({ sugar: 2, ice: true, pink: true });
    for (let i = 0; i < 10; i++) state = addSugar(atMix(state));
    expect(activeCustomer(state)!.drink.sugar).toBe(SUGAR_LIMIT);
  });

  it('pours a glass away to start again', () => {
    let state = wait(setSqueezing(ordered(), true), 1000, 10);
    state = dumpGlass(addIce(goTo(state, 'mix')));
    expect(activeCustomer(state)!.drink).toEqual({ juice: 0, sugar: 0, ice: false, pink: false });
    expect(state.station).toBe('squeeze');
  });

  it('walks Lemon on when a step is done, and never back', () => {
    let state = ordered();
    const { order } = activeCustomer(state)!;
    // Letting go short of the line leaves her at the squeezer.
    state = setSqueezing(wait(setSqueezing(state, true), 200, 10), false);
    expect(state.station).toBe('squeeze');
    state = setSqueezing(state, true);
    while (activeCustomer(state)!.drink.juice < order.lemons - 0.02) state = tick(state, 10);
    state = setSqueezing(state, false);
    const needsMix = order.sugar > 0 || order.ice || order.pink;
    expect(state.station).toBe(needsMix ? 'mix' : 'serve');
    state = goTo(state, 'mix');
    for (let i = 0; i < order.sugar; i++) state = addSugar(state);
    if (order.ice) state = addIce(state);
    if (order.pink) state = addPink(state);
    if (needsMix) expect(state.station).toBe('serve');
    // One spoon too many is a mistake she has to notice herself.
    state = addSugar(goTo(state, 'mix'));
    expect(state.station).toBe('serve');
    expect(dumpGlass(state).station).toBe('squeeze');
  });

  it('knows which station a drink needs next', () => {
    let state = ordered();
    const { order } = activeCustomer(state)!;
    expect(stationFor(activeCustomer(state)!)).toBe('squeeze');
    state = setSqueezing(state, true);
    while (activeCustomer(state)!.drink.juice < order.lemons - 0.02) state = tick(state, 10);
    state = goTo(setSqueezing(state, false), 'mix');
    const needsMix = order.sugar > 0 || order.ice || order.pink;
    expect(stationFor(activeCustomer(state)!)).toBe(needsMix ? 'mix' : 'serve');
  });
});

describe('serving', () => {
  it('pays a tip for a right drink, counts it, and moves on', () => {
    let state = untilFirstCat(startRun(1, PLAIN));
    state = makeAndServe(takeOrder(state, customersOf(state)[0]!.id));
    expect(state.served).toBe(1);
    expect(state.earnings).toBeGreaterThan(0);
    expect(state.strikes).toBe(0);
    expect(state.streak).toBe(1);
    expect(state.feedback).toMatchObject({ kind: 'tip', verdict: 'perfect', tip: state.earnings });
    expect(customersOf(state)).toHaveLength(0);
    expect(state).toMatchObject({ activeId: null, station: 'order' });
  });

  it('only serves from the serve station', () => {
    let state = untilFirstCat(startRun(1, PLAIN));
    state = takeOrder(state, customersOf(state)[0]!.id);
    expect(serve(state)).toBe(state);
  });

  it('has an empty glass refused: no tip, an unhappy cat, the streak gone', () => {
    let state = untilFirstCat(startRun(1, PLAIN));
    state = makeAndServe(takeOrder(state, customersOf(state)[0]!.id));
    state = untilFirstCat(state);
    state = serve(goTo(takeOrder(state, customersOf(state)[0]!.id), 'serve'));
    expect(state.feedback).toMatchObject({ kind: 'refused', tip: 0 });
    expect(state).toMatchObject({ served: 1, strikes: 1, streak: 0, bestStreak: 1 });
  });

  it('tips better for a fast drink than a slow one', () => {
    const tipAfter = (delayMs: number) => {
      let state = untilFirstCat(startRun(1, PLAIN));
      state = wait(takeOrder(state, customersOf(state)[0]!.id), delayMs);
      return makeAndServe(selectOrder(state, openOrders(state)[0]!.id)).feedback!.tip;
    };
    expect(tipAfter(0)).toBeGreaterThan(tipAfter(25000));
  });

  it('moves Lemon on to the next open order after a serve', () => {
    let state = startRun(8, { ...PLAIN, patienceBoost: 50 });
    while (customersOf(state).length < 2) state = tick(state, 100);
    const [a, b] = customersOf(state);
    state = takeOrder(takeOrder(state, a!.id), b!.id);
    state = makeAndServe(selectOrder(state, a!.id));
    expect(state.activeId).toBe(b!.id);
    expect(state.station).toBe('squeeze');
  });
});

describe('patience', () => {
  it('runs down, and shows on the face', () => {
    let state = untilFirstCat(startRun(1, PLAIN));
    const cat = () => customersOf(state)[0]!;
    expect(moodOf(cat())).toBe('calm');
    state = wait(state, cat().patienceMaxMs * 0.6);
    expect(moodOf(state.spots.find((c) => c)!)).toBe('grumpy');
    state = wait(state, state.spots.find((c) => c)!.patienceMaxMs * 0.25);
    expect(moodOf(state.spots.find((c) => c)!)).toBe('sad');
  });

  it('lasts longer under the parasol', () => {
    const shade = perksFor({ ...NEW_SAVE, upgrades: { ...NEW_SAVE.upgrades, parasol: 3 } });
    const patience = (perks: Perks) => customersOf(untilFirstCat(startRun(1, perks)))[0]!.patienceMaxMs;
    expect(patience(shade)).toBeGreaterThan(patience(PLAIN));
  });

  it('ends in a walkout, and three walkouts close the stand', () => {
    let state = startRun(2, PLAIN);
    let lastStrikes = 0;
    while (!state.over) {
      state = tick(state, 100);
      if (state.strikes > lastStrikes) {
        expect(state.feedback?.kind).toBe('walkout');
        lastStrikes = state.strikes;
      }
    }
    expect(state.strikes).toBe(3);
    expect(tick(state, 1000)).toBe(state);
    expect(takeOrder(state, 1)).toBe(state);
  });

  it('allows more unhappy cats with the comfy bench', () => {
    const bench = perksFor({ ...NEW_SAVE, upgrades: { ...NEW_SAVE.upgrades, bench: 2 } });
    let state = startRun(2, bench);
    while (!state.over) state = tick(state, 100);
    expect(state.strikes).toBe(5);
  });

  it('moves Lemon on when the cat she was working for walks off', () => {
    let state = untilFirstCat(startRun(1, PLAIN));
    const id = customersOf(state)[0]!.id;
    state = takeOrder(state, id);
    while (state.spots.some((c) => c?.id === id)) state = tick(state, 100);
    expect(state.activeId).not.toBe(id);
  });

  it('lets her close up early and keep the tips', () => {
    let state = untilFirstCat(startRun(1, PLAIN));
    state = makeAndServe(takeOrder(state, customersOf(state)[0]!.id));
    const closed = closeUp(state);
    expect(closed.over).toBe(true);
    expect(closed.earnings).toBe(state.earnings);
    expect(closed.strikes).toBe(0);
  });
});

describe('the hired family', () => {
  it('Blueberry takes the orders, one at a time, while the tray has room', () => {
    let state = untilFirstCat(startRun(1, withStaff('blueberry')));
    expect(openOrders(state)).toHaveLength(0);
    state = wait(state, BLUEBERRY_ORDER_MS + 100);
    expect(openOrders(state)).toHaveLength(1);
    // With nothing else on her hands, Lemon is pointed at the new order.
    expect(state.activeId).toBe(openOrders(state)[0]!.id);
    expect(state.station).toBe('squeeze');
    state = wait(state, 40000);
    expect(openOrders(state).length).toBeLessThanOrEqual(state.perks.traySlots);
  });

  it('Coconut fills a glass slowly and stops exactly on the line', () => {
    let state = untilFirstCat(startRun(1, withStaff('coconut')));
    state = takeOrder(state, customersOf(state)[0]!.id);
    const { order } = activeCustomer(state)!;
    state = wait(state, 1000);
    const slow = activeCustomer(state)!.drink.juice;
    expect(slow).toBeGreaterThan(0);
    expect(slow).toBeLessThan(PLAIN.squeezeRate);
    state = wait(state, 12000);
    expect(activeCustomer(state)!.drink.juice).toBe(order.lemons);
  });

  it('Fig mixes what a squeezed drink still needs, and nothing it does not', () => {
    // Several days, so sugar, ice and pink all come up.
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      let state = startRun(seed, { ...withStaff('coconut', 'fig'), patienceBoost: 50, traySlots: 4 });
      state = wait(state, 60000);
      for (const cat of customersOf(state)) state = takeOrder(state, cat.id);
      state = wait(state, 90000);
      for (const cat of openOrders(state)) {
        if (stationFor(cat) !== 'serve') continue;
        expect(cat.drink.sugar).toBe(cat.order.sugar);
        expect(cat.drink.ice).toBe(cat.order.ice);
        expect(cat.drink.pink).toBe(cat.order.pink);
      }
      expect(openOrders(state).some((cat) => stationFor(cat) === 'serve')).toBe(true);
    }
  });

  it('Fig gets distracted now and then, and comes back when called or after a while', () => {
    let state = startRun(4, { ...withStaff('coconut', 'fig'), patienceBoost: 50, traySlots: 4 });
    let sawButterfly = false;
    for (let t = 0; t < 600000 && !sawButterfly; t += 100) {
      state = tick(state, 100);
      for (const cat of customersOf(state)) if (cat.stage === 'waiting') state = takeOrder(state, cat.id);
      const ready = openOrders(state).find((c) => stationFor(c) === 'serve');
      if (ready) state = serve(goTo(selectOrder(state, ready.id), 'serve'));
      sawButterfly = state.staff.distractedMs > 0;
    }
    expect(sawButterfly).toBe(true);
    expect(callFigBack(state).staff.distractedMs).toBe(0);
    expect(wait(state, FIG_DISTRACT_MS + 200).staff.distractedMs).toBe(0);
  });

  it('with all three hired, the stand makes right drinks on its own', () => {
    const state = playDay(12, perksFor({ ...NEW_SAVE, hires: [...HIRE_IDS] }), { handsOff: true });
    expect(state.served).toBeGreaterThan(5);
    expect(state.bestStreak).toBeGreaterThan(2);
  });
});

describe('whole days', () => {
  const SEEDS = [1, 2, 3, 4, 5];
  const average = (perks: Perks, pick: (state: RunState) => number, options = {}) =>
    SEEDS.reduce((sum, seed) => sum + pick(playDay(seed, perks, options)), 0) / SEEDS.length;

  it('always end, even for a good player with nothing bought', () => {
    for (const seed of SEEDS) {
      const state = playDay(seed, PLAIN);
      expect(state.over).toBe(true);
      expect(state.served).toBeGreaterThan(8);
      expect(state.earnings).toBeGreaterThan(30);
    }
  });

  it('always end, even with everything bought and everyone hired', () => {
    for (const seed of SEEDS) {
      const state = playDay(seed, perksFor(MAXED), { limitMs: 60 * 60 * 1000 });
      expect(state.over).toBe(true);
    }
  });

  it('go better with staff, and better still with everything', () => {
    const solo = average(PLAIN, (s) => s.served);
    const staffed = average(perksFor({ ...NEW_SAVE, hires: [...HIRE_IDS] }), (s) => s.served);
    const maxed = average(perksFor(MAXED), (s) => s.earnings);
    expect(staffed).toBeGreaterThan(solo);
    expect(maxed).toBeGreaterThan(average(PLAIN, (s) => s.earnings));
  });

  it('differ from day to day', () => {
    const results = new Set(SEEDS.map((seed) => `${playDay(seed, PLAIN).served}:${playDay(seed, PLAIN).earnings}`));
    expect(results.size).toBeGreaterThan(2);
  });
});
