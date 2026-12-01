// The 6 x 5 grid of letter tiles.
import { memo } from 'react';
import { cx } from '../ui/cx';
import { MARK_NAMES } from './labels';
import { MAX_GUESSES, WORD_LENGTH, scoreGuess, type Mark } from './rules';

interface TileProps {
  letter: string;
  mark?: Mark;
  /** A letter Blueberry revealed, shown faintly until she types there. */
  ghost?: string;
  /** Order in the row's reveal, for the staggered flip. */
  revealIndex?: number;
  small?: boolean;
}

export function Tile({ letter, mark, ghost, revealIndex, small }: TileProps) {
  const shown = letter || ghost || '';
  const label = letter
    ? mark
      ? `${letter.toUpperCase()}, ${MARK_NAMES[mark]}`
      : letter.toUpperCase()
    : ghost
      ? `Hint: ${ghost.toUpperCase()}`
      : 'empty';
  return (
    <span
      role="img"
      aria-label={label}
      className={cx(
        'word-tile',
        small && 'word-tile--small',
        mark && `word-mark word-mark--${mark}`,
        !mark && letter && 'word-tile--typed',
        !letter && ghost && 'word-tile--ghost',
        revealIndex !== undefined && 'word-tile--reveal',
      )}
      style={revealIndex !== undefined ? { animationDelay: `${revealIndex * 100}ms` } : undefined}
    >
      {shown.toUpperCase()}
    </span>
  );
}

interface WordBoardProps {
  answer: string;
  guesses: readonly string[];
  /** Letters typed in the current row. */
  typed: string;
  /** Row index currently flipping over, or null. */
  revealRow: number | null;
  /** Bumped each time a guess is turned away, to shake the current row. */
  shakeKey: number;
  hintPosition: number | null;
  /** Whether a current row is shown (false once the Level is over). */
  playing: boolean;
}

/** The grid: past guesses with their marks, the row being typed, and empty rows. */
export const WordBoard = memo(function WordBoard({
  answer,
  guesses,
  typed,
  revealRow,
  shakeKey,
  hintPosition,
  playing,
}: WordBoardProps) {
  const rows = [];
  for (let r = 0; r < MAX_GUESSES; r++) {
    const guess = guesses[r];
    if (guess !== undefined) {
      const marks = scoreGuess(guess, answer);
      rows.push(
        <div key={r} className="word-row" role="group" aria-label={`Guess ${r + 1}`}>
          {[...guess].map((letter, i) => (
            <Tile key={i} letter={letter} mark={marks[i]} revealIndex={r === revealRow ? i : undefined} />
          ))}
        </div>,
      );
    } else if (playing && r === guesses.length) {
      const hintLetter = hintPosition === null ? undefined : answer[hintPosition];
      rows.push(
        <div
          key={`${r}-${shakeKey}`}
          className={cx('word-row', 'word-row--current', shakeKey > 0 && 'word-row--shake')}
          role="group"
          aria-label={`Guess ${r + 1}, typing`}
        >
          {Array.from({ length: WORD_LENGTH }, (_, i) => (
            <Tile key={i} letter={typed[i] ?? ''} ghost={i === hintPosition ? hintLetter : undefined} />
          ))}
        </div>,
      );
    } else {
      rows.push(
        <div key={r} className="word-row" role="group" aria-label={`Guess ${r + 1}, not used`}>
          {Array.from({ length: WORD_LENGTH }, (_, i) => (
            <Tile key={i} letter="" />
          ))}
        </div>,
      );
    }
  }
  return <div className="word-board">{rows}</div>;
});
