import type { ComposedSprite } from './compose';

export interface Backdrop {
  /** Size of the backdrop canvas in sprite pixels; it is bigger than the sprite by `margin` on every side. */
  readonly width: number;
  readonly height: number;
  readonly margin: number;
  /** Horizontal runs of filled pixels, in backdrop canvas coordinates. */
  readonly runs: readonly { readonly x: number; readonly y: number; readonly length: number }[];
}

/**
 * A pixel ellipse that fits around the visible part of a sprite, drawn on the same
 * pixel grid so its stepped edge matches the sprite. It sits behind sprites on the
 * light app background so the white whiskers and muzzle keep an edge to read against.
 */
export function backdropFor(sprite: ComposedSprite, margin = 2): Backdrop {
  let minX = sprite.width;
  let minY = sprite.height;
  let maxX = -1;
  let maxY = -1;
  sprite.pixels.forEach((ch, i) => {
    if (ch === null) return;
    const x = i % sprite.width;
    const y = Math.floor(i / sprite.width);
    minX = Math.min(minX, x);
    maxX = Math.max(maxX, x);
    minY = Math.min(minY, y);
    maxY = Math.max(maxY, y);
  });
  const width = sprite.width + margin * 2;
  const height = sprite.height + margin * 2;
  const runs: { x: number; y: number; length: number }[] = [];
  if (maxX < 0) return { width, height, margin, runs };

  const cx = (minX + maxX + 1) / 2 + margin;
  const cy = (minY + maxY + 1) / 2 + margin;
  const rx = (maxX - minX + 1) / 2 + margin;
  const ry = (maxY - minY + 1) / 2 + margin;
  for (let y = 0; y < height; y++) {
    const dy = (y + 0.5 - cy) / ry;
    if (Math.abs(dy) > 1) continue;
    const half = rx * Math.sqrt(1 - dy * dy);
    const start = Math.max(0, Math.round(cx - half));
    const end = Math.min(width, Math.round(cx + half));
    if (end > start) runs.push({ x: start, y, length: end - start });
  }
  return { width, height, margin, runs };
}
