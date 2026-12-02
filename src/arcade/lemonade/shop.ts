// What tips buy at Lemon's Lemonade Stand, and what is remembered on the phone: the tip jar, the
// upgrades, who has been hired and the best day so far. `perksFor` turns a save into the numbers
// a run plays with, so the run itself never looks at the shop.
import type { StorageLike } from '../../daily/progress';

export const UPGRADE_IDS = ['squeezer', 'glass', 'tray', 'parasol', 'samples', 'decor', 'bench'] as const;
export type UpgradeId = (typeof UPGRADE_IDS)[number];

export interface Upgrade {
  readonly id: UpgradeId;
  readonly name: string;
  /** What it does, in a few words. */
  readonly blurb: string;
  /** The price of each level in turn; its length is the top level. */
  readonly costs: readonly number[];
}

export const UPGRADES: Readonly<Record<UpgradeId, Upgrade>> = {
  squeezer: { id: 'squeezer', name: 'Turbo Squeezer', blurb: 'Lemons squeeze faster', costs: [30, 70, 150] },
  glass: { id: 'glass', name: 'Marked Glass', blurb: 'A wider perfect zone at each fill line', costs: [25, 60, 120] },
  tray: { id: 'tray', name: 'Bigger Tray', blurb: 'Take one more order at a time', costs: [40, 100] },
  parasol: { id: 'parasol', name: 'Pink Parasol', blurb: 'Cats in the shade wait longer', costs: [30, 75, 160] },
  samples: { id: 'samples', name: 'Free Samples', blurb: 'Taking an order wins back more patience', costs: [20, 50, 110] },
  decor: { id: 'decor', name: 'Fairy Lights', blurb: 'A prettier stand, bigger tips', costs: [35, 80, 170, 320] },
  bench: { id: 'bench', name: 'Comfy Bench', blurb: 'One more unhappy cat before closing', costs: [60, 180] },
};

/** The stations of the stand, in the order a drink goes through them. */
export const STATION_IDS = ['order', 'squeeze', 'mix', 'serve'] as const;
export type StationId = (typeof STATION_IDS)[number];

export const STATION_NAMES: Readonly<Record<StationId, string>> = {
  order: 'Order',
  squeeze: 'Squeeze',
  mix: 'Mix',
  serve: 'Serve',
};

export const HIRE_IDS = ['blueberry', 'coconut', 'fig'] as const;
export type HireId = (typeof HIRE_IDS)[number];

export interface Hire {
  readonly id: HireId;
  readonly name: string;
  /** The one station they run. Serving stays with Lemon: it is her stand. */
  readonly station: Exclude<StationId, 'serve'>;
  readonly blurb: string;
  readonly cost: number;
}

export const HIRES: Readonly<Record<HireId, Hire>> = {
  blueberry: {
    id: 'blueberry',
    name: 'Blueberry',
    station: 'order',
    blurb: "Lemon's brother takes the orders. Calm and steady.",
    cost: 140,
  },
  coconut: {
    id: 'coconut',
    name: 'Coconut',
    station: 'squeeze',
    blurb: 'Slow, but stops right on the line. Never spills.',
    cost: 190,
  },
  fig: {
    id: 'fig',
    name: 'Fig',
    station: 'mix',
    blurb: 'Mixes in a flash, until a butterfly goes by.',
    cost: 170,
  },
};

/** The best single day at the stand. */
export interface BestDay {
  readonly earnings: number;
  readonly served: number;
}

export interface LemonadeSave {
  /** The tip jar: what she has to spend. */
  readonly money: number;
  readonly upgrades: Readonly<Record<UpgradeId, number>>;
  readonly hires: readonly HireId[];
  readonly best: BestDay;
  /** Days played, which also makes each day's cats different. */
  readonly runs: number;
}

const NO_UPGRADES: Readonly<Record<UpgradeId, number>> = {
  squeezer: 0,
  glass: 0,
  tray: 0,
  parasol: 0,
  samples: 0,
  decor: 0,
  bench: 0,
};

export const NEW_SAVE: LemonadeSave = { money: 0, upgrades: NO_UPGRADES, hires: [], best: { earnings: 0, served: 0 }, runs: 0 };

export const LEMONADE_STORAGE_KEY = 'blueberry-daily:arcade:lemonade';

const wholeNumber = (value: unknown, max = Number.MAX_SAFE_INTEGER): number =>
  typeof value === 'number' && Number.isFinite(value) ? Math.min(max, Math.max(0, Math.floor(value))) : 0;

