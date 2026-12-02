// One day at Lemon's Lemonade Stand, as plain data and plain functions. The screen calls `tick`
// with the time that has passed and the action functions when she taps; each returns the new state.
// Nothing here knows about React or the real clock, and all randomness comes from the seed in the
// state, so a test can play a whole day and get the same day every time.
import { describeCustomer } from '../customers';
import { Rng } from '../random';
import {
  EMPTY_DRINK,
  GLASS_LEMONS,
  SUGAR_LIMIT,
  difficultyAt,
  drinkAccuracy,
  randomRecipe,
  tipFor,
  verdictFor,
  type Drink,
  type Recipe,
  type Verdict,
} from './rules';
import { STATION_IDS, type Perks, type StationId } from './shop';

/** How many cats fit in the line. A cat keeps its spot until it leaves, so nothing shifts under her thumb. */
export const LINE_SPOTS = 4;

export interface Customer {
  readonly id: number;
  /** Which cat this is (see src/arcade/customers). */
  readonly seed: number;
  readonly order: Recipe;
  readonly drink: Drink;
  /** Waiting to be asked, or ordered and waiting for the drink. */
  readonly stage: 'waiting' | 'ordered';
  readonly patienceMs: number;
  readonly patienceMaxMs: number;
  /** This cat's perfect zone round the fill line, in lemons. Pickier cats have a thinner one. */
  readonly tolerance: number;
}

/** The last thing that happened to a customer, for the pop-up over the line. */
export interface Feedback {
  /** Goes up by one each time, so the screen can tell a new one from the last. */
  readonly key: number;
  readonly kind: 'tip' | 'refused' | 'walkout';
  readonly name: string;
  readonly tip: number;
  readonly verdict: Verdict | null;
}

export interface StaffState {
  /** How long Blueberry has been working up to the next order. */
  readonly orderMs: number;
  /** How long Fig has been working on her next step. */
  readonly mixMs: number;
  /** Above zero while Fig is off after a butterfly. */
  readonly distractedMs: number;
}

export interface RunState {
  /** The random stream's state. */
  readonly rng: number;
  readonly perks: Perks;
  readonly clockMs: number;
  /** Cats that have walked up so far, which sets the difficulty for the next one. */
  readonly spawned: number;
  readonly served: number;
  /** Unhappy cats so far: walkouts and refused drinks. */
  readonly strikes: number;
  readonly earnings: number;
  /** Perfect drinks in a row right now, and the longest row of the day. */
  readonly streak: number;
  readonly bestStreak: number;
  readonly spots: readonly (Customer | null)[];
  readonly nextArrivalMs: number;
  readonly nextId: number;
  /** Where Lemon is standing. */
  readonly station: StationId;
  /** The customer whose drink she is working on. */
  readonly activeId: number | null;
  readonly squeezing: boolean;
  readonly staff: StaffState;
  readonly feedback: Feedback | null;
  readonly over: boolean;
}

/** Blueberry asks one cat at a time, unhurried. */
export const BLUEBERRY_ORDER_MS = 1600;
/** Coconut squeezes at about half Lemon's starting speed. */
export const COCONUT_RATE = 0.45;
/** Fig does one thing (a spoon of sugar, the ice, the sparkle) this often. */
export const FIG_STEP_MS = 550;
/** After each thing she does, the chance a butterfly takes her away, and for how long. */
export const FIG_DISTRACT_CHANCE = 0.14;
export const FIG_DISTRACT_MS = 6000;
/** Fig starts mixing once the juice is this close to the line. */
const SQUEEZED_ENOUGH = 0.35;

type Mutable<T> = { -readonly [K in keyof T]: T[K] };

export function startRun(seed: number, perks: Perks): RunState {
  return {
    rng: seed | 0,
    perks,
    clockMs: 0,
    spawned: 0,
    served: 0,
    strikes: 0,
    earnings: 0,
    streak: 0,
    bestStreak: 0,
    spots: new Array<Customer | null>(LINE_SPOTS).fill(null),
    // The first cat is nearly at the counter when the stand opens.
    nextArrivalMs: 900,
    nextId: 1,
    station: 'order',
    activeId: null,
    squeezing: false,
    staff: { orderMs: 0, mixMs: 0, distractedMs: 0 },
    feedback: null,
    over: false,
  };
}

// --- Reading the state ---

const present = (spots: readonly (Customer | null)[]): Customer[] => spots.filter((c): c is Customer => c !== null);

