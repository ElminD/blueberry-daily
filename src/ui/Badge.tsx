import type { ReactNode } from 'react';
import { cx } from './cx';
import './Badge.css';

export type RarityTier = 1 | 2 | 3 | 4;

type BadgeProps = {
  children: ReactNode;
  /** Plain label style, for Category names and general tags. */
  tone?: 'category' | 'success' | 'miss';
  /** Rarity tier style. Tier 4 is the most special. Overrides `tone`. */
  tier?: RarityTier;
  className?: string;
};

/** A small pixel label for Categories and Rarity tiers. */
export function Badge({ children, tone = 'category', tier, className }: BadgeProps) {
  const variant = tier ? `tier-${tier}` : tone;
  return (
    <span className={cx('bb-frame', 'bb-badge', `bb-badge--${variant}`, className)}>
      {tier === 4 && <span className="bb-badge__sparkle" aria-hidden="true" />}
      <span className="bb-badge__text">{children}</span>
    </span>
  );
}
