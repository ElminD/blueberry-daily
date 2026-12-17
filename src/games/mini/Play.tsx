// Playing one Tiny Crossword: the clock, the board, the clue bar and the keyboard.
// The state is saved on every move and every two seconds, and when the page is hidden, so a
// reload lands on the same squares. The clock is real time: it keeps running while the app is in
// the background or closed, so leaving never buys thinking time and a reload gives none back.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Badge, Button, Heading } from '../../ui';
import type { GamePlayProps } from '../types';
import { MiniGrid } from './Grid';
import {
  backspace,
  check,
  canCheck,
  detailOf,
  entryAt,
  formatTime,
  isFull,
  isSolved,
  layoutOf,
  MAX_ELAPSED_MS,
  markSolved,
  moveSel,
  newState,
  parse,
  serialize,
  showAnswers,
  stepClue,
  tapCell,
  typeLetter,
  type MiniState,
} from './rules';
import { PUZZLES } from './puzzles';
import './mini.css';

const ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'] as const;
const SAVE_EVERY_MS = 2000;
const TICK_MS = 250;
const SOLVED_PAUSE_MS = 900;
const SOLVED_PAUSE_REDUCED_MS = 300;

function reducedMotion(): boolean {
  try {
    return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  } catch {
    return false;
  }
}