/** Everyone in line, oldest first. */
export const customersOf = (state: RunState): Customer[] => present(state.spots).sort((a, b) => a.id - b.id);

/** The orders that have been taken, oldest first. */
export const openOrders = (state: RunState): Customer[] => customersOf(state).filter((c) => c.stage === 'ordered');

export const activeCustomer = (state: RunState): Customer | null =>
  state.activeId === null ? null : (state.spots.find((c) => c?.id === state.activeId) ?? null);

export const trayIsFull = (state: RunState): boolean => openOrders(state).length >= state.perks.traySlots;

// The tiny slack keeps a glass filled to exactly the edge of the zone from counting as short.
const needsJuice = (c: Customer) => c.drink.juice < c.order.lemons - Math.min(c.tolerance, SQUEEZED_ENOUGH) - 1e-9;
const needsMixing = (c: Customer) =>
  c.drink.sugar < c.order.sugar || (c.order.ice && !c.drink.ice) || (c.order.pink && !c.drink.pink);

/** The station a drink needs next. */
export function stationFor(customer: Customer): StationId {
  if (customer.stage === 'waiting') return 'order';
  if (needsJuice(customer)) return 'squeeze';
  return needsMixing(customer) ? 'mix' : 'serve';
}

/** How a cat in line looks: calm, then impatient, then upset as its patience runs down. */
export function moodOf(customer: Customer): 'calm' | 'grumpy' | 'sad' {
  const left = customer.patienceMs / customer.patienceMaxMs;
  return left > 0.5 ? 'calm' : left > 0.22 ? 'grumpy' : 'sad';
}

// --- Changing the state ---

const replaceCustomer = (state: RunState, next: Customer): RunState => ({
  ...state,
  spots: state.spots.map((c) => (c?.id === next.id ? next : c)),
});

/** Points Lemon at the oldest open order, or back to the counter when there is none. */
function pickNextOrder(state: RunState): RunState {
  const next = openOrders(state)[0];
  if (!next) return { ...state, activeId: null, station: 'order', squeezing: false };
  return { ...state, activeId: next.id, station: stationFor(next), squeezing: false };
}

function withOrderTaken(state: RunState, customer: Customer): RunState {
  const refill = customer.patienceMaxMs * state.perks.orderRefill;
  return replaceCustomer(state, {
    ...customer,
    stage: 'ordered',
    patienceMs: Math.min(customer.patienceMaxMs, customer.patienceMs + refill),
  });
}

/** Lemon takes a waiting cat's order and starts on it. Nothing happens if the tray is full. */
export function takeOrder(state: RunState, id: number): RunState {
  const customer = state.spots.find((c) => c?.id === id);
  if (state.over || !customer || customer.stage !== 'waiting' || trayIsFull(state)) return state;
  return { ...withOrderTaken(state, customer), activeId: id, station: 'squeeze', squeezing: false };
}

/** Picks which open order to work on, and walks to the station it needs next. */
export function selectOrder(state: RunState, id: number): RunState {
  const customer = state.spots.find((c) => c?.id === id);
  if (state.over || !customer || customer.stage !== 'ordered') return state;
  return { ...state, activeId: id, station: stationFor(customer), squeezing: false };
}

export function goTo(state: RunState, station: StationId): RunState {
  return state.over || state.station === station ? state : { ...state, station, squeezing: false };
}

/**
 * When Lemon finishes a step she walks on to the station the drink needs next, so a drink going
 * well is one tap per step. She never walks back on her own: a glass that needs fixing is her call.
 */
function walkOn(state: RunState): RunState {
  const customer = activeCustomer(state);
  if (state.over || !customer || customer.stage !== 'ordered') return state;
  const next = stationFor(customer);
  return STATION_IDS.indexOf(next) > STATION_IDS.indexOf(state.station) ? { ...state, station: next } : state;
}

/**
 * Starts or stops squeezing into the active glass. Only works at the squeeze station. Letting go
 * with the juice in the perfect zone sends her on to the next station.
 */
export function setSqueezing(state: RunState, on: boolean): RunState {
  const can = on && !state.over && state.station === 'squeeze' && activeCustomer(state)?.stage === 'ordered';
  if (state.squeezing === can) return state;
  return can ? { ...state, squeezing: true } : walkOn({ ...state, squeezing: false });
}

