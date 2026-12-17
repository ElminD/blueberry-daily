// Small pieces shared by the play and result screens of Four of a Kind.
import type { PuzzleGroup } from './puzzles';
import { COLOR_NAMES } from './rules';

// Each difficulty has a color and a pixel symbol, so no group is told apart by color alone.
const SYMBOLS: readonly (readonly string[])[] = [
  ['.......', '.#####.', '.#####.', '.#####.', '.#####.', '.#####.', '.......'], // easiest: a square
  ['..###..', '.#####.', '#######', '#######', '#######', '.#####.', '..###..'], // a circle
  ['...#...', '..###..', '..###..', '.#####.', '.#####.', '#######', '#######'], // a triangle
  ['...#...', '..###..', '.#####.', '#######', '.#####.', '..###..', '...#...'], // hardest: a diamond
];

export const SYMBOL_NAMES = ['square', 'circle', 'triangle', 'diamond'] as const;

export function GroupSymbol({ level, size = 14 }: { level: number; size?: number }) {
  const rows = SYMBOLS[level] ?? SYMBOLS[0];
  return (
    <svg
      className="g-groups-symbol"
      width={size}
      height={size}
      viewBox="0 0 7 7"
      shapeRendering="crispEdges"
      aria-hidden="true"
      focusable="false"
    >
      {rows.map((row, y) =>
        [...row].map((cell, x) => (cell === '#' ? <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill="currentColor" /> : null)),
      )}
    </svg>
  );
}

/** A found group: its color and symbol, its theme, and its four tiles. */
export function GroupBar({ group, level, missed = false }: { group: PuzzleGroup; level: number; missed?: boolean }) {
  return (
    <div
      className={`g-groups-bar g-groups-bar--${level}${missed ? ' g-groups-bar--missed' : ''}`}
      role="group"
      aria-label={`${COLOR_NAMES[level]} group, ${SYMBOL_NAMES[level]}: ${group.label}. ${group.tiles.join(', ')}`}
    >
      <span className="g-groups-bar__label">
        <GroupSymbol level={level} size={14} />
        <span>{group.label}</span>
      </span>
      <span className="g-groups-bar__tiles">{group.tiles.join(', ')}</span>
    </div>
  );
}
