// Standalone route for trying "Where's Blueberry?" before it is on the home
// screen: /?map plays today's Level (Day 1 before the Birthday), /?map=7 plays
// day 7. It saves under its own key, so it never touches the real record.
import { useEffect, useState } from 'react';
import { dayNumberFor } from '../daily/calendar';
import { Button, Panel, Screen, Text } from '../ui';
import { loadMapLevels } from './levels';
import { MapLevelPlay } from './MapLevelPlay';
import { MapLevelResults } from './MapLevelResults';
import { mapProgressKey } from './storage';
import type { MapLevelResult } from './types';

/** Key suffix for the preview's Level in progress. */
export const PREVIEW_KEY_SUFFIX = ':preview';

/** The day ?map asks for: a number, or today's day number (at least 1). */
export function previewDay(search: string, now: Date): number {
  const value = new URLSearchParams(search).get('map') ?? '';
  if (/^\d+$/.test(value.trim()) && Number(value) >= 1) return Number(value);
  return Math.max(1, dayNumberFor(now));
}

export default function MapPreview() {
  const [day] = useState(() => previewDay(window.location.search, new Date()));
  const [level] = useState(() => loadMapLevels().get(day) ?? null);
  const [round, setRound] = useState(0);
  const [result, setResult] = useState<MapLevelResult | null>(null);

  // A plain sky behind the game, like a Level in the daily app.
  useEffect(() => {
    document.body.classList.add('bb-page--calm');
    return () => document.body.classList.remove('bb-page--calm');
  }, []);

  if (!level) {
    return (
      <Screen centered>
        <Panel centered>
          <Text>{`There is no Where's Blueberry? Level for day ${day}.`}</Text>
        </Panel>
      </Screen>
    );
  }
  if (result) {
    return (
      <MapLevelResults
        result={result}
        footer={
          <Button
            block
            onClick={() => {
              setResult(null);
              setRound((n) => n + 1);
            }}
          >
            Play again
          </Button>
        }
      />
    );
  }
  return <MapLevelPlay key={round} level={level} onDone={setResult} storageKey={mapProgressKey(PREVIEW_KEY_SUFFIX)} />;
}