function changeDrink(state: RunState, station: StationId, change: (drink: Drink) => Drink): RunState {
  const customer = activeCustomer(state);
  if (state.over || state.station !== station || !customer || customer.stage !== 'ordered') return state;
  return walkOn(replaceCustomer(state, { ...customer, drink: change(customer.drink) }));
}

/** One more spoon of sugar. It cannot be taken out again, only poured away with the whole glass. */
export const addSugar = (state: RunState): RunState =>
  changeDrink(state, 'mix', (drink) => ({ ...drink, sugar: Math.min(SUGAR_LIMIT, drink.sugar + 1) }));

export const addIce = (state: RunState): RunState => changeDrink(state, 'mix', (drink) => ({ ...drink, ice: true }));

export const addPink = (state: RunState): RunState => changeDrink(state, 'mix', (drink) => ({ ...drink, pink: true }));

/** Pours the active glass away to start it again. It costs only the time. */
export function dumpGlass(state: RunState): RunState {
  const customer = activeCustomer(state);
  if (state.over || !customer || customer.stage !== 'ordered') return state;
  return { ...replaceCustomer(state, { ...customer, drink: EMPTY_DRINK }), squeezing: false, station: 'squeeze' };
}

/** Calls Fig back from her butterfly. */
export function callFigBack(state: RunState): RunState {
  return state.staff.distractedMs > 0 ? { ...state, staff: { ...state.staff, distractedMs: 0 } } : state;
}

/** Closes the stand now and keeps the day's tips. */
export function closeUp(state: RunState): RunState {
  return state.over ? state : { ...state, over: true, squeezing: false };
}

const afterStrike = (state: RunState): RunState => {
  const strikes = state.strikes + 1;
  return { ...state, strikes, streak: 0, over: strikes >= state.perks.maxStrikes, squeezing: false };
};

/** Hands the active drink over. The cat tips by how right it is and how fast it came, or refuses it. */
export function serve(state: RunState): RunState {
  const customer = activeCustomer(state);
  if (state.over || state.station !== 'serve' || !customer || customer.stage !== 'ordered') return state;
  const accuracy = drinkAccuracy(customer.order, customer.drink, customer.tolerance);
  const verdict = verdictFor(accuracy);
  const tip = tipFor({
    order: customer.order,
    accuracy,
    patienceLeft: customer.patienceMs / customer.patienceMaxMs,
    streak: state.streak,
    tipBoost: state.perks.tipBoost,
  });
  const feedback: Feedback = {
    key: (state.feedback?.key ?? 0) + 1,
    kind: verdict === 'refused' ? 'refused' : 'tip',
    name: describeCustomer(customer.seed).name,
    tip,
    verdict,
  };
  let next: RunState = { ...state, spots: state.spots.map((c) => (c?.id === customer.id ? null : c)), feedback };
  if (verdict === 'refused') {
    next = afterStrike(next);
  } else {
    const streak = verdict === 'perfect' ? state.streak + 1 : 0;
    const bestStreak = Math.max(state.bestStreak, streak);
    next = { ...next, served: state.served + 1, earnings: state.earnings + tip, streak, bestStreak };
  }
  return pickNextOrder(next);
}

/**
 * Moves the day on by `dtMs`: juice flows while she squeezes, the hired family do their jobs,
 * everyone in line loses a little patience, and now and then a new cat walks up.
 */
