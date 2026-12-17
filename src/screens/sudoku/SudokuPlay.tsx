import { useCallback, useEffect, useMemo, useReducer, useRef } from 'react';
import { SpriteSlot } from '../../app/SpriteSlot';
import { DIFFICULTY_NAMES } from '../../sudoku/difficulty';
import { boxOf, colOf, digitCounts, findConflicts, rowOf } from '../../sudoku/grid';
import {
  isGiven,
  reduceSudoku,
  shouldSave,
  startSudoku,
  type SudokuAction,
  type SudokuPlayState,
} from '../../sudoku/play';
import type { SudokuLevel } from '../../sudoku/types';
import { Button, Screen } from '../../ui';
import { cx } from '../../ui/cx';
import type { Now } from '../usePromptClock';
import { useElapsedClock } from './useElapsedClock';
import './sudoku.css';

interface SudokuPlayProps {
  level: SudokuLevel;
  /** A saved part-solved grid to continue instead of starting fresh. */
  initialState?: SudokuPlayState | null;
  /**
   * Called when the state should be stored: after every move, on finishing,
   * when she leaves or the page hides, and every so often while only time passes.
   */
  onSave?: (state: SudokuPlayState) => void;
  /** Called once, with the solved state. */
  onFinished: (state: SudokuPlayState) => void;
  /** Leaves the Level; the state was just saved. */
  onBack: () => void;
  now?: Now;
}

const DIGITS = [1, 2, 3, 4, 5, 6, 7, 8, 9] as const;

