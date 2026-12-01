// The standalone ?show route, until The Blueberry Show is wired into the home
// screen (issue #88).
//
//   ?show        today's Level (day 1 before the Birthday, the last Level after the run)
//   ?show=5      the Level for day 5
//
// Progress uses its own localStorage key (see storage.ts), so it never touches
// the Rare Answers record. "Play again" on the results clears it.
import { useState } from 'react';
import { dayNumberFor } from '../daily/calendar';
import { Panel, Screen } from '../ui';
import { loadShowLevels } from './levels';
import { ShowLevelPlay } from './ShowLevelPlay';
import { browserShowStorage, clearShowState } from './storage';
import type { ShowLevel } from './types';

/** True when the address asks for The Blueberry Show. */
export function isShowRoute(search: string): boolean {
  return new URLSearchParams(search).has('show');
}

/** The day ?show asks for, or null for "today". */
export function requestedShowDay(search: string): number | null {
  const value = new URLSearchParams(search).get('show') ?? '';
  return /^\d+$/.test(value.trim()) ? Number(value) : null;
}

/** Picks the Level: the requested day if it exists, else today's, clamped to the Levels there are. */
export function pickShowLevel(levels: Map<number, ShowLevel>, requested: number | null, now: Date): ShowLevel | null {
  if (levels.size === 0) return null;
  if (requested !== null) return levels.get(requested) ?? null;
  const days = [...levels.keys()].sort((a, b) => a - b);
  const today = Math.min(Math.max(dayNumberFor(now), days[0]!), days[days.length - 1]!);
  return levels.get(today) ?? levels.get(days[0]!) ?? null;
}

export function ShowRoute() {
  const [level] = useState(() => pickShowLevel(loadShowLevels(), requestedShowDay(window.location.search), new Date()));
  const [round, setRound] = useState(0);

  if (!level) {
    return (
      <Screen centered>
        <Panel centered>
          <p>There is no Blueberry Show Level for that day.</p>
        </Panel>
      </Screen>
    );
  }
  return (
    <ShowLevelPlay
      key={round}
      level={level}
      doneLabel="Play again"
      onDone={() => {
        clearShowState(browserShowStorage());
        setRound((n) => n + 1);
      }}
    />
  );
}

