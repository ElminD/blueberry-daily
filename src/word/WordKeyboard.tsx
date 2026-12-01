// The on-screen keyboard. No text field is used, so the iPhone keyboard never opens.
import { memo } from 'react';
import { cx } from '../ui/cx';
import { MARK_NAMES } from './labels';
import type { Mark } from './rules';

const ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'] as const;

interface WordKeyboardProps {
  marks: ReadonlyMap<string, Mark>;
  onLetter(letter: string): void;
  onEnter(): void;
  onBackspace(): void;
  disabled?: boolean;
}

export const WordKeyboard = memo(function WordKeyboard({ marks, onLetter, onEnter, onBackspace, disabled }: WordKeyboardProps) {
  const letterKey = (letter: string) => {
    const mark = marks.get(letter);
    return (
      <button
        key={letter}
        type="button"
        className={cx('word-key', mark && `word-mark word-mark--${mark}`)}
        aria-label={mark ? `${letter.toUpperCase()}, ${MARK_NAMES[mark]}` : letter.toUpperCase()}
        disabled={disabled}
        onClick={() => onLetter(letter)}
      >
        {letter.toUpperCase()}
      </button>
    );
  };
  return (
    <div className="word-keyboard" role="group" aria-label="Keyboard">
      <div className="word-keyboard__row">{[...ROWS[0]].map(letterKey)}</div>
      <div className="word-keyboard__row">
        <span className="word-keyboard__spacer" />
        {[...ROWS[1]].map(letterKey)}
        <span className="word-keyboard__spacer" />
      </div>
      <div className="word-keyboard__row">
        <button type="button" className="word-key word-key--wide" disabled={disabled} onClick={onEnter}>
          Enter
        </button>
        {[...ROWS[2]].map(letterKey)}
        <button
          type="button"
          className="word-key word-key--wide"
          aria-label="Backspace"
          disabled={disabled}
          onClick={onBackspace}
        >
          <svg className="word-key__icon" viewBox="0 0 11 7" width="22" height="14" aria-hidden shapeRendering="crispEdges">
            <path d="M3 0h8v7H3zM2 1h1v5H2zM1 2h1v3H1zM0 3h1v1H0z" fill="currentColor" />
            <path d="M5 2h1v1H5zM6 3h1v1H6zM7 4h1v1H7zM7 2h1v1H7zM5 4h1v1H5z" className="word-key__icon-x" />
          </svg>
        </button>
      </div>
    </div>
  );
});
