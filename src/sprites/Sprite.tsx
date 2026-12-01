import { useMemo } from 'react';
import {
  blueberryLabel,
  blueberryMotion,
  composeBlueberry,
  type OutfitName,
  type PoseName,
  type ReactionName,
} from './blueberry';
import { PixelImage } from './PixelImage';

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

/** Draws a Blueberry Sprite as crisp inline SVG with a readable label, gently animated (see ./motion.ts). */
export function Sprite({ name = 'sit', reaction, outfit, scale = 4, label, className }: SpriteProps) {
  const sprite = useMemo(() => composeBlueberry({ pose: name, reaction, outfit }), [name, reaction, outfit]);
  const motion = useMemo(() => blueberryMotion({ pose: name, reaction, outfit }), [name, reaction, outfit]);
  return (
    <PixelImage
      sprite={sprite}
      motion={motion}
      scale={scale}
      label={label ?? blueberryLabel({ pose: name, reaction, outfit })}
      className={className}
    />
  );
}
