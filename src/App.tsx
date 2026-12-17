import { useEffect, useRef, useState } from 'react';
import { httpAccountApi } from './account/client';
import { clockStartingAt, systemClock } from './app/clock';
import { DailyApp } from './app/DailyApp';
import { isRehearsal, parseDebug, withoutParam, type DebugOptions } from './app/debug';
import { moveIn } from './app/moveIn';
import { gameSaveKeysToReset, hasMapLevel, hasShowLevel, hasWordLevel } from './app/gameSaves';
import { browserStorage, rehearsalStorage } from './app/storage';
import { loadLevels } from './daily/levels';
import { emptyProgress, saveProgress } from './daily/progress';
import type { LevelResults as LevelResultsData } from './game/play';
import { makeLevel } from './levels/test-level';
import { loadSudokuLevels, sudokuLevelsUpTo } from './sudoku/levels';
import { LevelResults, PlayLevel } from './screens';
import { Button } from './ui';
import { KitPreview } from './ui/KitPreview';

/** Dev route (`?play`) for checking the play screens with a sample Level. */
function PlayPreview() {
  const [round, setRound] = useState(0);
  const [results, setResults] = useState<LevelResultsData | null>(null);

  if (results) {
    return (
      <LevelResults
        results={results}
        footer={
          <Button
            block
            onClick={() => {
              setResults(null);
              setRound((n) => n + 1);
            }}
          >
            Play again
          </Button>
        }
      />
    );
  }
  return <PlayLevel key={round} level={makeLevel(1)} onFinished={setResults} />;
}

export const RESET_CONFIRM = 'Clear all saved progress? This cannot be undone.';
export const RESET_REHEARSAL_CONFIRM = 'Clear the rehearsal progress? The real progress is not touched.';

/** The daily app, set up for a rehearsal when ?date or ?sample is in the address. */
function DailyRoute({ options }: { options: DebugOptions }) {
  const [setup] = useState(() => {
    // Saves sent along by the old address, before anything reads what is stored here.
    if (moveIn(window.location.hash, browserStorage())) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
    const rehearsal = isRehearsal(options);
    return {
      rehearsal,
      storage: rehearsal ? rehearsalStorage(browserStorage()) : browserStorage(),
      levels: options.sampleDays === null ? undefined : loadLevels(sampleLevels(options.sampleDays)),
      // Sudoku has real Levels for many days ahead; a sample run keeps the same days as its sample Levels.
      sudokuLevels: options.sampleDays === null ? undefined : sudokuLevelsUpTo(loadSudokuLevels(), options.sampleDays),
      clock: options.date === null ? systemClock : clockStartingAt(options.date),
      // A rehearsal must never reach a real account.
      accountApi: rehearsal ? null : httpAccountApi(),
      // The other Games likewise stop after the sample days.
      ...(options.sampleDays === null ? {} : sampleDayFilters(options.sampleDays)),
    };
  });

  // ?reset asks first, then clears, then drops itself from the address so a reload does not ask again.
  const [ready, setReady] = useState(!options.reset);
  const resetHandled = useRef(false);
  useEffect(() => {
    if (!options.reset || resetHandled.current) return;
    resetHandled.current = true;
    if (window.confirm(setup.rehearsal ? RESET_REHEARSAL_CONFIRM : RESET_CONFIRM)) {
      saveProgress(setup.storage, emptyProgress());
      clearGameSaves(setup.rehearsal);
    }
    const { pathname, search, hash } = window.location;
    window.history.replaceState(null, '', pathname + withoutParam(search, 'reset') + hash);
    setReady(true);
  }, [options.reset, setup]);

  if (!ready) return null;
  return (
    <DailyApp
      storage={setup.storage}
      levels={setup.levels}
      sudokuLevels={setup.sudokuLevels}
      clock={setup.clock}
      wordDays={setup.wordDays}
      mapDays={setup.mapDays}
      showDays={setup.showDays}
      miniGames={options.sampleDays === null}
      accountApi={setup.accountApi}
    />
  );
}

function sampleDayFilters(days: number) {
  const upTo = (has: (day: number) => boolean) => (day: number) => day <= days && has(day);
  return { wordDays: upTo(hasWordLevel), mapDays: upTo(hasMapLevel), showDays: upTo(hasShowLevel) };
}

/** Clears the per-day Level saves of the Games that keep their own (real ones, or a rehearsal's). */
function clearGameSaves(rehearsal: boolean) {
  try {
    const storage = window.localStorage;
    const keys = Array.from({ length: storage.length }, (_, index) => storage.key(index) ?? '');
    for (const key of gameSaveKeysToReset(keys, rehearsal)) storage.removeItem(key);
  } catch {
    // Storage unavailable: nothing saved to clear.
  }
}

function sampleLevels(days: number) {
  return Array.from({ length: days }, (_, index) => makeLevel(index + 1));
}

export default function App() {
  const [options] = useState(() => parseDebug(window.location.search));
  if (options.kit) return <KitPreview />;
  if (options.play) return <PlayPreview />;
  return <DailyRoute options={options} />;
}
