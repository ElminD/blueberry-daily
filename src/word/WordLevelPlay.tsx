// Playing one Level of Blueberry's Word: the grid, the hint, and the keyboard.
// The Level's state is saved after every accepted guess and after the hint, so a
// half-played Level resumes after the app is closed. Letters being typed are not saved.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { SpriteSlot, type HeaderKind } from '../app/SpriteSlot';
import { Badge, Button, Heading } from '../ui';
import {
  GAME_NAME,
  HINT_BUTTON,
  HINT_USED_BUTTON,
  REJECTION_LINES,
  hintLine,
} from './labels';
import {
  MAX_GUESSES,
  NEW_WORD_STATE,
  WORD_LENGTH,
  canUseHint,
  letterMarks,
  resultOf,
  statusOf,
  submitGuess,
  takeHint,
  type WordLevel,
  type WordResult,
  type WordState,
  type WordStatus,
} from './rules';
import type { WordStore } from './storage';
import { WordBoard } from './WordBoard';
import { WordKeyboard } from './WordKeyboard';
import { isGuessWord } from './words';
import './word.css';

/** Pause after the last row flips before the results are shown, so she sees it land. */
export const FINISH_DELAY_MS = 1600;
/** The same pause when the system asks for reduced motion. */
export const FINISH_DELAY_REDUCED_MS = 700;

export interface WordLevelPlayProps {
  level: WordLevel;
  /** Called once when the Level ends (straight away if it was already finished when opened). */
  onFinished(result: WordResult, state: WordState): void;
  /** Where the Level's progress is saved. Omit or null to keep it only in memory. */
  store?: WordStore | null;
  /** Whether a word is accepted. Defaults to the ENABLE five-letter list. */
  isWord?: (word: string) => boolean;
  /** Shows a Back button that calls this. Accepted guesses and the hint are already saved; typed letters are not. */
  onBack?: () => void;
}

/** Blueberry in the header: happy on a win, sad on a loss, doubtful at a rejected word, wide-eyed on the last row. */
export function wordBlueberryKind(status: WordStatus, guessesUsed: number, rejected: boolean): HeaderKind {
  if (status === 'won') return 'cheering';
  if (status === 'lost') return 'sad';
  if (rejected) return 'doubtful';
  return guessesUsed >= MAX_GUESSES - 1 ? 'alert' : 'watching';
}

function prefersReducedMotion(): boolean {
  try {
    return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  } catch {
    return false;
  }
}

export function WordLevelPlay({ level, onFinished, store = null, isWord = isGuessWord, onBack }: WordLevelPlayProps) {
  const [game, setGame] = useState<WordState>(() => store?.load(level) ?? NEW_WORD_STATE);
  const [typed, setTyped] = useState('');
  const [message, setMessage] = useState<string>(() =>
    game.hintPosition === null ? '' : hintLine(game.hintPosition, level.answer[game.hintPosition]),
  );
  const [shakeKey, setShakeKey] = useState(0);
  const [revealRow, setRevealRow] = useState<number | null>(null);
  // True from a rejected guess until she changes the letters.
  const [rejected, setRejected] = useState(false);

  const status = statusOf(game, level.answer);
  const playing = status === 'playing';
  const marks = useMemo(() => letterMarks(game, level.answer), [game, level.answer]);

  // Report the end once: after the last row has flipped, or straight away for a finished save.
  const reported = useRef(false);
  const onFinishedRef = useRef(onFinished);
  onFinishedRef.current = onFinished;
  useEffect(() => {
    if (playing || reported.current) return;
    const result = resultOf(level, game);
    if (!result) return;
    const report = () => {
      if (reported.current) return;
      reported.current = true;
      onFinishedRef.current(result, game);
    };
    if (revealRow === null) {
      report();
      return;
    }
    const timer = window.setTimeout(report, prefersReducedMotion() ? FINISH_DELAY_REDUCED_MS : FINISH_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [playing, game, level, revealRow]);

  const save = useCallback((next: WordState) => store?.save(level, next), [store, level]);

  // The handlers read the latest values through a ref so the keyboard listener is set up once.
  const latest = useRef({ game, typed, playing });
  latest.current = { game, typed, playing };

  const addLetter = useCallback((letter: string) => {
    if (!latest.current.playing) return;
    setRejected(false);
    setTyped((t) => (t.length < WORD_LENGTH ? t + letter : t));
  }, []);

  const backspace = useCallback(() => {
    if (!latest.current.playing) return;
    setRejected(false);
    setTyped((t) => t.slice(0, -1));
  }, []);

  const enter = useCallback(() => {
    const { game: current, typed: word, playing: isPlaying } = latest.current;
    if (!isPlaying) return;
    const outcome = submitGuess(current, level.answer, word, isWord);
    if (!outcome.ok) {
      if (outcome.reason !== 'game-over') {
        setMessage(REJECTION_LINES[outcome.reason]);
        setShakeKey((k) => k + 1);
        setRejected(true);
      }
      return;
    }
    setGame(outcome.state);
    save(outcome.state);
    setTyped('');
    setRevealRow(current.guesses.length);
    setMessage((m) =>
      outcome.state.hintPosition !== null
        ? hintLine(outcome.state.hintPosition, level.answer[outcome.state.hintPosition])
        : m === REJECTION_LINES['not-a-word'] || m === REJECTION_LINES['too-short']
          ? ''
          : m,
    );
  }, [level.answer, isWord, save]);

  const askBlueberry = useCallback(() => {
    const current = latest.current.game;
    const next = takeHint(current, level.answer);
    if (next === current || next.hintPosition === null) return;
    setGame(next);
    save(next);
    setMessage(hintLine(next.hintPosition, level.answer[next.hintPosition]));
  }, [level.answer, save]);

  // A physical keyboard works too, on a computer.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.key === 'Enter') {
        // Stop a focused on-screen key from also being "clicked" by Enter.
        event.preventDefault();
        enter();
      } else if (event.key === 'Backspace') {
        event.preventDefault();
        backspace();
      } else if (/^[a-zA-Z]$/.test(event.key)) {
        addLetter(event.key.toLowerCase());
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [enter, backspace, addLetter]);

  const hintAvailable = canUseHint(game, level.answer);
  const hintUsed = game.hintPosition !== null;

  return (
    <main className="word-screen">
      <div className="word-column">
        <header className={onBack ? 'word-header word-header--back' : 'word-header'}>
          {onBack && (
            <Button variant="secondary" className="word-back" onClick={onBack}>
              Back
            </Button>
          )}
          <Heading level={1} size="md">
            {GAME_NAME}
          </Heading>
          <div className="word-header__end">
            <Badge>Day {level.day}</Badge>
            <SpriteSlot
              kind={wordBlueberryKind(status, game.guesses.length, rejected)}
              className="sprite-slot--header word-blueberry"
            />
          </div>
        </header>

        <div className="word-board-area">
          <WordBoard
            answer={level.answer}
            guesses={game.guesses}
            typed={typed}
            revealRow={revealRow}
            shakeKey={shakeKey}
            hintPosition={game.hintPosition}
            playing={playing}
          />
        </div>

        <div className="word-hint-bar">
          <p className="word-message" role="status" aria-live="polite">
            {message}
          </p>
          <Button
            variant="secondary"
            className="word-hint-button"
            disabled={!hintAvailable}
            onClick={askBlueberry}
          >
            {hintUsed ? HINT_USED_BUTTON : HINT_BUTTON}
          </Button>
        </div>

        <WordKeyboard marks={marks} onLetter={addLetter} onEnter={enter} onBackspace={backspace} disabled={!playing} />
      </div>
    </main>
  );
}
