// The end of a "Where's Blueberry?" Level: the total, Blueberry's Score
// Reaction, and how far each guess was.
import type { ReactNode } from 'react';
import { SpriteSlot, reactionKindFor } from '../app/SpriteSlot';
import { Heading, Panel, Screen, Text } from '../ui';
import { milesLabel } from './geo';
import { MAP_BAND_LINES } from './labels';
import { placeLabel, type MapLevelResult } from './types';
import './map.css';

interface MapLevelResultsProps {
  result: MapLevelResult;
  /** An action under the results, such as a "Done" button from the parent. */
  footer?: ReactNode;
}

export function MapLevelResults({ result, footer }: MapLevelResultsProps) {
  return (
    <Screen className="map-results">
      <Panel as="section" centered>
        <Heading level={1} size="lg">
          Level complete
        </Heading>
        <p className="map-results__total">
          <span className="map-results__score">{result.total}</span> of {result.max}
        </p>
        <SpriteSlot kind={reactionKindFor(result.band)} />
        <Text>{MAP_BAND_LINES[result.band]}</Text>
      </Panel>
      <section aria-labelledby="map-results-heading" className="map-results__places">
        <Heading level={2} size="md" id="map-results-heading">
          Your guesses
        </Heading>
        <ol className="map-results__list">
          {result.places.map((place, index) => (
            <li key={index}>
              <Panel className="map-results__card">
                <div className="map-results__row">
                  <span className="map-results__name">{placeLabel(place.place)}</span>
                  <span className="map-results__points" aria-label={`${place.points} points`}>
                    +{place.points}
                  </span>
                </div>
                <Text size="sm" muted>
                  {milesLabel(place.distanceKm)} away
                </Text>
                {place.place.note && <Text size="sm">{place.place.note}</Text>}
              </Panel>
            </li>
          ))}
        </ol>
      </section>
      {footer && <div className="map-results__footer">{footer}</div>}
    </Screen>
  );
}