/** Plays one Sudoku Level. Mount it with a key per Level, since the state is created once. */
export function SudokuPlay({ level, initialState, onSave, onFinished, onBack, now }: SudokuPlayProps) {
  const [state, dispatch] = useReducer(reduceSudoku, null, () => initialState ?? startSudoku(level));

  // --- Saving: moves at once, time only now and then (see shouldSave). ---
  const onSaveRef = useRef(onSave);
  onSaveRef.current = onSave;
  const stateRef = useRef(state);
  stateRef.current = state;
  // Nothing is written until something changes, so opening a Level and leaving saves nothing.
  const lastSaved = useRef<SudokuPlayState | null>(state);
  const save = useCallback((force: boolean) => {
    const current = stateRef.current;
    if (current === lastSaved.current) return;
    if (!force && !shouldSave(lastSaved.current, current)) return;
    lastSaved.current = current;
    onSaveRef.current?.(current);
  }, []);
  useEffect(() => save(false), [state, save]);

  useElapsedClock({
    running: state.phase === 'playing',
    onElapsed: (elapsedMs) => dispatch({ type: 'tick', elapsedMs }),
    onHidden: () => save(true),
    now,
  });

  const onFinishedRef = useRef(onFinished);
  onFinishedRef.current = onFinished;
  const reportedFinish = useRef(false);
  useEffect(() => {
    if (state.phase === 'finished' && !reportedFinish.current) {
      reportedFinish.current = true;
      onFinishedRef.current(state);
    }
  }, [state]);

  const leave = useCallback(() => {
    save(true);
    onBack();
  }, [save, onBack]);

  useKeyboard(dispatch, state.selected);

  const conflicts = useMemo(() => findConflicts(state.values), [state.values]);
  const counts = useMemo(() => digitCounts(state.values), [state.values]);
  const selected = state.selected;
  const selectedDigit = selected === null ? 0 : state.values[selected]!;
  const canUndo = state.undo.length > 0;
  const canReset = state.values.some((value, cell) => !isGiven(state, cell) && (value !== 0 || state.notes[cell] !== 0));

  return (
    <Screen className="sudoku-screen">
      <header className="sudoku-header">
        <Button variant="secondary" className="sudoku-back" onClick={leave}>
          Back
        </Button>
        <div className="sudoku-title">
          <span className="sudoku-title__day">Day {level.day}</span>
          <span className="sudoku-title__difficulty">{DIFFICULTY_NAMES[level.difficulty]}</span>
        </div>
        <SpriteSlot kind="watching" className="sudoku-watcher" />
      </header>

      <div className="sudoku-board" role="group" aria-label="Sudoku board">
        {state.values.map((value, cell) => {
          const given = isGiven(state, cell);
          const related =
            selected !== null &&
            cell !== selected &&
            (rowOf(cell) === rowOf(selected) || colOf(cell) === colOf(selected) || boxOf(cell) === boxOf(selected));
          const sameDigit = selectedDigit !== 0 && value === selectedDigit && cell !== selected;
          const conflict = conflicts.has(cell);
          return (
            <button
              key={cell}
              type="button"
              className={cx(
                'sudoku-cell',
                given ? 'sudoku-cell--given' : value !== 0 && 'sudoku-cell--entered',
                cell === selected && 'sudoku-cell--selected',
                related && 'sudoku-cell--related',
                sameDigit && 'sudoku-cell--same',
                conflict && 'sudoku-cell--conflict',
                colOf(cell) % 3 === 2 && colOf(cell) !== 8 && 'sudoku-cell--box-right',
                rowOf(cell) % 3 === 2 && rowOf(cell) !== 8 && 'sudoku-cell--box-bottom',
              )}
              aria-label={cellLabel(cell, value, state.notes[cell]!, given, conflict)}
              aria-pressed={cell === selected}
              onClick={() => dispatch({ type: 'select', cell })}
            >
              {value !== 0 ? (
                value
              ) : state.notes[cell] ? (
                <span className="sudoku-notes" aria-hidden="true">
                  {DIGITS.map((digit) => (
                    <span key={digit}>{state.notes[cell]! & (1 << digit) ? digit : ''}</span>
                  ))}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      <div className="sudoku-tools">
        <Button variant="secondary" disabled={!canUndo} onClick={() => dispatch({ type: 'undo' })}>
          Undo
        </Button>
        <Button
          variant="secondary"
          className={cx('sudoku-notes-toggle', state.notesMode && 'sudoku-notes-toggle--on')}
          aria-pressed={state.notesMode}
          onClick={() => dispatch({ type: 'toggle-notes' })}
        >
          Notes {state.notesMode ? 'on' : 'off'}
        </Button>
        <Button variant="secondary" disabled={!canReset} onClick={() => dispatch({ type: 'reset' })}>
          Reset
        </Button>
      </div>

      <div className={cx('sudoku-pad', state.notesMode && 'sudoku-pad--notes')} role="group" aria-label="Digits">
        {DIGITS.map((digit) => {
          const done = counts[digit]! >= 9;
          return (
            <Button
              key={digit}
              className={cx('sudoku-pad__digit', done && 'sudoku-pad__digit--done')}
              aria-label={done ? `${digit}, all placed` : String(digit)}
              onClick={() => dispatch({ type: 'digit', digit })}
            >
              {digit}
            </Button>
          );
        })}
        <Button variant="secondary" className="sudoku-pad__erase" onClick={() => dispatch({ type: 'erase' })}>
          Erase
        </Button>
      </div>
    </Screen>
  );
}

function cellLabel(cell: number, value: number, notes: number, given: boolean, conflict: boolean): string {
  const where = `Row ${rowOf(cell) + 1}, column ${colOf(cell) + 1}`;
  if (value !== 0) return `${where}: ${value}${given ? ', given' : ''}${conflict ? ', clashes' : ''}`;
  const marks = DIGITS.filter((digit) => notes & (1 << digit));
  return marks.length > 0 ? `${where}: empty, notes ${marks.join(' ')}` : `${where}: empty`;
}

/** Digits, Backspace, arrows, N for Notes and Ctrl/Cmd+Z, for playing on a computer. */
function useKeyboard(dispatch: (action: SudokuAction) => void, selected: number | null): void {
  const selectedRef = useRef(selected);
  selectedRef.current = selected;
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.altKey) return;
      const key = event.key;
      if ((event.ctrlKey || event.metaKey) && key.toLowerCase() === 'z') {
        event.preventDefault();
        dispatch({ type: 'undo' });
        return;
      }
      if (event.ctrlKey || event.metaKey) return;
      if (/^[1-9]$/.test(key)) dispatch({ type: 'digit', digit: Number(key) });
      else if (key === 'Backspace' || key === 'Delete' || key === '0') dispatch({ type: 'erase' });
      else if (key === 'n' || key === 'N') dispatch({ type: 'toggle-notes' });
      else {
        const step = { ArrowUp: -9, ArrowDown: 9, ArrowLeft: -1, ArrowRight: 1 }[key];
        if (step === undefined) return;
        event.preventDefault();
        const from = selectedRef.current ?? 40;
        const row = rowOf(from) + (Math.abs(step) === 9 ? Math.sign(step) : 0);
        const col = colOf(from) + (Math.abs(step) === 1 ? step : 0);
        if (row >= 0 && row < 9 && col >= 0 && col < 9) dispatch({ type: 'select', cell: row * 9 + col });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [dispatch]);
}
