import { useMemo } from 'react';
import { PixelImage } from '../PixelImage';
import { composeFruit, fruitLabel, type FruitName } from '.';

export interface FruitProps {
  name: FruitName;
  scale?: number;
  /** Fruit are ornaments, so they are hidden from screen readers unless this is false. */
  decorative?: boolean;
  className?: string;
}

/** A small pixel blueberry or lemon. */
export function Fruit({ name, scale = 2, decorative = true, className }: FruitProps) {
  const sprite = useMemo(() => composeFruit(name), [name]);
  return (
    <PixelImage
      sprite={sprite}
      scale={scale}
      decorative={decorative}
      label={decorative ? undefined : fruitLabel(name)}
      className={className}
    />
  );
}
