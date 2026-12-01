// Blueberry in his tie, hosting, with the soft pixel backdrop the app uses
// behind sprites so his whiskers read on the light background.
import { useMemo } from 'react';
import { composeBlueberry, Sprite, type ReactionName } from '../sprites';
import { backdropFor } from '../sprites/backdrop';
import { cx } from '../ui/cx';

interface HostSpriteProps {
  reaction: ReactionName;
  /** Whole-number zoom of the 32-pixel sprite. */
  scale: number;
  className?: string;
}

export function HostSprite({ reaction, scale, className }: HostSpriteProps) {
  const backdrop = useMemo(() => backdropFor(composeBlueberry({ pose: 'sit', reaction, outfit: 'tie' })), [reaction]);
  return (
    <div className={cx('show-host', className)} data-reaction={reaction}>
      <svg
        aria-hidden
        className="show-host__backdrop"
        width={backdrop.width * scale}
        height={backdrop.height * scale}
        viewBox={`0 0 ${backdrop.width} ${backdrop.height}`}
        shapeRendering="crispEdges"
        style={{ top: -backdrop.margin * scale, left: -backdrop.margin * scale }}
      >
        {backdrop.runs.map((run) => (
          <rect key={run.y} x={run.x} y={run.y} width={run.length} height={1} />
        ))}
      </svg>
      <Sprite key={reaction} className="show-host__sprite" name="sit" reaction={reaction} outfit="tie" scale={scale} />
    </div>
  );
}
