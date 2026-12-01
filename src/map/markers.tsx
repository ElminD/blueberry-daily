// Pixel-art markers drawn on the map at a fixed screen size: her paw-print pin
// and a little blueberry on the real spot.
import type { Point } from './projection';

/** CSS pixels per art pixel. */
const PIXEL = 3;

// '#' is the fill; an outline is drawn one art pixel around it.
const PAW = [
  '..##.##..',
  '..##.##..',
  '##.....##',
  '##.###.##',
  '..#####..',
  '.#######.',
  '.#######.',
  '..##.##..',
];

const BERRY = [
  '...#.#...',
  '....#....',
  '..#####..',
  '.#######.',
  '#########',
  '#########',
  '#########',
  '.#######.',
  '..#####..',
];

/** The filled cells of a pattern, and the outline cells around them. */
function cells(pattern: readonly string[]) {
  const fill: [number, number][] = [];
  const set = new Set<string>();
  pattern.forEach((row, y) =>
    [...row].forEach((char, x) => {
      if (char === '#') {
        fill.push([x, y]);
        set.add(`${x},${y}`);
      }
    }),
  );
  const outline = new Map<string, [number, number]>();
  for (const [x, y] of fill) {
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const key = `${x + dx},${y + dy}`;
        if (!set.has(key)) outline.set(key, [x + dx, y + dy]);
      }
    }
  }
  return { fill, outline: [...outline.values()], width: pattern[0]!.length, height: pattern.length };
}

const PAW_CELLS = cells(PAW);
const BERRY_CELLS = cells(BERRY);

function PixelMarker({ at, art, className }: { at: Point; art: ReturnType<typeof cells>; className: string }) {
  const left = at.x - (art.width * PIXEL) / 2;
  const top = at.y - (art.height * PIXEL) / 2;
  return (
    <g className={className} transform={`translate(${left} ${top}) scale(${PIXEL})`} shapeRendering="crispEdges">
      {art.outline.map(([x, y]) => (
        <rect key={`o${x},${y}`} className={`${className}-outline`} x={x} y={y} width={1} height={1} />
      ))}
      {art.fill.map(([x, y]) => (
        <rect key={`f${x},${y}`} className={`${className}-fill`} x={x} y={y} width={1} height={1} />
      ))}
    </g>
  );
}

/** Her guess: a pink paw print centered on the spot. */
export function PawPin({ at }: { at: Point }) {
  return <PixelMarker at={at} art={PAW_CELLS} className="map-paw" />;
}

/** The real place: a blueberry centered on the spot, with a soft ring to catch the eye. */
export function BlueberryMarker({ at }: { at: Point }) {
  return (
    <g>
      <circle className="map-berry-ring" cx={at.x} cy={at.y} r={22} />
      <PixelMarker at={at} art={BERRY_CELLS} className="map-berry" />
    </g>
  );
}
