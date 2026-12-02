import type { Drink, Recipe } from './rules';
import { GLASS_LEMONS, MAX_LEMONS } from './rules';

// The glass in art pixels. The inside is 18 wide; one lemon of juice is 10 pixels of height.
const WIDTH = 26;
const HEIGHT = 54;
const LEFT = 3;
const INNER = 18;
const BOTTOM = 50;
const PER_LEMON = 10;
const TOP = BOTTOM - GLASS_LEMONS * PER_LEMON;

/** Where the sparkles sit in a pink drink, as [x, pixels above the bottom]. Only those under the surface show. */
const SPARKLES: readonly (readonly [number, number])[] = [
  [6, 3], [15, 4], [10, 7], [18, 8], [5, 10], [13, 12], [8, 15], [17, 16], [11, 19], [5, 21], [15, 23], [9, 26],
  [18, 27], [6, 30], [13, 32], [17, 35], [8, 37], [12, 40], [6, 42], [16, 43],
];
const SPARKLE_COLORS = ['#ffffff', '#fff7a8', '#ffffff', '#ff5fa8'];

/** The burst when the pink goes in: where each sparkle flies to from the middle of the glass. */
const BURST: readonly (readonly [number, number])[] = [
  [-9, -12], [9, -13], [-12, -2], [12, -3], [-7, 9], [8, 8], [0, -16], [1, 12],
];

function drinkLabel(drink: Drink): string {
  if (drink.juice <= 0 && drink.sugar === 0 && !drink.ice && !drink.pink) return 'An empty glass';
  const parts = [`${drink.juice.toFixed(1)} lemons of juice`];
  if (drink.sugar > 0) parts.push(`${drink.sugar} sugar`);
  if (drink.ice) parts.push('ice');
  if (drink.pink) parts.push('pink sparkle');
  return `The glass: ${parts.join(', ')}`;
}

interface GlassProps {
  drink: Drink;
  /** The order it is for: marks the fill line to stop at. */
  order: Recipe;
  /** The perfect zone round that line, in lemons. */
  tolerance: number;
}

/**
 * The glass being made: juice up to where she has squeezed, a marked line for every lemon, a green
 * band at the line this order wants, sugar on the bottom, ice on top, and sparkles if it is pink.
 */
export function Glass({ drink, order, tolerance }: GlassProps) {
  const juice = Math.round(drink.juice * PER_LEMON * 2) / 2;
  const surface = BOTTOM - juice;
  const target = BOTTOM - order.lemons * PER_LEMON;
  const band = tolerance * PER_LEMON;
  const juiceColor = drink.pink ? '#f7a1c8' : '#f8de72';
  const foam = drink.pink ? '#ffd9ea' : '#fff5c2';
  return (
    <svg
      className="stand-glass"
      role="img"
      aria-label={drinkLabel(drink)}
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      width={WIDTH * 3}
      height={HEIGHT * 3}
      shapeRendering="crispEdges"
    >
      {/* The glass: a pale inside between two walls and a thick bottom. */}
      <rect x={LEFT} y={TOP - 2} width={INNER} height={BOTTOM - TOP + 2} fill="#ffffff" opacity={0.55} />
      {juice > 0 && (
        <>
          <rect x={LEFT} y={surface} width={INNER} height={juice} fill={juiceColor} />
          <rect x={LEFT} y={surface} width={INNER} height={Math.min(1, juice)} fill={foam} />
        </>
      )}
      {/* Sugar settles on the bottom, one little heap per spoon. */}
      {Array.from({ length: drink.sugar }, (_, i) => (
        <g key={i}>
          <rect x={LEFT + 1 + i * 4} y={BOTTOM - 2} width={3} height={2} fill="#ffffff" />
          <rect x={LEFT + 2 + i * 4} y={BOTTOM - 3} width={1} height={1} fill="#ffffff" />
        </g>
      ))}
      {/* The perfect zone for this order, and its line. */}
      <rect x={LEFT} y={target - band} width={INNER} height={band * 2} fill="#2f9e4f" opacity={0.3} />
      {Array.from({ length: MAX_LEMONS }, (_, i) => {
        const y = BOTTOM - (i + 1) * PER_LEMON;
        const wanted = i + 1 === order.lemons;
        return <rect key={i} x={LEFT} y={y} width={wanted ? INNER : 5} height={1} fill={wanted ? '#1f6e36' : '#8a7f9a'} />;
      })}
      {/* A marker outside the glass, pointing at the line to stop at. */}
      <rect x={LEFT + INNER + 2} y={target - 1} width={3} height={3} fill="#1f6e36" />
      <rect x={LEFT + INNER + 1} y={target} width={1} height={1} fill="#1f6e36" />
      {drink.ice && (
        <g>
          {[5, 13].map((x, i) => {
            const y = Math.min(BOTTOM - 6, Math.max(TOP, surface - 2 + i));
            return (
              <g key={x}>
                <rect x={x} y={y} width={6} height={6} fill="#4a7fb8" />
                <rect x={x + 1} y={y + 1} width={4} height={4} fill="#cfe9ff" />
                <rect x={x + 1} y={y + 1} width={2} height={1} fill="#ffffff" />
              </g>
            );
          })}
        </g>
      )}
      {drink.pink && (
        <g className="stand-glass__sparkles">
          {SPARKLES.filter(([, up]) => up < juice).map(([x, up], i) => (
            <g key={i} className="stand-glass__sparkle" style={{ animationDelay: `${(-i * 0.23).toFixed(2)}s` }}>
              <rect x={LEFT + x - 3} y={BOTTOM - up - 1} width={3} height={1} fill={SPARKLE_COLORS[i % SPARKLE_COLORS.length]} />
              <rect x={LEFT + x - 2} y={BOTTOM - up - 2} width={1} height={3} fill={SPARKLE_COLORS[i % SPARKLE_COLORS.length]} />
            </g>
          ))}
          {/* The glitter that flies out the moment the pink goes in. It plays once, when this group first appears. */}
          {BURST.map(([dx, dy], i) => (
            <rect
              key={`burst-${i}`}
              className="stand-glass__burst"
              x={WIDTH / 2 - 1}
              y={(TOP + BOTTOM) / 2}
              width={2}
              height={2}
              fill={i % 2 ? '#ffffff' : '#ff6fb1'}
              style={{ ['--dx' as string]: `${dx}px`, ['--dy' as string]: `${dy}px` }}
            />
          ))}
        </g>
      )}
      <rect x={LEFT - 1} y={TOP - 2} width={1} height={BOTTOM - TOP + 2} fill="#5c1f43" />
      <rect x={LEFT + INNER} y={TOP - 2} width={1} height={BOTTOM - TOP + 2} fill="#5c1f43" />
      <rect x={LEFT - 1} y={BOTTOM} width={INNER + 2} height={2} fill="#5c1f43" />
    </svg>
  );
}
