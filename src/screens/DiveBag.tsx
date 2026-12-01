// The Cheez-It bag, cut open down the front so you can see Blueberry diving through the crackers.
// His depth is the score so far: the opening is 0 and the bottom is the Level's maximum. With
// `from`, he starts at that depth and sinks to `depth`, which is how an outcome shows the new points.
import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { depthLabel, diveShare } from '../game/dive';
import { PixelImage, blueberryMotion, composeBlueberry, type SpriteMotion } from '../sprites';
import { cx } from '../ui/cx';
import './DiveBag.css';

interface DiveBagProps {
  depth: number;
  max: number;
  /** The depth he sinks from. Leave out to show him already at `depth`. */
  from?: number;
  size?: 'small' | 'large';
  className?: string;
}

/** Where the loose crackers sit in the bag, as percentages, so every bag looks the same. */
const CRACKERS: readonly (readonly [left: number, top: number, turn: number])[] = [
  [8, 6, -12], [62, 3, 8], [34, 14, 20], [76, 20, -6], [12, 27, 10], [50, 31, -18],
  [70, 40, 14], [22, 45, -8], [44, 54, 6], [6, 60, 16], [66, 62, -14], [30, 70, 12],
  [54, 76, -4], [10, 82, -16], [74, 84, 10], [38, 90, 18], [58, 93, -10], [20, 95, 4],
];

/** Cracker crumbs that puff out round his head when he lands: [sideways, up] in art pixels. */
const CRUMBS: readonly (readonly [dx: number, dy: number])[] = [
  [-8, 4],
  [-4, 8],
  [4, 8],
  [8, 4],
];

/** Head first, so his body stays still (a breath or hop would read upside down); only his face and tail move. */
const DIVER_MOTION: SpriteMotion = { ...blueberryMotion({ pose: 'sit', reaction: 'awe' }), mood: 'still' };

type DivePhase = 'still' | 'sinking' | 'landed';

/** How long the sink takes; matches the transition on .dive-bag__diver. */
export const DIVE_MS = 900;

export function DiveBag({ depth, max, from, size = 'small', className }: DiveBagProps) {
  const [shown, setShown] = useState(from ?? depth);
  // Sinking paddles his tail and wiggles him; landing puffs crumbs and settles him (DiveBag.css).
  const [phase, setPhase] = useState<DivePhase>('still');
  // One frame at the old depth, then sink: the CSS transition does the rest.
  useEffect(() => {
    if (shown === depth) return;
    const sink = () => {
      setShown(depth);
      setPhase('sinking');
    };
    if (typeof requestAnimationFrame === 'undefined') {
      sink();
      return;
    }
    const id = requestAnimationFrame(sink);
    return () => cancelAnimationFrame(id);
  }, [depth, shown]);
  // He lands when the 900ms sink in DiveBag.css is over.
  useEffect(() => {
    if (phase !== 'sinking') return;
    const id = setTimeout(() => setPhase('landed'), DIVE_MS);
    return () => clearTimeout(id);
  }, [phase]);

  const sprite = useMemo(() => composeBlueberry({ pose: 'sit', reaction: 'awe' }), []);
  const share = diveShare(shown, max);

  return (
    <div
      className={cx('dive-bag', `dive-bag--${size}`, phase !== 'still' && `dive-bag--${phase}`, className)}
      role="img"
      aria-label={`Blueberry in the Cheez-It bag, ${depthLabel(depth)} of ${max}`}
      data-depth={depth}
    >
      <div className="dive-bag__top" aria-hidden />
      <div className="dive-bag__body" aria-hidden>
        <div className="dive-bag__inside">
          {CRACKERS.map(([left, top, turn], index) => (
            <span key={index} className="dive-cracker" style={{ left: `${left}%`, top: `${top}%`, transform: `rotate(${turn}deg)` }} />
          ))}
          <div className="dive-bag__dust" />
          {/* Head first: the sitting sprite turned upside down, tail in the air. */}
          <div
            className="dive-bag__diver"
            style={{ top: `calc((100% - var(--diver-size)) * ${share})` }}
          >
            <PixelImage sprite={sprite} motion={DIVER_MOTION} scale={size === 'large' ? 2 : 1} decorative className="dive-bag__sprite" />
            {phase === 'landed' &&
              CRUMBS.map(([dx, dy], index) => (
                <span
                  key={index}
                  className="dive-crumb"
                  style={{ '--crumb-dx': dx, '--crumb-dy': dy } as CSSProperties}
                />
              ))}
          </div>
        </div>
        <div className="dive-bag__scale">
          <span>0</span>
          <span>{max}</span>
        </div>
      </div>
    </div>
  );
}
