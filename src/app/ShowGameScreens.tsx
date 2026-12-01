// The Blueberry Show inside the daily app. Loaded lazily from DailyApp, so the
// show's Levels stay out of the main bundle.
import { useState, type ReactNode } from 'react';
import type { ShowDayResult, StorageLike } from '../daily/progress';
import { ShowLevelPlay, ShowResults, clearShowState, loadShowLevels, loadShowState, type ShowLevel, type ShowResult } from '../show';
import { Button, Panel, Screen, Text } from '../ui';
import { showSaveKey } from './gameSaves';
import { WORDS } from './labels';

let bundled: ReadonlyMap<number, ShowLevel> | null = null;
function bundledLevel(day: number): ShowLevel | null {
  bundled ??= loadShowLevels();
  return bundled.get(day) ?? null;
}

function Missing({ onBack }: { onBack: () => void }) {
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

interface ShowPlayScreenProps {
  day: number;
  /** The same storage as the progress record (a rehearsal wraps it), or null. */
  storage: StorageLike | null;
  /** A replay of a finished day: a finished save is cleared so it starts fresh; an unfinished replay resumes. */
  replay: boolean;
  /** Fires once when the final reveal is done. */
  onFinished: (result: ShowResult) => void;
  onBack: () => void;
}

export function ShowPlayScreen({ day, storage, replay, onFinished, onBack }: ShowPlayScreenProps) {
  const [level] = useState(() => {
    const level = bundledLevel(day);
    if (level && replay && loadShowState(storage, level, showSaveKey(day))?.phase === 'finished') {
      clearShowState(storage, showSaveKey(day));
    }
    return level;
  });
  if (!level) return <Missing onBack={onBack} />;
  return <ShowLevelPlay level={level} storage={storage} storageKey={showSaveKey(day)} onFinished={onFinished} onBack={onBack} />;
}

/** A finished Level: her saved score, or a replay's own. */
export function ShowResultScreen({ day, result, footer }: { day: number; result: ShowDayResult | ShowResult; footer: ReactNode }) {
  const level = bundledLevel(day);
  if (!level) return null;
  return <ShowResults level={level} result={result} footer={footer} />;
}