export function Play({ day, puzzle, saved, onSave, onFinished, onBack }: GamePlayProps) {
  const puzzleData = PUZZLES[(Math.max(1, puzzle) - 1) % Math.max(1, PUZZLES.length)];
  const layout = useMemo(() => layoutOf(puzzleData), [puzzleData]);
  const [game, setGame] = useState<MiniState>(() => parse(layout, saved, Date.now()) ?? newState(layout));
  const [seconds, setSeconds] = useState(() => Math.floor(game.elapsed / 1000));
  const [message, setMessage] = useState('');
  const [confirmShow, setConfirmShow] = useState(false);

  const gameRef = useRef(game);
  /** The letters as they were at the last Check. */
  const checkedCells = useRef<string | null>(null);
  gameRef.current = game;
  const elapsedRef = useRef(game.elapsed);
  const lastTickRef = useRef(Date.now());
  const onSaveRef = useRef(onSave);
  onSaveRef.current = onSave;
  const onFinishedRef = useRef(onFinished);
  onFinishedRef.current = onFinished;
  const startedDone = useRef(game.status !== 'playing');
  const reported = useRef(false);

  /** Add the time since the last look to the clock, while the puzzle is being played. */
  const catchUp = useCallback(() => {
    const now = Date.now();
    if (gameRef.current.status === 'playing') {
      elapsedRef.current = Math.min(MAX_ELAPSED_MS, elapsedRef.current + Math.max(0, now - lastTickRef.current));
    }
    lastTickRef.current = now;
  }, []);

  const saveNow = useCallback(() => {
    catchUp();
    onSaveRef.current(serialize({ ...gameRef.current, elapsed: elapsedRef.current }, Date.now()));
  }, [catchUp]);

  /** Apply a change to the game, save it, and say what happened. */
  const update = useCallback(
    (next: MiniState, note = '') => {
      if (next === gameRef.current) return;
      catchUp();
      const current = gameRef.current;
      let result = next;
      let line = note;
      if (result.status === 'playing' && current.status === 'playing' && isFull(result) && result.cells !== current.cells) {
        if (isSolved(layout, result)) {
          result = markSolved(result);
          line = 'That is it!';
        } else {
          line = 'Every square is filled, but something is off. Check can find it.';
        }
      }
      gameRef.current = result;
      setGame(result);
      setMessage(line);
      setConfirmShow(false);
      onSaveRef.current(serialize({ ...result, elapsed: elapsedRef.current }, Date.now()));
    },
    [layout, catchUp],
  );

  // The clock: real time, shown a few times a second and saved every couple of seconds.
  const playing = game.status === 'playing';
  useEffect(() => {
    if (!playing) return;
    let lastSave = Date.now();
    const timer = window.setInterval(() => {
      catchUp();
      setSeconds(Math.floor(elapsedRef.current / 1000));
      if (Date.now() - lastSave >= SAVE_EVERY_MS) {
        lastSave = Date.now();
        saveNow();
      }
    }, TICK_MS);
    const onHide = () => {
      if (document.visibilityState === 'hidden') saveNow();
      else {
        catchUp();
        setSeconds(Math.floor(elapsedRef.current / 1000));
      }
    };
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('pagehide', saveNow);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('pagehide', saveNow);
    };
  }, [playing, saveNow, catchUp]);

  // Report the end once: straight away for a finished save or Show answers, after a short pause for a solve.
  useEffect(() => {
    if (game.status === 'playing' || reported.current) return;
    const report = () => {
      if (reported.current) return;
      reported.current = true;
      onFinishedRef.current(detailOf({ ...gameRef.current, elapsed: elapsedRef.current }));
    };
    if (startedDone.current || game.status === 'shown') {
      report();
      return;
    }
    const timer = window.setTimeout(report, reducedMotion() ? SOLVED_PAUSE_REDUCED_MS : SOLVED_PAUSE_MS);
    return () => window.clearTimeout(timer);
  }, [game.status]);

  const letter = useCallback((ch: string) => update(typeLetter(layout, gameRef.current, ch)), [layout, update]);
  const erase = useCallback(() => update(backspace(layout, gameRef.current)), [layout, update]);
  const step = useCallback((by: 1 | -1) => update(stepClue(layout, gameRef.current, by)), [layout, update]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const g = gameRef.current;
      // Enter and Space belong to a focused button other than a square (Back, Check, the arrows).
      const target = event.target as HTMLElement | null;
      const onOtherButton = !!target?.closest?.('button') && !target.closest('.g-mini-grid');
      if (event.key === 'Backspace') {
        event.preventDefault();
        erase();
      } else if (event.key === 'Enter' && !onOtherButton) {
        event.preventDefault();
        step(event.shiftKey ? -1 : 1);
      } else if (event.key === ' ' && !onOtherButton) {
        event.preventDefault();
        update(tapCell(layout, g, g.sel));
      } else if (event.key.startsWith('Arrow')) {
        event.preventDefault();
        const move = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[event.key];
        if (move) update(moveSel(layout, g, move[0], move[1]));
      } else if (/^[a-zA-Z]$/.test(event.key)) {
        letter(event.key.toLowerCase());
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [layout, erase, step, letter, update]);

  const onCheck = () => {
    // A double tap, or a second look at the same letters, is not another Check.
    if (checkedCells.current === gameRef.current.cells) return;
    const next = check(layout, gameRef.current);
    if (next === gameRef.current) return;
    checkedCells.current = next.cells;
    const count = [...next.wrong].filter((x) => x === '1').length;
    update(next, count === 0 ? 'Every letter so far is right.' : count === 1 ? '1 square is wrong.' : `${count} squares are wrong.`);
  };

  const onShow = () => {
    if (!confirmShow) {
      setConfirmShow(true);
      setMessage('Show answers ends the puzzle for 0 points. Tap it again to do it.');
      return;
    }
    update(showAnswers(layout, gameRef.current), 'Here are the answers.');
  };

  const entry = entryAt(layout, game);
  const done = game.status !== 'playing';

  return (
    <main className="g-mini-screen">
      <div className="g-mini-column">
        <header className="g-mini-header">
          <Button variant="secondary" className="g-mini-back" onClick={onBack}>
            Back
          </Button>
          <Heading level={1} size="md">
            Tiny Crossword
          </Heading>
          <Badge>Day {day}</Badge>
        </header>

        <div className="g-mini-bar">
          <span className="g-mini-clock" role="timer" aria-label={`Time ${formatTime(seconds)}`}>
            {formatTime(seconds)}
          </span>
          <div className="g-mini-actions">
            <Button variant="secondary" className="g-mini-action" disabled={!canCheck(game)} onClick={onCheck}>
              Check
            </Button>
            <Button variant="secondary" className="g-mini-action" disabled={done} onClick={onShow}>
              {confirmShow ? 'Sure?' : 'Show answers'}
            </Button>
          </div>
        </div>

        <p className="g-mini-message" role="status" aria-live="polite">
          {message}
        </p>

        <div className="g-mini-board">
          <MiniGrid layout={layout} state={game} onTap={(i) => update(tapCell(layout, gameRef.current, i))} />
        </div>

        <div className="g-mini-clue" aria-live="off">
          <button type="button" className="g-mini-arrow" aria-label="Previous clue" disabled={done} onClick={() => step(-1)}>
            <span aria-hidden>&lt;</span>
          </button>
          <p className="g-mini-clue__text">
            <b>
              {entry.n} {entry.dir === 'A' ? 'Across' : 'Down'}
            </b>{' '}
            {entry.clue} <span className="g-mini-clue__len">({entry.answer.length})</span>
          </p>
          <button type="button" className="g-mini-arrow" aria-label="Next clue" disabled={done} onClick={() => step(1)}>
            <span aria-hidden>&gt;</span>
          </button>
        </div>

        <div className="g-mini-keys" role="group" aria-label="Keyboard">
          {ROWS.map((row, r) => (
            <div key={row} className="g-mini-keys__row">
              {[...row].map((ch) => (
                <button
                  key={ch}
                  type="button"
                  className="g-mini-key"
                  aria-label={ch.toUpperCase()}
                  disabled={done}
                  onClick={() => letter(ch)}
                >
                  {ch.toUpperCase()}
                </button>
              ))}
              {r === 2 && (
                <button type="button" className="g-mini-key g-mini-key--wide" aria-label="Backspace" disabled={done} onClick={erase}>
                  Del
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
