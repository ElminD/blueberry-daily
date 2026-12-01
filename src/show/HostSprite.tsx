// Blueberry in his tie, hosting from behind his host stand, with a soft pixel spotlight
// behind him so his whiskers read against the background.
import { useMemo } from 'react';
import { composeBlueberry, PixelImage, type ReactionName } from '../sprites';
import { backdropFor } from '../sprites/backdrop';
import { cx } from '../ui/cx';
import { composeHost, HOST_X, hostLabel } from './host-stand';

interface HostSpriteProps {
  reaction: ReactionName;
  /** Whole-number zoom of the 40-pixel-wide host sprite. */
  scale: number;
  className?: string;
}

export function HostSprite({ reaction, scale, className }: HostSpriteProps) {
  const host = useMemo(() => composeHost(reaction), [reaction]);
  // The spotlight fits round Blueberry alone; the stand is drawn over its lower half.
  const spotlight = useMemo(() => backdropFor(composeBlueberry({ pose: 'sit', reaction, outfit: 'tie' })), [reaction]);
  return (
    <div className={cx('show-host', className)} data-reaction={reaction}>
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
      <PixelImage key={reaction} className="show-host__sprite" sprite={host} scale={scale} label={hostLabel(reaction)} />
    </div>
  );
}
