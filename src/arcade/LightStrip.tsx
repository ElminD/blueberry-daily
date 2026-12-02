import { cx } from '../ui/cx';
import './arcade.css';

/**
 * A row of little pixel lights that cycle through the rainbow, each a step behind the last, like
 * an RGB light strip. Under reduced motion they hold still, each on its own color (see arcade.css).
 */
export function LightStrip({ count = 16, className }: { count?: number; className?: string }) {
  return (
    <div className={cx('arcade-lights', className)} aria-hidden="true">
      {Array.from({ length: count }, (_, index) => (
        <span key={index} className="arcade-lights__bulb" style={{ animationDelay: `${(-index * 0.18).toFixed(2)}s` }} />
      ))}
    </div>
  );
}
