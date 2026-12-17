// Playing one Word Lattice: tap a tile and then another, or drag one onto another, to swap them.
import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { SpriteSlot, type HeaderKind } from '../../app/SpriteSlot';
import { Badge, Button, Heading } from '../../ui';
import type { GamePlayProps } from '../types';
import {
  LINES,
  SIZE,
  detailOf,
  isLocked,
  newState,
  parse,
  serialize,
  statusOf,
  swapTiles,
  swapsLeft,
  tileAt,
  tileMarks,
  wordsRight,
  type SwapRefusal,
  type SwapState,
  type TileMark,
} from './rules';
import { puzzleFor } from './puzzles';
import './swap.css';

/** Pause after the last swap before the results show, so she sees the board settle. */
export const FINISH_DELAY_MS = 1400;
export const FINISH_DELAY_REDUCED_MS = 600;

const MARK_WORDS: Record<TileMark, string> = {
  right: 'in the right place',
  elsewhere: 'in its word, in the wrong spot',
  absent: 'not in its word',
};

const REFUSALS: Record<Exclude<SwapRefusal, 'finished' | 'same-tile'>, string> = {
  locked: 'A tile that is in the right place stays put.',
  'same-letter': 'Those two are the same letter, so nothing would change.',
};

const INTRO = 'Swap tiles to spell six words: three across, three down.';

function prefersReducedMotion(): boolean {
  try {
    return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  } catch {
    return false;
  }
}

function blueberryKind(status: ReturnType<typeof statusOf>, left: number): HeaderKind {
  if (status === 'won') return 'cheering';
  if (status === 'lost') return 'sad';
  return left <= 3 ? 'alert' : 'watching';
}

function swapsLine(left: number): string {
  return left === 1 ? '1 swap left' : `${left} swaps left`;
}

/** The sentence after a swap: what clicked into place, or a nudge to read the colors. */
function afterSwap(before: SwapState, after: SwapState, solution: string, status: ReturnType<typeof statusOf>): string {
  if (status === 'won') return 'Every word is right!';
  if (status === 'lost') return 'Out of swaps.';
  const gained = after.locks.filter((n, i) => n >= 0 && before.locks[i] < 0).length;
  const words = wordsRight(after.grid, solution) - wordsRight(before.grid, solution);
  if (words > 0) return words === 1 ? 'A whole word is right!' : 'Two whole words are right!';
  if (gained === 0) return 'Nothing clicked. Check the colors.';
  return gained === 1 ? 'One tile clicked into place.' : `${gained} tiles clicked into place.`;
}

interface Drag {
  tile: number;
  x: number;
  y: number;
  /** How far the tile may move each way before it would leave the screen. */
  room: { left: number; right: number; up: number; down: number };
  moved: boolean;
}

const clamp = (n: number, low: number, high: number) => Math.min(high, Math.max(low, n));

