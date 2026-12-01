import { composeLayers, type ComposedSprite, type Layer } from '../compose';
import { BLUEBERRY, BLUEBERRY_LEAF, COCONUT, FIG, LEMON, LEMON_SLICE, SMALL_BLUEBERRY } from './grids';

export const FRUIT_NAMES = ['blueberry', 'blueberries', 'lemon', 'lemon-slice', 'coconut', 'fig'] as const;
export type FruitName = (typeof FRUIT_NAMES)[number];

interface FruitDefinition {
  /** Read aloud when a fruit is not decorative. */
  readonly label: string;
  readonly width: number;
  readonly height: number;
  readonly layers: readonly Layer[];
}

const FRUIT: Readonly<Record<FruitName, FruitDefinition>> = {
  blueberry: { label: 'A blueberry', width: 13, height: 13, layers: [{ grid: BLUEBERRY }] },
  blueberries: {
    label: 'Two blueberries with a leaf',
    width: 16,
    height: 16,
    layers: [
      { grid: SMALL_BLUEBERRY, x: 0, y: 3 },
      { grid: SMALL_BLUEBERRY, x: 5, y: 5 },
      { grid: BLUEBERRY_LEAF, x: 8, y: 0 },
    ],
  },
  lemon: { label: 'A lemon', width: 16, height: 13, layers: [{ grid: LEMON }] },
  'lemon-slice': { label: 'A lemon slice', width: 15, height: 15, layers: [{ grid: LEMON_SLICE }] },
  coconut: { label: 'Half a coconut', width: 15, height: 12, layers: [{ grid: COCONUT }] },
  fig: { label: 'A fig', width: 13, height: 14, layers: [{ grid: FIG }] },
};

/** The layers of one fruit and the canvas they sit on. */
export function fruitDefinition(name: FruitName): FruitDefinition {
  const def = FRUIT[name];
  if (!def) throw new Error(`Unknown fruit "${name}"`);
  return def;
}

/** Composes one fruit on its own small canvas. */
export function composeFruit(name: FruitName): ComposedSprite {
  const { width, height, layers } = fruitDefinition(name);
  return composeLayers(width, height, layers);
}

export function fruitLabel(name: FruitName): string {
  return fruitDefinition(name).label;
}

/** Every raw fruit grid, for format tests. */
export const ALL_FRUIT_GRIDS = { BLUEBERRY, SMALL_BLUEBERRY, BLUEBERRY_LEAF, LEMON, LEMON_SLICE, COCONUT, FIG } as const;
