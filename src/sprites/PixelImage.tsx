import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { cx } from '../ui/cx';
import { toRuns, type ComposedSprite, type PixelRun } from './compose';
import { animatedRuns, type SpriteMotion } from './motion';
import './motion.css';

export interface PixelImageProps {
  sprite: ComposedSprite;
  /** Whole-number zoom; each sprite pixel becomes scale x scale screen pixels. */
  scale?: number;
  /** Read aloud by screen readers. Required unless decorative. */
  label?: string;
  /** Hidden from screen readers, for ornaments like the fruit. */
  decorative?: boolean;
  /** Idle animation frames and mood (see src/sprites/motion.ts). Without it the image stays still. */
  motion?: SpriteMotion;
  className?: string;
}

const POP_CLASS = 'pixel-sprite--pop';

const Runs = ({ runs }: { runs: readonly PixelRun[] }) =>
  runs.map((run) => <rect key={`${run.x},${run.y}`} x={run.x} y={run.y} width={run.length} height={1} fill={run.color} />);

/**
 * Draws any composed pixel sprite as inline SVG: one rect per horizontal run of
 * same-colored pixels, with crisp edges so it stays sharp at any integer scale.
 *
 * With `motion`, the changing pixels of each animation frame get their own groups that
 * src/sprites/motion.css switches on and off, and the sprite gives a little hop when it
 * changes (a new face or outfit). Each sprite gets a random offset into its animation cycles
 * so two cats on one screen do not blink together.
 */
export function PixelImage({ sprite, scale = 4, label, decorative = false, motion, className }: PixelImageProps) {
  const drawn = useMemo(
    () => (motion ? animatedRuns(sprite, motion.frames) : { still: toRuns(sprite), frames: [] }),
    [sprite, motion],
  );
  const [seed] = useState(() => Math.random().toFixed(3));
  const ref = useRef<SVGSVGElement>(null);
  const shown = useRef<ComposedSprite | null>(null);
  useEffect(() => {
    const previous = shown.current;
    shown.current = sprite;
    const svg = ref.current;
    if (!motion || !svg || previous === null || previous === sprite) return;
    // Restart the one-shot hop by taking the class off, forcing a style pass, and putting it back.
    svg.classList.remove(POP_CLASS);
    void svg.getBoundingClientRect();
    svg.classList.add(POP_CLASS);
  }, [sprite, motion]);

  const zoom = Math.max(1, Math.round(scale));
  const a11y = decorative ? { 'aria-hidden': true } : { role: 'img', 'aria-label': label };
  const style: CSSProperties = { imageRendering: 'pixelated', display: 'block' };
  if (motion) (style as Record<string, string>)['--sprite-seed'] = seed;
  return (
    <svg
      {...a11y}
      ref={ref}
      className={cx(motion && 'pixel-sprite', className) || undefined}
      data-mood={motion?.mood}
      width={sprite.width * zoom}
      height={sprite.height * zoom}
      viewBox={`0 0 ${sprite.width} ${sprite.height}`}
      shapeRendering="crispEdges"
      style={style}
    >
      {motion ? (
        <g className="pixel-sprite__pop">
          <g className="pixel-sprite__hop">
            <g className="pixel-sprite__breath">
              <Runs runs={drawn.still} />
              {drawn.frames.map((frame) => [
                frame.off.length > 0 && (
                  <g key={`${frame.name}-off`} className="pixel-sprite__off" data-frame={frame.name}>
                    <Runs runs={frame.off} />
                  </g>
                ),
                <g key={`${frame.name}-on`} className="pixel-sprite__on" data-frame={frame.name}>
                  <Runs runs={frame.on} />
                </g>,
              ])}
            </g>
          </g>
        </g>
      ) : (
        <Runs runs={drawn.still} />
      )}
    </svg>
  );
}
