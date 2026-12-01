import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, test } from 'vitest';
import { MapLevelResults } from './MapLevelResults';
import { previewDay } from './MapPreview';
import { mapLevelResult, scoreGuess } from './play';
import { isMapPreview } from './route';
import { sampleMapLevel } from './test-level';

afterEach(cleanup);

describe('MapLevelResults', () => {
  test('shows the total, the Score Reaction and every guess in miles', () => {
    const level = sampleMapLevel(2);
    const places = level.places.map((place, i) => scoreGuess(place, { lon: place.lon + i * 4, lat: place.lat }));
    const result = mapLevelResult(level, places);
    render(<MapLevelResults result={result} />);
    expect(document.querySelector('.map-results__total')!.textContent).toBe(`${result.total} of 500`);
    expect(document.querySelector(`[data-kind="reaction-${result.band}"]`)).not.toBeNull();
    expect(screen.getAllByRole('listitem')).toHaveLength(5);
    expect(screen.getByText('Lisbon, Portugal')).toBeTruthy();
    expect(screen.getAllByText(/miles away|less than a mile away/)).toHaveLength(5);
  });
});

describe('the ?map route', () => {
  test('is recognised with or without a day', () => {
    expect(isMapPreview('?map')).toBe(true);
    expect(isMapPreview('?map=7')).toBe(true);
    expect(isMapPreview('?kit')).toBe(false);
  });

  test('plays the day asked for, or today, and Day 1 before the Birthday', () => {
    expect(previewDay('?map=7', new Date(2026, 11, 1))).toBe(7);
    expect(previewDay('?map', new Date(2026, 11, 1))).toBe(1);
    expect(previewDay('?map', new Date(2026, 11, 9, 8))).toBe(4);
    expect(previewDay('?map=abc', new Date(2026, 11, 6))).toBe(1);
  });
});
