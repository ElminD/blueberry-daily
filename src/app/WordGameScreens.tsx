// Blueberry's Word inside the daily app. Loaded lazily from DailyApp, so the word
// lists stay out of the main bundle.
import { useState, type ReactNode } from 'react';
import type { StorageLike, WordDayResult } from '../daily/progress';
import {
  WORD_KEY_PREFIX,
  WordLevelPlay,
  WordResults,
  createWordStore,
  statusOf,
  wordLevelForDay,
  type WordResult,
} from '../word';

interface WordPlayScreenProps {
  day: number;
  /** The same storage as the progress record (a rehearsal wraps it), or null. */
  storage: StorageLike | null;
  /** A replay of a finished day: a finished save is cleared so it starts fresh; an unfinished replay resumes. */
  replay: boolean;
  onFinished: (result: WordResult, guesses: readonly string[]) => void;
  onBack: () => void;
}

export function WordPlayScreen({ day, storage, replay, onFinished, onBack }: WordPlayScreenProps) {
  const [level] = useState(() => wordLevelForDay(day));
  const [store] = useState(() => {
    const store = createWordStore(storage, WORD_KEY_PREFIX);
    if (replay) {
      const saved = store.load(level);
      if (saved && statusOf(saved, level.answer) !== 'playing') store.clear(level);
    }
    return store;
  });
  return <WordLevelPlay level={level} store={store} onFinished={(result, state) => onFinished(result, state.guesses)} onBack={onBack} />;
}

/** A finished Level: her saved result, or a replay's own. */
export function WordResultScreen({ day, result, footer }: { day: number; result: WordDayResult; footer: ReactNode }) {
  const { answer, solved, guessesUsed, hintUsed, band, guesses } = result;
  return <WordResults result={{ day, answer, solved, guessesUsed, hintUsed, band }} guesses={guesses} footer={footer} />;
}
