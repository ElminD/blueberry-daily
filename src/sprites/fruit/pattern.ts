import { toRuns } from '../compose';
import { hexToRgb } from '../palette';
import { composeFruit, type FruitName } from '.';

/**
 * The page background: a sparse, repeating scatter of tiny pixel fruit at low contrast.
 * It is written once to page-pattern.svg (scripts/sprites/page-pattern.mjs) and used by
 * src/ui/theme.css; a test checks the file still matches the fruit grids.
 */

/** Tile size in fruit pixels. The page shows it at 2 CSS pixels per fruit pixel. */
export const PATTERN_WIDTH = 110;
export const PATTERN_HEIGHT = 130;

/**
 * The fruit are drawn as pale, opaque tints: each palette color mixed into a light base.
 * Blueberries fade toward a blue-white, so they sit just below the sky blue page; lemons
 * fade toward a warm cream and keep more of their color, because a washed-out yellow next
 * to sky blue reads as green. Coconuts fade toward cream and figs toward a lilac white.
 * All stay close to the page color so they never compete with text.
 */
export type TintFamily = 'blueberry' | 'lemon' | 'coconut' | 'fig';
export const PATTERN_TINTS: Readonly<Record<TintFamily, { readonly base: string; readonly strength: number }>> = {
  blueberry: { base: '#eef5fd', strength: 0.3 },
  lemon: { base: '#fffbef', strength: 0.5 },
  coconut: { base: '#fbf7ef', strength: 0.4 },
  fig: { base: '#f4eef8', strength: 0.35 },
};

/** Which tint a fruit uses. */
export function tintFamily(name: FruitName): TintFamily {
  if (name.startsWith('lemon')) return 'lemon';
  if (name === 'coconut' || name === 'fig') return name;
  return 'blueberry';
}

/** A palette color mixed into a tint base. */
export function tint(hex: string, { base, strength }: { base: string; strength: number }): string {
  const to = hexToRgb(base);
  const mixed = hexToRgb(hex).map((c, i) => Math.round(c * strength + to[i]! * (1 - strength)));
  return `#${mixed.map((c) => c.toString(16).padStart(2, '0')).join('')}`;
}

/** Where each fruit sits in the tile, spread out so the repeat does not look like a grid. */
export const PATTERN_PLACEMENTS: readonly { readonly name: FruitName; readonly x: number; readonly y: number }[] = [
  { name: 'blueberry', x: 10, y: 12 },
  { name: 'lemon', x: 66, y: 50 },
  { name: 'blueberry', x: 24, y: 96 },
  { name: 'fig', x: 62, y: 8 },
  { name: 'coconut', x: 78, y: 104 },
];

/** Builds the tile as a one-line SVG: one path per color, one subpath per pixel run. */
export function buildPagePattern(): string {
  const paths = new Map<string, string[]>();
  for (const { name, x: ox, y: oy } of PATTERN_PLACEMENTS) {
    const tints = PATTERN_TINTS[tintFamily(name)];
    for (const run of toRuns(composeFruit(name))) {
      const d = `M${ox + run.x} ${oy + run.y}h${run.length}v1h-${run.length}z`;
      const color = tint(run.color, tints);
      const list = paths.get(color) ?? [];
      list.push(d);
      paths.set(color, list);
    }
  }
  const body = [...paths.entries()].map(([color, d]) => `<path fill="${color}" d="${d.join('')}"/>`).join('');
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${PATTERN_WIDTH}" height="${PATTERN_HEIGHT}" ` +
    `viewBox="0 0 ${PATTERN_WIDTH} ${PATTERN_HEIGHT}" shape-rendering="crispEdges">` +
    `${body}</svg>`
  );
}