export function Play({ puzzle, day, saved, onSave, onFinished, onBack }: GamePlayProps) {
  const { solution, start } = useMemo(() => puzzleFor(puzzle), [puzzle]);
  const [state, setState] = useState<SwapState>(() => parse(saved, start, solution) ?? newState(start, solution));
  const [selected, setSelected] = useState<number | null>(null);
  const [message, setMessage] = useState('');
  const [drag, setDrag] = useState<{ tile: number; dx: number; dy: number; over: number | null } | null>(null);
  const dragRef = useRef<Drag | null>(null);
  // A real drag ends with a click on the tile; that click must not also count as a tap.
  const ignoreClick = useRef(false);
  const boardRef = useRef<HTMLDivElement>(null);

  const status = statusOf(state, solution);
  const playing = status === 'playing';
  const left = swapsLeft(state);
  const marks = useMemo(() => tileMarks(state.grid, solution), [state.grid, solution]);

  // Report the end once: after the board settles, or straight away for a finished save.
  const reported = useRef(false);
  const onFinishedRef = useRef(onFinished);
  onFinishedRef.current = onFinished;
  const fresh = useRef(false);
  useEffect(() => {
    if (playing || reported.current) return;
    const report = () => {
      if (reported.current) return;
      reported.current = true;
      onFinishedRef.current(detailOf(state, solution));
    };
    if (!fresh.current) {
      report();
      return;
    }
    const timer = window.setTimeout(report, prefersReducedMotion() ? FINISH_DELAY_REDUCED_MS : FINISH_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [playing, state, solution]);

  const trySwap = useCallback(
    (a: number, b: number): boolean => {
      const outcome = swapTiles(state, solution, a, b);
      if (!outcome.ok) {
        if (outcome.reason === 'locked' || outcome.reason === 'same-letter') setMessage(REFUSALS[outcome.reason]);
        return false;
      }
      fresh.current = true;
      setState(outcome.state);
      onSave(serialize(outcome.state));
      setSelected(null);
      setMessage(afterSwap(state, outcome.state, solution, statusOf(outcome.state, solution)));
      return true;
    },
    [state, solution, onSave],
  );

  const tap = useCallback(
    (tile: number) => {
      if (!playing) return;
      if (isLocked(state, solution, tile)) {
        setMessage(REFUSALS.locked);
        return;
      }
      if (selected === null) {
        setSelected(tile);
        setMessage('Now tap the tile to swap it with.');
      } else if (selected === tile) {
        setSelected(null);
        setMessage('');
      } else {
        // A refused swap keeps the first tile chosen.
        trySwap(selected, tile);
      }
    },
    [playing, state, solution, selected, trySwap],
  );

  /**
   * The tile under a screen point, worked out from the board's box so no element lookup is needed.
   * A finger that overshoots the board by up to half a tile still counts for the edge tile; past
   * that, the drop is called off.
   */
  const tileUnder = useCallback((x: number, y: number): number | null => {
    const box = boardRef.current?.getBoundingClientRect();
    if (!box || box.width === 0) return null;
    const slack = box.width / SIZE / 2;
    if (x < box.left - slack || x > box.right + slack || y < box.top - slack || y > box.bottom + slack) return null;
    const col = clamp(Math.floor(((x - box.left) / box.width) * SIZE), 0, SIZE - 1);
    const row = clamp(Math.floor(((y - box.top) / box.height) * SIZE), 0, SIZE - 1);
    const tile = tileAt(row, col);
    return tile < 0 ? null : tile;
  }, []);

  const onPointerDown = (tile: number, event: ReactPointerEvent<HTMLButtonElement>) => {
    ignoreClick.current = false;
    if (!playing || isLocked(state, solution, tile)) return;
    const box = event.currentTarget.getBoundingClientRect();
    const room = {
      left: box.left,
      right: Math.max(0, window.innerWidth - box.right),
      up: box.top,
      down: Math.max(0, window.innerHeight - box.bottom),
    };
    dragRef.current = { tile, x: event.clientX, y: event.clientY, room, moved: false };
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Some browsers refuse capture for a synthetic pointer; dragging still works without it.
    }
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const d = dragRef.current;
    if (!d) return;
    const dx = event.clientX - d.x;
    const dy = event.clientY - d.y;
    if (!d.moved && Math.hypot(dx, dy) < 8) return;
    d.moved = true;
    const over = tileUnder(event.clientX, event.clientY);
    const target = over !== null && over !== d.tile && !isLocked(state, solution, over) ? over : null;
    // The tile follows the finger but never leaves the screen, so the page cannot grow sideways.
    const { room } = d;
    setDrag({ tile: d.tile, dx: clamp(dx, -room.left, room.right), dy: clamp(dy, -room.up, room.down), over: target });
  };

  const endDrag = (event: ReactPointerEvent<HTMLButtonElement>, cancelled: boolean) => {
    const d = dragRef.current;
    dragRef.current = null;
    setDrag(null);
    if (!d?.moved) return;
    ignoreClick.current = true;
    if (cancelled) return;
    const over = tileUnder(event.clientX, event.clientY);
    if (over !== null && over !== d.tile) trySwap(d.tile, over);
  };

  const onClick = (tile: number) => {
    if (ignoreClick.current) {
      ignoreClick.current = false;
      return;
    }
    tap(tile);
  };

  const wordNumber = useMemo(() => wordsRight(state.grid, solution), [state.grid, solution]);

  return (
    <main className="g-swap-screen">
      <div className="g-swap-column">
        <header className="g-swap-header">
          <Button variant="secondary" className="g-swap-back" onClick={onBack}>
            Back
          </Button>
          <Heading level={1} size="md">
            Word Lattice
          </Heading>
          <div className="g-swap-header__end">
            <Badge>Day {day}</Badge>
            <SpriteSlot kind={blueberryKind(status, left)} className="sprite-slot--header g-swap-blueberry" />
          </div>
        </header>

        <p className="g-swap-intro">{INTRO}</p>

        <div className="g-swap-board-area">
          <div
            ref={boardRef}
            className="g-swap-board"
            role="group"
            aria-label="Word Lattice board: rows 1, 3 and 5 and columns 1, 3 and 5 are words"
          >
            {Array.from({ length: SIZE * SIZE }, (_, n) => {
              const row = Math.floor(n / SIZE);
              const col = n % SIZE;
              const tile = tileAt(row, col);
              if (tile < 0) return <span key={n} className="g-swap-hole" aria-hidden="true" />;
              const mark = marks[tile];
              const locked = mark === 'right';
              const dragging = drag?.tile === tile;
              const classes = [
                'g-swap-tile',
                `g-swap-tile--${mark}`,
                selected === tile ? 'g-swap-tile--selected' : '',
                dragging ? 'g-swap-tile--dragging' : '',
                drag?.over === tile ? 'g-swap-tile--target' : '',
              ]
                .filter(Boolean)
                .join(' ');
              const letter = state.grid[tile];
              return (
                <button
                  key={n}
                  type="button"
                  className={classes}
                  style={dragging ? { transform: `translate(${drag.dx}px, ${drag.dy}px)` } : undefined}
                  aria-label={`Row ${row + 1}, column ${col + 1}, ${letter.toUpperCase()}, ${MARK_WORDS[mark]}${locked ? ', locked' : ''}${selected === tile ? ', selected' : ''}`}
                  aria-disabled={locked || !playing ? true : undefined}
                  aria-pressed={locked ? undefined : selected === tile}
                  data-tile={tile}
                  onClick={() => onClick(tile)}
                  onPointerDown={(e) => onPointerDown(tile, e)}
                  onPointerMove={onPointerMove}
                  onPointerUp={(e) => endDrag(e, false)}
                  onPointerCancel={(e) => endDrag(e, true)}
                >
                  <span aria-hidden="true">{letter.toUpperCase()}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="g-swap-status">
          <p className="g-swap-left" data-low={left <= 3 ? 'true' : undefined}>
            {swapsLine(left)}
          </p>
          <p className="g-swap-words">
            {wordNumber} of {LINES.length} words
          </p>
        </div>
        <p className="g-swap-message" role="status" aria-live="polite">
          {message}
        </p>

        <ul className="g-swap-legend" aria-label="What the marks mean">
          <li>
            <span className="g-swap-key g-swap-key--right" aria-hidden="true" /> Right spot
          </li>
          <li>
            <span className="g-swap-key g-swap-key--elsewhere" aria-hidden="true" /> Wrong spot
          </li>
          <li>
            <span className="g-swap-key g-swap-key--absent" aria-hidden="true" /> Not in word
          </li>
        </ul>
      </div>
    </main>
  );
}


