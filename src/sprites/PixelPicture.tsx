import type { CSSProperties } from 'react';
import type { ComposedSprite } from './compose';
import { pngUrl } from './png';

const STYLE: CSSProperties = {
  display: 'block',
  // Taps go to the button it sits in, and a long press does not offer to save the picture.
  pointerEvents: 'none',
  WebkitTouchCallout: 'none',
  userSelect: 'none',
  imageRendering: 'pixelated',
};

interface PixelPictureProps {
  sprite: ComposedSprite;
  /** Whole-number zoom; each sprite pixel becomes scale x scale screen pixels. */
  scale: number;
}

/**
 * A still, decorative sprite as a single image. Looks the same as PixelImage, which draws an element
 * per run of color and can animate; use this one where there are many sprites or big ones.
 */
export function PixelPicture({ sprite, scale }: PixelPictureProps) {
  return <img src={pngUrl(sprite)} alt="" width={sprite.width * scale} height={sprite.height * scale} draggable={false} style={STYLE} />;
}
