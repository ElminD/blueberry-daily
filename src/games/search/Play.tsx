// Playing Treat Trail: drag (or tap) through touching letters to spell a word on the theme.
import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { SpriteSlot, type HeaderKind } from '../../app/SpriteSlot';
import { Badge, Button, Heading } from '../../ui';
import type { GamePlayProps } from '../types';
import {
  CELLS,
  COLS,
  ROWS,
  adjacent,
  attempt,
  colOf,
  detailOf,
  isDone,
  itemsOf,
  nextSniff,
  parse,
  rowOf,
  serialize,
  sniff,
  spell,
  type TrailState,
} from './rules';
import { puzzleFor } from './puzzles';
import { SNIFF_COST } from './score';
import './search.css';

/** A finger has to be this close to a letter's middle, in cell widths, to count as on it. Under half
 *  a cell and well under the corner distance (0.7), so sliding diagonally never catches the neighbor. */
export const HIT_RADIUS = 0.36;
/** Pause after the last word before the results, so she sees it land. */
export const FINISH_DELAY_MS = 1100;
export const FINISH_DELAY_REDUCED_MS = 400;

const MISS_LINES = [
  'Not on the trail, but a fine try.',
  'Not one of ours. Keep sniffing around.',
  'Not on the trail. No harm done.',
  'That one is not a treat today.',
];
/** What a newcomer needs from the screen alone: every letter counts, and what the starred word is. */
export const START_LINE = 'Every letter is in a word on the theme. The ★ word names it. Drag or tap letters.';
const AGAIN_LINE = 'You already found that one.';
const SHORT_LINE = 'Trails need at least three letters.';

function prefersReducedMotion(): boolean {
  try {
    return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  } catch {
    return false;
  }
}

function centerOf(cell: number): string {
  return `${colOf(cell) * 100 + 50},${rowOf(cell) * 100 + 50}`;
}

function kindFor(done: boolean, miss: boolean): HeaderKind {
  if (done) return 'cheering';
  return miss ? 'doubtful' : 'watching';
}