/** Reads the save, mending anything missing or out of range. Never throws. */
export function loadLemonade(storage: StorageLike | null | undefined): LemonadeSave {
  try {
    const raw = storage?.getItem(LEMONADE_STORAGE_KEY);
    if (!raw) return NEW_SAVE;
    const data = JSON.parse(raw) as Record<string, unknown> | null;
    if (!data || typeof data !== 'object') return NEW_SAVE;
    const savedUpgrades = (data.upgrades ?? {}) as Record<string, unknown>;
    const upgrades = { ...NO_UPGRADES };
    for (const id of UPGRADE_IDS) upgrades[id] = wholeNumber(savedUpgrades[id], UPGRADES[id].costs.length);
    const savedHires = Array.isArray(data.hires) ? data.hires : [];
    const best = (data.best ?? {}) as Record<string, unknown>;
    return {
      money: wholeNumber(data.money),
      upgrades,
      hires: HIRE_IDS.filter((id) => savedHires.includes(id)),
      best: { earnings: wholeNumber(best.earnings), served: wholeNumber(best.served) },
      runs: wholeNumber(data.runs),
    };
  } catch {
    return NEW_SAVE;
  }
}

export function saveLemonade(storage: StorageLike | null | undefined, save: LemonadeSave): void {
  try {
    storage?.setItem(LEMONADE_STORAGE_KEY, JSON.stringify(save));
  } catch {
    // Not worth bothering her about: the stand still works, it just forgets on reload.
  }
}

/** The price of the next level of an upgrade, or null when it is at its top level. */
export function upgradeCost(save: LemonadeSave, id: UpgradeId): number | null {
  return UPGRADES[id].costs[save.upgrades[id]] ?? null;
}

/** Buys the next level of an upgrade. Returns the save unchanged if she cannot afford it or it is maxed. */
export function buyUpgrade(save: LemonadeSave, id: UpgradeId): LemonadeSave {
  const cost = upgradeCost(save, id);
  if (cost === null || cost > save.money) return save;
  return { ...save, money: save.money - cost, upgrades: { ...save.upgrades, [id]: save.upgrades[id] + 1 } };
}

/** Hires a family member. Returns the save unchanged if she cannot afford it or they already work here. */
export function hire(save: LemonadeSave, id: HireId): LemonadeSave {
  if (save.hires.includes(id) || HIRES[id].cost > save.money) return save;
  return { ...save, money: save.money - HIRES[id].cost, hires: HIRE_IDS.filter((h) => h === id || save.hires.includes(h)) };
}

/** Puts a finished day in the books: the tips go in the jar and the best day is kept. */
export function bankRun(save: LemonadeSave, earnings: number, served: number): LemonadeSave {
  return {
    ...save,
    money: save.money + earnings,
    runs: save.runs + 1,
    best: { earnings: Math.max(save.best.earnings, earnings), served: Math.max(save.best.served, served) },
  };
}

/** True when a day beats the best so far on tips. */
export const isNewBest = (save: LemonadeSave, earnings: number): boolean => earnings > 0 && earnings > save.best.earnings;

/** The numbers a run plays with, worked out from what has been bought. */
export interface Perks {
  /** Lemons of juice per second while squeezing. */
  readonly squeezeRate: number;
  /** Added to every cat's perfect zone, in lemons. */
  readonly toleranceBonus: number;
  /** How many orders can be open at once. */
  readonly traySlots: number;
  /** Multiplies how long cats wait. */
  readonly patienceBoost: number;
  /** The share of a cat's patience that taking the order wins back. */
  readonly orderRefill: number;
  /** Multiplies every tip. */
  readonly tipBoost: number;
  /** Unhappy cats (walkouts and refused drinks) before the stand closes. */
  readonly maxStrikes: number;
  /** Which stations run themselves. */
  readonly staff: Readonly<Record<HireId, boolean>>;
}

export const BASE_SQUEEZE_RATE = 0.9;
const SQUEEZE_BOOSTS = [1, 1.2, 1.4, 1.6];

export function perksFor(save: LemonadeSave): Perks {
  const { squeezer, glass, tray, parasol, samples, decor, bench } = save.upgrades;
  return {
    squeezeRate: BASE_SQUEEZE_RATE * (SQUEEZE_BOOSTS[squeezer] ?? 1),
    toleranceBonus: 0.04 * glass,
    traySlots: 2 + tray,
    patienceBoost: 1 + 0.12 * parasol,
    orderRefill: 0.15 + 0.1 * samples,
    tipBoost: 1 + 0.1 * decor,
    maxStrikes: 3 + bench,
    staff: {
      blueberry: save.hires.includes('blueberry'),
      coconut: save.hires.includes('coconut'),
      fig: save.hires.includes('fig'),
    },
  };
}
