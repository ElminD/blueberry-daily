// Checks a puzzle, and the whole set, against the rules in docs/MORE-GAMES.md.
import type { Puzzle } from './puzzles';

export const MAX_TILE_LETTERS = 12;
export const MAX_LABEL_LENGTH = 34;

const SMALL_WORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'are', 'also', 'start', 'sound', 'like', 'hide', 'read', 'same',
  'ways', 'things', 'parts', 'words', 'foods', 'animals', 'another', 'backward', 'play', 'fort',
]);

const normal = (text: string): string => text.toLowerCase().trim();
const lettersOf = (text: string): string => text.replace(/[^a-z]/gi, '');
const wordsOf = (text: string): string[] => normal(text).split(/[^a-z]+/).filter(Boolean);

/** What is wrong with one puzzle. An empty list means it passes. */
export function validatePuzzle(puzzle: Puzzle): string[] {
  const problems: string[] = [];
  if (puzzle.groups.length !== 4) return ['needs 4 groups'];

  const tiles: string[] = [];
  for (const [index, group] of puzzle.groups.entries()) {
    const name = `group ${index + 1} (${group.label})`;
    if (group.tiles.length !== 4) problems.push(`${name} needs 4 tiles`);
    if (group.label.length < 3 || group.label.length > MAX_LABEL_LENGTH) problems.push(`${name} label length`);
    for (const tile of group.tiles) {
      tiles.push(tile);
      const letters = lettersOf(tile).length;
      if (letters === 0 || letters > MAX_TILE_LETTERS) problems.push(`tile "${tile}" is ${letters} letters`);
      if (tile !== tile.trim() || tile.length > MAX_TILE_LETTERS + 3) problems.push(`tile "${tile}" is badly spaced`);
    }
    // No word of the label may sit inside one of its own tiles.
    for (const word of wordsOf(group.label)) {
      if (word.length < 3 || SMALL_WORDS.has(word)) continue;
      for (const tile of group.tiles) {
        if (normal(tile).includes(word)) problems.push(`${name}: label word "${word}" is inside tile "${tile}"`);
      }
    }
  }

  if (new Set(tiles.map(normal)).size !== 16) problems.push('the 16 tiles are not all different');
  if (puzzle.groups.every((group) => group.kind === 'category')) problems.push('needs at least one wordplay group');
  if (new Set(puzzle.groups.map((group) => normal(group.label))).size !== 4) problems.push('two groups share a label');

  if (puzzle.why.length < 2) problems.push('needs at least 2 notes on tricky tiles');
  const lower = tiles.map(normal);
  for (const { tile, note } of puzzle.why) {
    if (!lower.includes(normal(tile))) problems.push(`note is about "${tile}", which is not a tile`);
    if (note.trim().length < 20) problems.push(`note for "${tile}" is too short`);
  }
  return problems;
}

/** What is wrong with a set of puzzles: each puzzle, then repeats between puzzles. */
export function validateSet(puzzles: readonly Puzzle[]): string[] {
  const problems: string[] = [];
  const labels = new Map<string, number>();
  const tiles = new Map<string, number>();
  puzzles.forEach((puzzle, index) => {
    const number = index + 1;
    for (const problem of validatePuzzle(puzzle)) problems.push(`puzzle ${number}: ${problem}`);
    for (const group of puzzle.groups) {
      const label = normal(group.label);
      if (labels.has(label)) problems.push(`puzzle ${number}: group theme "${group.label}" was used in puzzle ${labels.get(label)}`);
      labels.set(label, number);
      for (const tile of group.tiles) {
        const key = normal(tile);
        if (tiles.has(key)) problems.push(`puzzle ${number}: tile "${tile}" was used in puzzle ${tiles.get(key)}`);
        tiles.set(key, number);
      }
    }
  });
  return problems;
}
