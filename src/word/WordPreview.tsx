// Test route for Blueberry's Word on its own: `?word` plays today's word (Day 1 before
// the Birthday), `?word=5` plays Day 5. Progress is kept under separate preview keys, so
// testing never touches the Recipient's real progress. Not linked from the home screen.
import { useState } from 'react';
import { dayNumberFor } from '../daily/calendar';
import { Button } from '../ui';
import type { WordResult, WordState } from './rules';
import { WORD_PREVIEW_KEY_PREFIX, browserWordStorage, createWordStore } from './storage';
import { WordLevelPlay } from './WordLevelPlay';
import { WordResults } from './WordResults';
import { wordLevelForDay } from './words';

/** The day a `?word` address asks for: its number if it has one, otherwise today's day (at least 1). */
export function previewDay(search: string, now: Date = new Date()): number {
  const value = new URLSearchParams(search).get('word');
  const asked = value ? Number.parseInt(value, 10) : NaN;
  if (Number.isInteger(asked) && asked >= 1) return asked;
  return Math.max(1, dayNumberFor(now));
}

export default function WordPreview() {
  const [level] = useState(() => wordLevelForDay(previewDay(window.location.search)));
  const [store] = useState(() => createWordStore(browserWordStorage(), WORD_PREVIEW_KEY_PREFIX));
  const [round, setRound] = useState(0);
  const [finished, setFinished] = useState<{ result: WordResult; state: WordState } | null>(null);

  if (finished) {
    return (
      <WordResults
        result={finished.result}
        guesses={finished.state.guesses}
        footer={
          <Button
            block
            onClick={() => {
              store.clear(level);
              setFinished(null);
              setRound((n) => n + 1);
            }}
          >
            Play again
          </Button>
        }
      />
    );
  }
  return (
    <WordLevelPlay
      key={round}
      level={level}
      store={store}
      onFinished={(result, state) => setFinished({ result, state })}
    />
  );
}
