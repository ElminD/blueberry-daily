// Playing one "Where's Blueberry?" Level: the question on top, the map filling
// the middle, Confirm (or the reveal and Next) at the bottom. The Level in
// progress is saved after every confirmed place so it resumes after a reload.
import { useEffect, useMemo, useReducer, useRef } from 'react';
import { SpriteSlot, type HeaderKind } from '../app/SpriteSlot';
import { Badge, Button } from '../ui';
import { milesLabel } from './geo';
import { mapLevelResult, mapPlayReducer, restoreMapProgress, serializeMapProgress, startMapLevel, type MapPlayState } from './play';
import { browserMapStorage, clearMapProgress, mapProgressKey, readMapProgress, writeMapProgress, type MapStorage } from './storage';
import { placeLabel, type MapLevel, type MapLevelResult } from './types';
import { MapView } from './MapView';
import { pointsWord } from './labels';
import './map.css';

export interface MapLevelPlayProps {
  level: MapLevel;
  /** Called once, when she moves on from the last reveal. */
  onDone: (result: MapLevelResult) => void;
  /** Where the Level in progress is saved. Defaults to localStorage; pass null to not save. */
  storage?: MapStorage | null;
  /** The key it is saved under. Defaults to mapProgressKey(). */
  storageKey?: string;
  /** Shows a Back button that calls this. Confirmed places are already saved; a pin not yet confirmed is not. */
  onBack?: () => void;
}

export function MapLevelPlay({ level, onDone, storage, storageKey = mapProgressKey(), onBack }: MapLevelPlayProps) {
  const store = useMemo(() => (storage === undefined ? browserMapStorage() : storage), [storage]);
  const [state, dispatch] = useReducer(
    (current: MapPlayState, action: Parameters<typeof mapPlayReducer>[2]) => mapPlayReducer(level, current, action),
    undefined,
    () => restoreMapProgress(readMapProgress(store, storageKey), level) ?? startMapLevel(level),
  );

  // Save after each confirmed place; clear and report once the Level is finished.
  const saved = useRef(state.results.length);
  const finished = useRef(false);
  useEffect(() => {
    if (state.phase === 'finished') {
      if (finished.current) return;
      finished.current = true;
      clearMapProgress(store, storageKey);
      onDone(mapLevelResult(level, state.results));
      return;
    }
    if (state.results.length !== saved.current) {
      saved.current = state.results.length;
      writeMapProgress(store, storageKey, serializeMapProgress(state));
    }
  }, [state, store, storageKey, level, onDone]);

  const place = level.places[Math.min(state.index, level.places.length - 1)]!;
  const revealed = state.phase === 'revealed' ? state.results[state.index] : undefined;
  const last = state.index >= level.places.length - 1;
  const question = `Where is ${placeLabel(place)}?`;

  return (
    <main className="map-play">
      <header className="map-play__header bb-frame">
        <div className="map-play__meta">
          {onBack && (
            <Button variant="secondary" className="map-play__back" onClick={onBack}>
              Back
            </Button>
          )}
          <Badge>{`Place ${Math.min(state.index + 1, level.places.length)} of ${level.places.length}`}</Badge>
          <span className="map-play__running" aria-label={`${runningTotal(state)} points so far`}>
            {runningTotal(state)} pts
          </span>
        </div>
        <div className="map-play__ask">
          <SpriteSlot kind={mapBlueberryKind(state)} className="sprite-slot--header map-play__blueberry" />
          <h1 className="map-play__question" aria-live="polite">
            {revealed ? placeLabel(place) : question}
          </h1>
        </div>
      </header>

      <MapView
        // A fresh map (the whole world) for each place; the reveal keeps the same one.
        key={state.index}
        label={question}
        pin={revealed ? revealed.guess : state.pin}
        answer={revealed ? revealed.place : null}
        onTap={state.phase === 'guessing' ? (at) => dispatch({ type: 'pin', at }) : undefined}
        fitTo={revealed ? [revealed.guess, revealed.place] : undefined}
        fitKey={revealed ? `reveal-${state.index}` : undefined}
      />

      <footer className="map-play__footer">
        {revealed ? (
          <>
            <div className="map-play__reveal bb-frame" role="status">
              <p className="map-play__distance">
                {milesLabel(revealed.distanceKm)} away
                <span className="map-play__points">+{revealed.points}</span>
              </p>
              <p className="map-play__note">{place.note ?? pointsWord(revealed.points)}</p>
            </div>
            <Button block onClick={() => dispatch({ type: 'next' })}>
              {last ? 'See results' : 'Next place'}
            </Button>
          </>
        ) : (
          <>
            <p className="map-play__hint">
              {state.pin ? 'Happy with it? Tap again to move your paw.' : 'Tap the map to drop your paw print.'}
            </p>
            <Button block disabled={!state.pin} onClick={() => dispatch({ type: 'confirm' })}>
              Confirm
            </Button>
          </>
        )}
      </footer>
    </main>
  );
}

/** A reveal this close or closer makes Blueberry happy; further off, he is sad. */
export const HAPPY_POINTS = 50;

/** Blueberry beside the question: ready to pounce once a pin is down, then happy or sad at the reveal. */
export function mapBlueberryKind(state: MapPlayState): HeaderKind {
  if (state.phase === 'revealed') {
    const points = state.results[state.index]?.points ?? 0;
    return points >= HAPPY_POINTS ? 'cheering' : 'sad';
  }
  return state.pin ? 'pouncing' : 'watching';
}

function runningTotal(state: MapPlayState): number {
  return state.results.reduce((sum, result) => sum + result.points, 0);
}