export function Play({ day, puzzle: puzzleNumber, saved, onSave, onFinished, onBack }: GamePlayProps) {
  const puzzle = useMemo(() => puzzleFor(puzzleNumber), [puzzleNumber]);
  const items = useMemo(() => itemsOf(puzzle), [puzzle]);
  const [state, setState] = useState<TrailState>(() => parse(saved, items.length));
  const [path, setPathState] = useState<number[]>([]);
  const [message, setMessage] = useState('');
  const [misses, setMisses] = useState(0);
  const [missed, setMissed] = useState(false);
  const [focusCell, setFocusCell] = useState(0);
  const pathRef = useRef<number[]>([]);
  const stateRef = useRef(state);
  stateRef.current = state;
  const boardRef = useRef<HTMLDivElement>(null);
  // restart: the press added to letters tapped earlier. If it turns into a drag, the drag is a new word
  // from where the finger went down, so a stray earlier tap does not spoil it.
  const drag = useRef<{ id: number; cell: number; moved: boolean; onLast: boolean; restart: boolean; x: number; y: number } | null>(null);
  const onSaveRef = useRef(onSave);
  onSaveRef.current = onSave;
  const onFinishedRef = useRef(onFinished);
  onFinishedRef.current = onFinished;

  const done = isDone(state, items.length);

  const setPath = useCallback((next: number[]) => {
    pathRef.current = next;
    setPathState(next);
  }, []);

  // Report the end once, after a short pause (straight away for a save that was already finished).
  const reported = useRef(false);
  const arrivedDone = useRef(done);
  useEffect(() => {
    if (!done || reported.current) return;
    const report = () => {
      if (reported.current) return;
      reported.current = true;
      onFinishedRef.current(detailOf(stateRef.current));
    };
    if (arrivedDone.current) {
      report();
      return;
    }
    const timer = window.setTimeout(report, prefersReducedMotion() ? FINISH_DELAY_REDUCED_MS : FINISH_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [done]);

  const commit = useCallback((next: TrailState) => {
    stateRef.current = next;
    setState(next);
    onSaveRef.current(serialize(next));
  }, []);

  const submit = useCallback(() => {
    const trail = pathRef.current;
    if (!trail.length) return;
    setPath([]);
    if (isDone(stateRef.current, items.length)) return;
    const result = attempt(puzzle, stateRef.current, trail);
    if (result.kind === 'short') {
      setMessage(SHORT_LINE);
      setMissed(false);
    } else if (result.kind === 'miss') {
      setMisses((n) => n + 1);
      setMissed(true);
      setMessage(MISS_LINES[misses % MISS_LINES.length]);
    } else if (result.kind === 'again') {
      setMissed(false);
      setMessage(AGAIN_LINE);
    } else {
      setMissed(false);
      const left = items.length - result.state.found.length;
      const name = result.item.label;
      setMessage(
        left === 0
          ? `${result.item.big ? 'The Big Treat! ' : ''}${name}! That is every treat on the trail.`
          : result.item.big
            ? `The Big Treat: ${name}! ${left} to go.`
            : `Found ${name}! ${left} to go.`,
      );
      commit(result.state);
    }
  }, [commit, items.length, misses, puzzle, setPath]);

  /** Adds a letter to the path, backs up one, or ignores it. Returns whether the path changed. */
  const extend = useCallback(
    (cell: number): boolean => {
      const current = pathRef.current;
      const last = current[current.length - 1];
      if (current.length === 0) {
        setPath([cell]);
        return true;
      }
      if (cell === last) return false;
      if (current.length >= 2 && cell === current[current.length - 2]) {
        setPath(current.slice(0, -1));
        return true;
      }
      if (current.includes(cell) || !adjacent(last, cell)) return false;
      setPath([...current, cell]);
      return true;
    },
    [setPath],
  );

  /** The letter under a point, or -1 if it is not inside any letter's hit circle. A first touch
   *  (loose) counts anywhere in the square, so tapping near a letter's corner still picks it. */
  const cellAt = useCallback((clientX: number, clientY: number, loose = false): number => {
    const board = boardRef.current;
    if (!board) return -1;
    const rect = board.getBoundingClientRect();
    if (!rect.width || !rect.height) return -1;
    const x = ((clientX - rect.left) / rect.width) * COLS;
    const y = ((clientY - rect.top) / rect.height) * ROWS;
    const c = Math.floor(x);
    const r = Math.floor(y);
    if (c < 0 || c >= COLS || r < 0 || r >= ROWS) return -1;
    return loose || Math.hypot(x - (c + 0.5), y - (r + 0.5)) <= HIT_RADIUS ? r * COLS + c : -1;
  }, []);

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (done || (event.pointerType === 'mouse' && event.button !== 0)) return;
    const cell = cellAt(event.clientX, event.clientY, true);
    if (cell < 0) return;
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Not every browser lets an element capture; the board still gets the moves it can.
    }
    const current = pathRef.current;
    const onLast = current.length > 0 && cell === current[current.length - 1];
    if (!onLast && !extend(cell)) setPath([cell]);
    const restart = !onLast && pathRef.current.length > 1;
    drag.current = { id: event.pointerId, cell, moved: false, onLast, restart, x: event.clientX, y: event.clientY };
    setFocusCell(cell);
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== event.pointerId) return;
    // Walk the finger's route in small steps, so a fast flick does not skip a letter.
    const board = boardRef.current;
    const unit = board ? board.getBoundingClientRect().width / COLS : 40;
    const dx = event.clientX - d.x;
    const dy = event.clientY - d.y;
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / (unit * 0.2)));
    for (let i = 1; i <= steps; i++) {
      const cell = cellAt(d.x + (dx * i) / steps, d.y + (dy * i) / steps);
      if (cell < 0 || (cell === d.cell && !d.moved)) continue;
      if (d.restart) {
        d.restart = false;
        setPath([d.cell]);
      }
      if (extend(cell)) d.moved = true;
    }
    d.x = event.clientX;
    d.y = event.clientY;
  };

  const finishDrag = (event: PointerEvent<HTMLDivElement>, cancelled: boolean) => {
    const d = drag.current;
    if (!d || d.id !== event.pointerId) return;
    drag.current = null;
    try {
      event.currentTarget.releasePointerCapture(event.pointerId);
    } catch {
      // Already let go.
    }
    if (cancelled) {
      setPath([]);
      return;
    }
    if (d.moved || d.onLast) submit();
  };

  // A keyboard or screen reader "click" has detail 0; a touch or mouse click was already handled above.
  const onCellClick = (cell: number, detail: number) => {
    if (detail !== 0 || done) return;
    const current = pathRef.current;
    if (current.length && cell === current[current.length - 1]) submit();
    else if (!extend(cell)) setPath([cell]);
  };

  const onBoardKey = (event: KeyboardEvent<HTMLDivElement>) => {
    const move: Record<string, [number, number]> = {
      ArrowLeft: [0, -1],
      ArrowRight: [0, 1],
      ArrowUp: [-1, 0],
      ArrowDown: [1, 0],
    };
    if (event.key === 'Escape') {
      setPath([]);
      return;
    }
    const step = move[event.key];
    if (!step) return;
    event.preventDefault();
    const r = Math.min(ROWS - 1, Math.max(0, rowOf(focusCell) + step[0]));
    const c = Math.min(COLS - 1, Math.max(0, colOf(focusCell) + step[1]));
    const next = r * COLS + c;
    setFocusCell(next);
    boardRef.current?.querySelector<HTMLButtonElement>(`[data-cell="${next}"]`)?.focus();
  };

  const takeSniff = () => {
    const next = sniff(puzzle, stateRef.current);
    if (!next) return;
    const picked = next.sniffs[next.sniffs.length - 1];
    commit(next);
    setMissed(false);
    setMessage(`Blueberry sniffed out a ${items[picked].text.length}-letter treat in the dashed squares.`);
  };

  // Cells of each kind, for styling.
  const foundOf = useMemo(() => {
    const map = new Map<number, number>();
    state.found.forEach((index, order) => items[index].path.forEach((cell) => map.set(cell, order)));
    return map;
  }, [state.found, items]);
  const bigCells = useMemo(() => new Set(items[0].path), [items]);
  const sniffed = useMemo(() => {
    const cells = new Set<number>();
    state.sniffs.forEach((index) => {
      if (!state.found.includes(index)) items[index].path.forEach((cell) => cells.add(cell));
    });
    return cells;
  }, [state.sniffs, state.found, items]);
  const picked = useMemo(() => new Set(path), [path]);
  const canSniff = !done && nextSniff(puzzle, state) !== null;
  const spelled = spell(puzzle, path);

  return (
    <main className="g-search">
      <div className="g-search__column">
        <header className="g-search__header">
          <Button variant="secondary" className="g-search__back" onClick={onBack}>
            Back
          </Button>
          <Heading level={1} size="md">
            Treat Trail
          </Heading>
          <div className="g-search__header-end">
            <Badge>Day {day}</Badge>
            <SpriteSlot kind={kindFor(done, missed)} className="sprite-slot--header" />
          </div>
        </header>

        <p className="g-search__hint">
          <span className="g-search__hint-tag">Hint</span> {puzzle.hint}
        </p>

        <div className="g-search__board-area">
          <div
            ref={boardRef}
            className="g-search__board"
            role="group"
            aria-label="Letter grid, 6 across and 8 down. Choose touching letters, then choose the last one again to check."
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={(e) => finishDrag(e, false)}
            onPointerCancel={(e) => finishDrag(e, true)}
            onKeyDown={onBoardKey}
          >
            {Array.from({ length: CELLS }, (_, cell) => {
              const order = foundOf.get(cell);
              const isFound = order !== undefined;
              const classes = ['g-search__cell'];
              if (isFound) classes.push('g-search__cell--found');
              if (bigCells.has(cell) && isFound) classes.push('g-search__cell--big');
              if (sniffed.has(cell)) classes.push('g-search__cell--sniffed');
              if (picked.has(cell)) classes.push('g-search__cell--picked');
              const sniffNote = sniffed.has(cell) ? ', part of a sniffed word' : '';
              return (
                <button
                  key={cell}
                  type="button"
                  data-cell={cell}
                  tabIndex={cell === focusCell ? 0 : -1}
                  className={classes.join(' ')}
                  aria-pressed={picked.has(cell)}
                  aria-label={`${puzzle.grid[cell]}, row ${rowOf(cell) + 1}, column ${colOf(cell) + 1}${isFound ? ', in a found word' : ''}${sniffNote}`}
                  disabled={done}
                  onFocus={() => setFocusCell(cell)}
                  onClick={(e) => onCellClick(cell, e.detail)}
                >
                  {puzzle.grid[cell]}
                </button>
              );
            })}
            <svg
              className="g-search__lines"
              viewBox={`0 0 ${COLS * 100} ${ROWS * 100}`}
              preserveAspectRatio="none"
              aria-hidden
              shapeRendering="crispEdges"
            >
              {state.found.map((index, order) => (
                <polyline
                  key={index}
                  className={`g-search__line g-search__line--${items[index].big ? 'big' : order % 6}`}
                  points={items[index].path.map(centerOf).join(' ')}
                />
              ))}
              {path.length > 1 && <polyline className="g-search__line g-search__line--pick" points={path.map(centerOf).join(' ')} />}
            </svg>
          </div>
        </div>

        <div className="g-search__status">
          {spelled ? (
            <p className="g-search__spell" aria-hidden>
              {spelled}
            </p>
          ) : null}
          <p className={`g-search__message${spelled ? ' g-search__message--quiet' : ''}`} role="status" aria-live="polite">
            {message || (done ? '' : START_LINE)}
          </p>
        </div>

        <ul className="g-search__tray" aria-label={`${state.found.length} of ${items.length} found`}>
          {items.map((item) => {
            const found = state.found.includes(item.index);
            return (
              <li
                key={item.index}
                className={`g-search__pill${item.big ? ' g-search__pill--big' : ''}${found ? ' g-search__pill--found' : ''}`}
                aria-label={
                  found
                    ? `${item.big ? 'Big Treat, found' : 'Found'}: ${item.label}`
                    : `${item.big ? 'Big Treat, not found yet' : 'Not found yet'}, ${item.text.length} letters`
                }
              >
                {found ? item.label : `${item.big ? '★ ' : ''}${item.text.length}`}
              </li>
            );
          })}
        </ul>

        <div className="g-search__controls">
          <Button variant="secondary" disabled={path.length === 0} onClick={() => setPath([])}>
            Clear
          </Button>
          <Button variant="secondary" disabled={!canSniff} onClick={takeSniff} aria-label={`Sniff: light up one word's squares, costs ${SNIFF_COST} points`}>
            Sniff <span className="g-search__cost">-{SNIFF_COST}</span>
          </Button>
          <Button disabled={path.length < 2} onClick={submit}>
            Check
          </Button>
        </div>
      </div>
    </main>
  );
}
