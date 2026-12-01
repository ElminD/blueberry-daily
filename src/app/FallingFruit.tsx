// Pixel fruit drifting slowly down behind the home screen. Purely decorative: hidden from
// screen readers, ignores taps, and turned off when the phone asks for reduced motion.
import { Fruit, type FruitName } from '../sprites';
import './FallingFruit.css';

interface Drop {
  readonly name: FruitName;
  /** Horizontal position, as a percentage of the screen width. */
  readonly left: number;
  /** Seconds for one fall from above the top to below the bottom. */
  readonly duration: number;
  /** Negative, so the fruit are already spread down the screen when it opens. */
  readonly delay: number;
  /** Seconds for one side-to-side sway. */
  readonly sway: number;
}

/** Fixed, so every visit looks the same and tests are stable. Spread so no two fall together. */
export const DROPS: readonly Drop[] = [
  { name: 'blueberry', left: 6, duration: 26, delay: -3, sway: 5 },
  { name: 'lemon', left: 20, duration: 34, delay: -21, sway: 7 },
  { name: 'fig', left: 34, duration: 30, delay: -12, sway: 6 },
  { name: 'blueberries', left: 48, duration: 38, delay: -30, sway: 8 },
  { name: 'coconut', left: 62, duration: 32, delay: -6, sway: 6.5 },
  { name: 'lemon-slice', left: 76, duration: 28, delay: -17, sway: 5.5 },
  { name: 'blueberry', left: 88, duration: 36, delay: -26, sway: 7.5 },
  { name: 'fig', left: 14, duration: 40, delay: -35, sway: 6 },
  { name: 'coconut', left: 82, duration: 42, delay: -38, sway: 8 },
];

export function FallingFruit() {
  return (
    <div className="falling-fruit" aria-hidden data-testid="falling-fruit">
      {DROPS.map((drop, index) => (
        <div
          key={index}
          className="falling-fruit__drop"
          style={{
            left: `${drop.left}%`,
            animationDuration: `${drop.duration}s`,
            animationDelay: `${drop.delay}s`,
          }}
        >
          <div className="falling-fruit__sway" style={{ animationDuration: `${drop.sway}s` }}>
            <Fruit name={drop.name} scale={3} />
          </div>
        </div>
      ))}
    </div>
  );
}
