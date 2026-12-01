import { useMemo } from 'react';
import { composeLemon, lemonLabel, lemonMotion, type LemonOutfitName, type LemonPoseName } from './lemon';
import { PixelImage } from './PixelImage';

export interface LemonSpriteProps {
  name?: LemonPoseName;
  outfit?: LemonOutfitName;
  /** Whole-number zoom; each sprite pixel becomes scale x scale screen pixels. */
  scale?: number;
  /** Overrides the generated accessible label. */
  label?: string;
  className?: string;
}

/** Draws Lemon as crisp inline SVG with a readable label, gently animated (see ./motion.ts). */
export function LemonSprite({ name = 'sit', outfit, scale = 4, label, className }: LemonSpriteProps) {
  const sprite = useMemo(() => composeLemon({ pose: name, outfit }), [name, outfit]);
  const motion = useMemo(() => lemonMotion({ pose: name, outfit }), [name, outfit]);
  return (
    <PixelImage
      sprite={sprite}
      motion={motion}
      scale={scale}
      label={label ?? lemonLabel({ pose: name, outfit })}
      className={className}
    />
  );
}
