// Checks that a Tiny Crossword puzzle is well formed. Used by the tests and the build script.
import { SIZE, layoutOf, type MiniPuzzle } from './rules';

/** The longest clue the clue bar can show in two lines on a 375px phone. */
export const MAX_CLUE_LENGTH = 58;

const letters = (text: string) => text.toLowerCase().replace(/[^a-z]/g, '');

/** What is wrong with the puzzle, in plain words. An empty list means it is fine. */
export function validatePuzzle(puzzle: MiniPuzzle): string[] {
  const problems: string[] = [];
  if (puzzle.rows.length !== SIZE || puzzle.rows.some((row) => !/^[a-z#]{5}$/.test(row))) {
    return ['The grid must be five rows of five letters or #.'];
  }
  const grid = puzzle.rows.join('');
  const blacks = [...grid].filter((ch) => ch === '#').length;
  if (blacks > 4) problems.push(`${blacks} black squares; at most 4.`);
  // Black squares sit in a tidy pattern: turning the grid half way round, or flipping it, gives the same pattern.
  const at = (i: number) => grid[i] === '#';
  const turned = Array.from({ length: SIZE * SIZE }, (_, i) => at(SIZE * SIZE - 1 - i));
  const flipped = Array.from({ length: SIZE * SIZE }, (_, i) => at(Math.floor(i / SIZE) * SIZE + (SIZE - 1 - (i % SIZE))));
  const flippedDown = Array.from({ length: SIZE * SIZE }, (_, i) => at((SIZE - 1 - Math.floor(i / SIZE)) * SIZE + (i % SIZE)));
  const transposed = Array.from({ length: SIZE * SIZE }, (_, i) => at((i % SIZE) * SIZE + Math.floor(i / SIZE)));
  const same = (other: boolean[]) => other.every((b, i) => b === at(i));
  if (blacks > 0 && !same(turned) && !same(flipped) && !same(flippedDown) && !same(transposed)) {
    problems.push('Black squares are not in a symmetric pattern.');
  }

  // Runs of one or two letters are not allowed, across or down.
  for (let k = 0; k < SIZE; k++) {
    for (const dir of ['across', 'down'] as const) {
      const line = Array.from({ length: SIZE }, (_, j) => (dir === 'across' ? grid[k * SIZE + j] : grid[j * SIZE + k])).join('');
      for (const run of line.split('#')) {
        if (run.length === 1 || run.length === 2) problems.push(`A run of ${run.length} in ${dir} line ${k + 1}.`);
      }
    }
  }

  const layout = layoutOf(puzzle);
  const acrossEntries = layout.entries.filter((e) => e.dir === 'A');
  const downEntries = layout.entries.filter((e) => e.dir === 'D');
  if (puzzle.across.length !== acrossEntries.length) {
    problems.push(`${puzzle.across.length} across clues for ${acrossEntries.length} entries.`);
  }
  if (puzzle.down.length !== downEntries.length) {
    problems.push(`${puzzle.down.length} down clues for ${downEntries.length} entries.`);
  }

  // Every square is in an across and a down entry.
  for (let i = 0; i < grid.length; i++) {
    if (grid[i] !== '#' && (layout.across[i] < 0 || layout.down[i] < 0)) problems.push(`Square ${i + 1} is not in both an across and a down entry.`);
  }

  // Numbering: a square is numbered exactly when an entry starts there.
  grid.split('').forEach((ch, i) => {
    if (ch === '#') return;
    const r = Math.floor(i / SIZE);
    const c = i % SIZE;
    const startsAcross = (c === 0 || grid[i - 1] === '#') && c + 2 < SIZE && grid[i + 1] !== '#' && grid[i + 2] !== '#';
    const startsDown = (r === 0 || grid[i - SIZE] === '#') && r + 2 < SIZE && grid[i + SIZE] !== '#' && grid[i + 2 * SIZE] !== '#';
    if ((layout.numbers[i] > 0) !== (startsAcross || startsDown)) problems.push(`Square ${i + 1} is numbered wrongly.`);
  });

  const seen = new Set<string>();
  for (const e of layout.entries) {
    const name = `${e.n} ${e.dir === 'A' ? 'Across' : 'Down'}`;
    if (seen.has(e.answer)) problems.push(`${e.answer} appears twice.`);
    seen.add(e.answer);
    if (!e.clue.trim()) problems.push(`${name} has no clue.`);
    if (e.clue.length > MAX_CLUE_LENGTH) problems.push(`${name} clue is ${e.clue.length} characters; at most ${MAX_CLUE_LENGTH}.`);
    if (letters(e.clue).includes(e.answer)) problems.push(`${name}: the answer is inside the clue.`);
    for (const word of e.clue.toLowerCase().split(/[^a-z]+/)) {
      if (word.length >= 4 && e.answer.length >= 4 && (word.startsWith(e.answer.slice(0, 4)) || e.answer.startsWith(word.slice(0, 4)))) {
        problems.push(`${name}: the clue word "${word}" is too close to the answer.`);
      }
    }
    if (/--|—|–/.test(e.clue)) problems.push(`${name}: no dashes in clues.`);
  }
  return problems;
}