export function tick(state: RunState, dtMs: number): RunState {
  if (state.over || dtMs <= 0) return state;
  const { perks } = state;
  const rng = new Rng(state.rng);
  const spots: (Mutable<Customer> | null)[] = state.spots.map((c) => (c ? { ...c } : null));
  const staff: Mutable<StaffState> = { ...state.staff };
  const byAge = () => present(spots).sort((a, b) => a.id - b.id) as Mutable<Customer>[];
  const ordered = () => byAge().filter((c) => c.stage === 'ordered');
  let { activeId, station, feedback, strikes, streak, spawned, nextId, nextArrivalMs } = state;

  // Lemon squeezing.
  const active = spots.find((c) => c?.id === activeId) ?? null;
  if (state.squeezing && station === 'squeeze' && active?.stage === 'ordered') {
    active.drink = { ...active.drink, juice: Math.min(GLASS_LEMONS, active.drink.juice + (perks.squeezeRate * dtMs) / 1000) };
  }

  // Blueberry takes the oldest waiting cat's order whenever the tray has room.
  if (perks.staff.blueberry) {
    const waiting = byAge().find((c) => c.stage === 'waiting');
    if (waiting && ordered().length < perks.traySlots) {
      staff.orderMs += dtMs;
      if (staff.orderMs >= BLUEBERRY_ORDER_MS) {
        staff.orderMs = 0;
        waiting.stage = 'ordered';
        waiting.patienceMs = Math.min(waiting.patienceMaxMs, waiting.patienceMs + waiting.patienceMaxMs * perks.orderRefill);
        if (activeId === null) {
          activeId = waiting.id;
          station = 'squeeze';
        }
      }
    } else {
      staff.orderMs = 0;
    }
  }

  // Coconut fills the oldest glass that is short, and stops exactly on its line.
  if (perks.staff.coconut) {
    const lemonIsOn = (c: Customer) => state.squeezing && c.id === activeId;
    const glass = ordered().find((c) => c.drink.juice < c.order.lemons && !lemonIsOn(c));
    if (glass) {
      const juice = Math.min(glass.order.lemons, glass.drink.juice + (COCONUT_RATE * dtMs) / 1000);
      glass.drink = { ...glass.drink, juice };
    }
  }

  // Fig adds what the oldest squeezed drink still needs, one thing at a time, unless a butterfly has her.
  if (perks.staff.fig) {
    if (staff.distractedMs > 0) {
      staff.distractedMs = Math.max(0, staff.distractedMs - dtMs);
      staff.mixMs = 0;
    } else {
      const glass = ordered().find((c) => !needsJuice(c) && needsMixing(c));
      if (glass) {
        staff.mixMs += dtMs;
        if (staff.mixMs >= FIG_STEP_MS) {
          staff.mixMs = 0;
          const { drink, order } = glass;
          if (drink.sugar < order.sugar) glass.drink = { ...drink, sugar: drink.sugar + 1 };
          else if (order.ice && !drink.ice) glass.drink = { ...drink, ice: true };
          else glass.drink = { ...drink, pink: true };
          if (rng.chance(FIG_DISTRACT_CHANCE)) staff.distractedMs = FIG_DISTRACT_MS;
        }
      } else {
        staff.mixMs = 0;
      }
    }
  }

  // Everyone waits. A cat whose patience runs out walks off.
  let over = false;
  spots.forEach((customer, index) => {
    if (!customer) return;
    customer.patienceMs -= dtMs;
    if (customer.patienceMs > 0) return;
    spots[index] = null;
    strikes += 1;
    streak = 0;
    const name = describeCustomer(customer.seed).name;
    feedback = { key: (feedback?.key ?? 0) + 1, kind: 'walkout', name, tip: 0, verdict: null };
    if (strikes >= perks.maxStrikes) over = true;
  });

  // The next cat walks up if there is a free spot. An empty stand never stays empty for long.
  nextArrivalMs -= dtMs;
  if (present(spots).length === 0) nextArrivalMs = Math.min(nextArrivalMs, 1200);
  if (nextArrivalMs <= 0 && !over) {
    const free = spots.indexOf(null);
    if (free === -1) {
      nextArrivalMs = 700;
    } else {
      const difficulty = difficultyAt(spawned);
      const patienceMaxMs = Math.round(difficulty.patienceMs * perks.patienceBoost * (0.9 + 0.2 * rng.next()));
      spots[free] = {
        id: nextId,
        seed: rng.int(1, 0x7ffffffe),
        order: randomRecipe(rng, difficulty),
        drink: EMPTY_DRINK,
        stage: 'waiting',
        patienceMs: patienceMaxMs,
        patienceMaxMs,
        // Some cats are fussier than others on the same day.
        tolerance: difficulty.tolerance * (0.85 + 0.3 * rng.next()) + perks.toleranceBonus,
      };
      nextId += 1;
      spawned += 1;
      nextArrivalMs = difficulty.arrivalMs * (0.6 + 0.8 * rng.next());
    }
  }

  let next: RunState = {
    ...state,
    rng: rng.state,
    clockMs: state.clockMs + dtMs,
    spots,
    staff,
    activeId,
    station,
    feedback,
    strikes,
    streak,
    spawned,
    nextId,
    nextArrivalMs,
    over,
    squeezing: over ? false : state.squeezing,
  };
  // If the cat she was working for walked off, move on to the next order.
  if (activeId !== null && !spots.some((c) => c?.id === activeId)) next = pickNextOrder(next);
  return next;
}
