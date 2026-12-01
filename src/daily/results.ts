// Redraws a results screen from a saved day.
import { selectResults, startLevel, type LevelResults } from '../game/play';
import type { Level } from '../levels/types';
import type { DayResult } from './progress';

/** The results screen data for a saved day, rebuilt from its Level and saved outcomes. */
export function resultsForDay(level: Level, result: DayResult): LevelResults {
  return selectResults({
    ...startLevel(level),
    outcomes: result.outcomes,
    phase: 'finished',
    promptIndex: Math.max(0, level.prompts.length - 1),
  });
}
