import { useMemo } from 'react';
import {
  blueberryLabel,
  composeBlueberry,
  type OutfitName,
  type PoseName,
  type ReactionName,
} from './blueberry';
import { toRuns } from './compose';

export interface SpriteProps {
  /** The pose, e.g. "sit" or "sleep-curled". */
  name?: PoseName;
  reaction?: ReactionName;
  outfit?: OutfitName;
  /** Whole-number zoom; each sprite pixel becomes scale x scale screen pixels. */
  scale?: number;
  /** Overrides the generated accessible label. */
  label?: string;
  className?: string;
}

/**
 * Draws a Blueberry Sprite as inline SVG: one rect per horizontal run of same-colored
 * pixels, with crisp edges so it stays sharp at any integer scale.
 */
export function Sprite({ name = 'sit', reaction, outfit, scale = 4, label, className }: SpriteProps) {
  const options = { pose: name, reaction, outfit };
  const sprite = useMemo(() => composeBlueberry({ pose: name, reaction, outfit }), [name, reaction, outfit]);
  const runs = useMemo(() => toRuns(sprite), [sprite]);
  const zoom = Math.max(1, Math.round(scale));
  return (
    <svg
      role="img"
      aria-label={label ?? blueberryLabel(options)}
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
