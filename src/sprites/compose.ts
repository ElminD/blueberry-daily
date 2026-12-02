import { CLEAR, PALETTE, TRANSPARENT, hexToRgb } from './palette';

/** A pixel grid: one string per row, one palette character per pixel. */
export type Grid = readonly string[];

/** A grid placed at an offset on the sprite canvas. */
export interface Layer {
  readonly grid: Grid;
  readonly x?: number;
  readonly y?: number;
}

/**
 * A sprite flattened to one palette character (or null for transparent) per pixel.
 *
 * A pixel may also hold a plain '#rrggbb' color in place of a palette character. Grids never do, but
 * the arcade's customer cats (src/arcade/customers) come in more colors than the palette has
 * characters, and this lets them be drawn, and sat under a salon wig, like any other sprite.
 */
export interface ComposedSprite {
  readonly width: number;
  readonly height: number;
  /** Row-major, length width * height. */
  readonly pixels: readonly (string | null)[];
}

export interface RgbaImage {
  readonly width: number;
  readonly height: number;
  /** Row-major RGBA bytes, length width * height * 4. */
  readonly data: Uint8ClampedArray;
}

/** The color of one pixel: the palette's color for a palette character, or the pixel itself when it is already a color. */
export const pixelColor = (ch: string): string => PALETTE[ch] ?? ch;

/** Stacks layers bottom to top onto an empty canvas. '.' keeps what is below, '_' clears it. */
export function composeLayers(width: number, height: number, layers: readonly Layer[]): ComposedSprite {
  const pixels: (string | null)[] = new Array(width * height).fill(null);
  for (const layer of layers) {
    const ox = layer.x ?? 0;
    const oy = layer.y ?? 0;
    layer.grid.forEach((row, ry) => {
      for (let rx = 0; rx < row.length; rx++) {
        const ch = row[rx];
        if (ch === TRANSPARENT) continue;
        const x = ox + rx;
        const y = oy + ry;
        if (x < 0 || y < 0 || x >= width || y >= height) continue;
        if (ch === CLEAR) {
          pixels[y * width + x] = null;
        } else if (ch in PALETTE) {
          pixels[y * width + x] = ch;
        } else {
          throw new Error(`Unknown sprite character "${ch}" at row ${ry}, column ${rx}`);
        }
      }
    });
  }
  return { width, height, pixels };
}

/** Turns a composed sprite into RGBA pixels (transparent pixels are all zero). */
export function toRgba(sprite: ComposedSprite): RgbaImage {
  const data = new Uint8ClampedArray(sprite.width * sprite.height * 4);
  sprite.pixels.forEach((ch, i) => {
    if (ch === null) return;
    const [r, g, b] = hexToRgb(pixelColor(ch));
    data[i * 4] = r;
    data[i * 4 + 1] = g;
    data[i * 4 + 2] = b;
    data[i * 4 + 3] = 255;
  });
  return { width: sprite.width, height: sprite.height, data };
}

export interface PixelRun {
  readonly x: number;
  readonly y: number;
  readonly length: number;
  readonly color: string;
}

/** Merges horizontal runs of the same color, so the SVG renderer draws few rects. */
export function toRuns(sprite: ComposedSprite): PixelRun[] {
  const runs: PixelRun[] = [];
  for (let y = 0; y < sprite.height; y++) {
    let x = 0;
    while (x < sprite.width) {
      const ch = sprite.pixels[y * sprite.width + x];
      if (ch === null) {
        x++;
        continue;
      }
      let end = x + 1;
      while (end < sprite.width && sprite.pixels[y * sprite.width + end] === ch) end++;
      runs.push({ x, y, length: end - x, color: pixelColor(ch) });
      x = end;
    }
  }
  return runs;
}
