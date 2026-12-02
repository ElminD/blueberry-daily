import { useMemo } from 'react';
import { ColorImage } from '../pixels';
import { composeCustomer, customerLabel, type CustomerMood } from '.';

export interface CustomerCatProps {
  /** Which cat: the same seed is always the same cat. */
  seed: number;
  mood?: CustomerMood;
  /** Whole-number zoom; each sprite pixel becomes scale x scale screen pixels. */
  scale?: number;
  /** Hide from screen readers, for when a button around the cat already names it. */
  decorative?: boolean;
  className?: string;
}

/** Draws one customer cat with a readable label. */
export function CustomerCat({ seed, mood = 'calm', scale = 2, decorative = false, className }: CustomerCatProps) {
  const sprite = useMemo(() => composeCustomer(seed, mood), [seed, mood]);
  const label = decorative ? undefined : customerLabel(seed, mood);
  return <ColorImage sprite={sprite} scale={scale} label={label} className={className} />;
}
