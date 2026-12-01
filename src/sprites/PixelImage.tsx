import { useMemo } from 'react';
import { toRuns, type ComposedSprite } from './compose';

export interface PixelImageProps {
  sprite: ComposedSprite;
  /** Whole-number zoom; each sprite pixel becomes scale x scale screen pixels. */
  scale?: number;
  /** Read aloud by screen readers. Required unless decorative. */
  label?: string;
  /** Hidden from screen readers, for ornaments like the fruit. */
  decorative?: boolean;
  className?: string;
}

/**
 * Draws any composed pixel sprite as inline SVG: one rect per horizontal run of
 * same-colored pixels, with crisp edges so it stays sharp at any integer scale.
 */
export function PixelImage({ sprite, scale = 4, label, decorative = false, className }: PixelImageProps) {
  const runs = useMemo(() => toRuns(sprite), [sprite]);
  const zoom = Math.max(1, Math.round(scale));
  const a11y = decorative ? { 'aria-hidden': true } : { role: 'img', 'aria-label': label };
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
