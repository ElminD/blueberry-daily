// Blueberry in his tie, hosting from behind his host stand, with a soft pixel spotlight
// behind him so his whiskers read against the background. He and the stand are two images
// on the same canvas, stand on top, so he can blink, bounce and slump behind it.
import { useMemo, type CSSProperties } from 'react';
import { composeBlueberry, PixelImage, type ReactionName } from '../sprites';
import { backdropFor } from '../sprites/backdrop';
import { cx } from '../ui/cx';
import { composeHostBlueberry, composeHostStand, HOST_X, hostLabel, hostMotion } from './host-stand';

/** A moment he reacts to with his whole body (see show.css): a right answer, a wrong one, the Final Clue. */
export type HostCue = 'right' | 'wrong' | 'final';

interface HostSpriteProps {
  reaction: ReactionName;
  /** Whole-number zoom of the 40-pixel-wide host sprite. */
  scale: number;
  cue?: HostCue;
  className?: string;
}

const STAND = composeHostStand();

export function HostSprite({ reaction, scale, cue, className }: HostSpriteProps) {
  const blueberry = useMemo(() => composeHostBlueberry(reaction), [reaction]);
  const motion = useMemo(() => hostMotion(reaction), [reaction]);
  // The spotlight fits round Blueberry alone; the stand is drawn over its lower half.
  const spotlight = useMemo(() => backdropFor(composeBlueberry({ pose: 'sit', reaction, outfit: 'tie' })), [reaction]);
  const style = { '--host-px': `${scale}px` } as CSSProperties;
  return (
    <div className={cx('show-host', className)} data-reaction={reaction} data-cue={cue} style={style}>
      <svg
        aria-hidden
        className="show-host__backdrop"
        width={spotlight.width * scale}
        height={spotlight.height * scale}
        viewBox={`0 0 ${spotlight.width} ${spotlight.height}`}
        shapeRendering="crispEdges"
        style={{ top: -spotlight.margin * scale, left: (HOST_X - spotlight.margin) * scale }}
      >
        {spotlight.runs.map((run) => (
          <rect key={run.y} x={run.x} y={run.y} width={run.length} height={1} />
        ))}
      </svg>
      <div className="show-host__figure">
        <PixelImage
          className="show-host__sprite"
          sprite={blueberry}
          motion={motion}
          scale={scale}
          label={hostLabel(reaction)}
        />
        <PixelImage className="show-host__stand" sprite={STAND} scale={scale} decorative />
      </div>
    </div>
  );
}
