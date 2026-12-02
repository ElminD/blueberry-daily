// Pixel art for the arcade that is not tied to the shared sprite palette. The four family cats are
// drawn from single palette characters (src/sprites/palette.ts), which is right for them but has no
// room for a whole street of differently colored customer cats. An arcade sprite instead stores a
// real color per pixel, so a generator can recolor freely. It is drawn the same way as the family
// sprites: inline SVG, one rect per run of same-colored pixels.
import { useMemo } from 'react';

/** A sprite with one '#rrggbb' color (or null for transparent) per pixel. */
export interface ColorSprite {
  readonly width: number;
  readonly height: number;
  /** Row-major, length width * height. */
  readonly pixels: readonly (string | null)[];
}

export interface ColorRun {
  readonly x: number;
  readonly y: number;
  readonly length: number;
  readonly color: string;
}

/** Merges horizontal runs of the same color, so the SVG has few rects. */
export function colorRuns(sprite: ColorSprite): ColorRun[] {
  const runs: ColorRun[] = [];
  for (let y = 0; y < sprite.height; y++) {
    let x = 0;
    while (x < sprite.width) {
      const color = sprite.pixels[y * sprite.width + x];
      if (!color) {
        x++;
        continue;
      }
      let end = x + 1;
      while (end < sprite.width && sprite.pixels[y * sprite.width + end] === color) end++;
      runs.push({ x, y, length: end - x, color });
      x = end;
    }
  }
  return runs;
}

/** A small drawing surface for sprites that are easier to draw in code than to type out as grids. */
export class Painter {
  readonly pixels: (string | null)[];
  constructor(
    readonly width: number,
    readonly height: number,
  ) {
    this.pixels = new Array<string | null>(width * height).fill(null);
  }
  set(x: number, y: number, color: string | null): this {
    if (x >= 0 && y >= 0 && x < this.width && y < this.height) this.pixels[y * this.width + x] = color;
    return this;
  }
  rect(x: number, y: number, w: number, h: number, color: string | null): this {
    for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) this.set(xx, yy, color);
    return this;
  }
  /** A filled box with a one-pixel outline and its four corner pixels cut off. */
  box(x: number, y: number, w: number, h: number, fill: string, outline: string): this {
    this.rect(x, y, w, h, outline).rect(x + 1, y + 1, w - 2, h - 2, fill);
    for (const [cx, cy] of [[x, y], [x + w - 1, y], [x, y + h - 1], [x + w - 1, y + h - 1]] as const) this.set(cx, cy, null);
    return this;
  }
  /** Draws the rows of a little grid; '.' leaves what is there, other characters look up `colors`. */
  stamp(grid: readonly string[], x: number, y: number, colors: Readonly<Record<string, string>>): this {
    grid.forEach((row, ry) => {
      for (let rx = 0; rx < row.length; rx++) {
        const color = colors[row[rx]!];
        if (color) this.set(x + rx, y + ry, color);
      }
    });
    return this;
  }
  done(): ColorSprite {
    return { width: this.width, height: this.height, pixels: this.pixels };
  }
}

export interface ColorImageProps {
  sprite: ColorSprite;
  /** Whole-number zoom; each sprite pixel becomes scale x scale screen pixels. */
  scale?: number;
  /** Read aloud by screen readers. Without it the image is treated as decoration and hidden from them. */
  label?: string;
  className?: string;
}

/** Draws a ColorSprite as crisp inline SVG. */
export function ColorImage({ sprite, scale = 2, label, className }: ColorImageProps) {
  const runs = useMemo(() => colorRuns(sprite), [sprite]);
  const zoom = Math.max(1, Math.round(scale));
  const a11y = label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true };
  return (
    <svg
      {...a11y}
      className={className}
      width={sprite.width * zoom}
      height={sprite.height * zoom}
      viewBox={`0 0 ${sprite.width} ${sprite.height}`}
      shapeRendering="crispEdges"
      style={{ imageRendering: 'pixelated', display: 'block' }}
    >
      {runs.map((run) => (
        <rect key={`${run.x},${run.y}`} x={run.x} y={run.y} width={run.length} height={1} fill={run.color} />
      ))}
    </svg>
  );
}
