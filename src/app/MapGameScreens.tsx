// Where's Blueberry? inside the daily app. Loaded lazily from DailyApp, so the map
// shapes and Levels stay out of the main bundle.
import { useMemo, useState, type ReactNode } from 'react';
import type { MapDayResult, StorageLike } from '../daily/progress';
import { MapLevelPlay, MapLevelResults, loadMapLevels, type MapLevel, type MapLevelResult, type MapStorage } from '../map';
import { Button, Panel, Screen, Text } from '../ui';
import { mapSaveKey } from './gameSaves';
import { WORDS } from './labels';

let bundled: ReadonlyMap<number, MapLevel> | null = null;
function bundledLevel(day: number): MapLevel | null {
  bundled ??= loadMapLevels();
  return bundled.get(day) ?? null;
}

interface MapPlayScreenProps {
  day: number;
  /** The same storage as the progress record (a rehearsal wraps it), or null. */
  storage: StorageLike | null;
  onFinished: (result: MapLevelResult) => void;
  onBack: () => void;
}

export function MapPlayScreen({ day, storage, onFinished, onBack }: MapPlayScreenProps) {
  const [level] = useState(() => bundledLevel(day));
  const store = useMemo<MapStorage | null>(
    () =>
      storage && {
        getItem: (key) => storage.getItem(key),
        setItem: (key, value) => storage.setItem(key, value),
        removeItem: (key) => storage.removeItem?.(key),
      },
    [storage],
  );
  if (!level) {
    // Only if the Level list and the app disagree about which days exist.
    return (
      <Screen centered>
        <Panel centered>
          <Text>{WORDS.gameNappingLine}</Text>
        </Panel>
        <Button block variant="secondary" onClick={onBack}>
          {WORDS.back}
        </Button>
      </Screen>
    );
  }
  return <MapLevelPlay level={level} storage={store} storageKey={mapSaveKey(day)} onDone={onFinished} onBack={onBack} />;
}

/** A finished Level: her saved score, or a replay's own. */
export function MapResultScreen({ day, result, footer }: { day: number; result: MapDayResult; footer: ReactNode }) {
  const { total, max, band, places } = result;
  return <MapLevelResults result={{ day, total, max, band, places }} footer={footer} />;
}
