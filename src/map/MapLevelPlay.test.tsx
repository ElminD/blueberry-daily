import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterAll, afterEach, beforeAll, describe, expect, test, vi } from 'vitest';
import type { LonLat } from './geo';
import { MapLevelPlay } from './MapLevelPlay';
import { serializeMapProgress, startMapLevel, mapPlayReducer } from './play';
import { lonLatToScreen, startView } from './projection';
import type { MapStorage } from './storage';
import { sampleMapLevel } from './test-level';
import { placeLabel, type MapLevelResult } from './types';

// jsdom has no PointerEvent, so fired pointer events would lose clientX and pointerId.
class TestPointerEvent extends MouseEvent {
  readonly pointerId: number;
  readonly pointerType: string;
  constructor(type: string, init: PointerEventInit = {}) {
    super(type, init);
    this.pointerId = init.pointerId ?? 1;
    this.pointerType = init.pointerType ?? 'mouse';
  }
}
const originalPointerEvent = (window as { PointerEvent?: unknown }).PointerEvent;
beforeAll(() => {
  (window as { PointerEvent?: unknown }).PointerEvent = TestPointerEvent;
});
afterAll(() => {
  (window as { PointerEvent?: unknown }).PointerEvent = originalPointerEvent;
});

afterEach(cleanup);

const level = sampleMapLevel(5);
const KEY = 'test-key';

function memoryStorage(initial: Record<string, string> = {}): MapStorage & { data: Record<string, string> } {
  const data = { ...initial };
  return {
    data,
    getItem: (key) => data[key] ?? null,
    setItem: (key, value) => {
      data[key] = value;
    },
    removeItem: (key) => {
      delete data[key];
    },
  };
}

/**
 * Where a place is drawn in the test DOM. jsdom gives elements no size, so the map uses
 * its 360 x 480 fallback and starts at the start view for that size.
 */
function screenPoint(at: LonLat) {
  const { x, y } = lonLatToScreen(startView({ width: 360, height: 480 }), at);
  return { clientX: x, clientY: y };
}

function surface() {
  return screen.getByRole('application');
}

let pointerId = 1;
function tap(at: LonLat) {
  const point = { ...screenPoint(at), pointerId: pointerId++, pointerType: 'touch', button: 0 };
  fireEvent.pointerDown(surface(), point);
  fireEvent.pointerUp(surface(), point);
}

function drag(from: LonLat, dx: number) {
  const start = { ...screenPoint(from), pointerId: pointerId++, pointerType: 'touch', button: 0 };
  fireEvent.pointerDown(surface(), start);
  fireEvent.pointerMove(surface(), { ...start, clientX: start.clientX + dx });
  fireEvent.pointerUp(surface(), { ...start, clientX: start.clientX + dx });
}

function button(name: string) {
  return screen.getByRole('button', { name }) as HTMLButtonElement;
}

function renderPlay(storage = memoryStorage()) {
  const onDone = vi.fn<(result: MapLevelResult) => void>();
  render(<MapLevelPlay level={level} onDone={onDone} storage={storage} storageKey={KEY} />);
  return { onDone, storage };
}

describe('MapLevelPlay', () => {
  test('asks for the first place, with Confirm off until a pin is dropped', () => {
    renderPlay();
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(`Where is ${placeLabel(level.places[0]!)}?`);
    expect(screen.getByText('Place 1 of 5')).toBeTruthy();
    expect(button('Confirm').disabled).toBe(true);
    tap(level.places[0]!);
    expect(button('Confirm').disabled).toBe(false);
  });

  test('Blueberry watches, gets ready to pounce on a pin, then is happy close and sad far off', () => {
    renderPlay();
    const blueberry = (name: string) => screen.getByRole('img', { name: `Blueberry, ${name}` });
    expect(blueberry('watching')).toBeTruthy();
    tap(level.places[0]!);
    expect(blueberry('ready to pounce')).toBeTruthy();
    fireEvent.click(button('Confirm'));
    expect(blueberry('happy')).toBeTruthy();
    fireEvent.click(button('Next place'));
    expect(blueberry('watching')).toBeTruthy();
    tap({ lon: 120, lat: -25 });
    fireEvent.click(button('Confirm'));
    expect(blueberry('sad')).toBeTruthy();
  });

  test('dragging the map does not drop a pin', () => {
    renderPlay();
    drag(level.places[0]!, 40);
    expect(button('Confirm').disabled).toBe(true);
  });

  test('plays a whole Level, saving after each confirm and clearing at the end', () => {
    const { onDone, storage } = renderPlay();
    level.places.forEach((place, index) => {
      tap({ lon: place.lon + 0.2, lat: place.lat });
      fireEvent.click(button('Confirm'));
      expect(screen.getByRole('status').textContent).toMatch(/miles away/);
      expect(JSON.parse(storage.data[KEY]!).guesses).toHaveLength(index + 1);
      fireEvent.click(button(index === level.places.length - 1 ? 'See results' : 'Next place'));
    });
    expect(onDone).toHaveBeenCalledTimes(1);
    const result = onDone.mock.calls[0]![0];
    expect(result.max).toBe(500);
    expect(result.total).toBe(500);
    expect(result.band).toBe('great');
    expect(result.places).toHaveLength(5);
    expect(storage.data[KEY]).toBeUndefined();
  });

  test('scores a far guess low', () => {
    renderPlay();
    const place = level.places[0]!; // Lisbon
    tap({ lon: 120, lat: -25 });
    fireEvent.click(button('Confirm'));
    expect(screen.getByRole('status').textContent).toMatch(/\+0/);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(placeLabel(place));
  });

  test('resumes on the reveal of the last confirmed place after a reload', () => {
    let state = startMapLevel(level);
    for (const action of [
      { type: 'pin', at: { lon: 0, lat: 0 } },
      { type: 'confirm' },
      { type: 'next' },
      { type: 'pin', at: { lon: 139, lat: 35 } },
      { type: 'confirm' },
    ] as const) {
      state = mapPlayReducer(level, state, action);
    }
    renderPlay(memoryStorage({ [KEY]: serializeMapProgress(state) }));
    expect(screen.getByText('Place 2 of 5')).toBeTruthy();
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(placeLabel(level.places[1]!));
    act(() => {
      fireEvent.click(button('Next place'));
    });
    expect(screen.getByText('Place 3 of 5')).toBeTruthy();
  });

  test('ignores saved progress for another day', () => {
    const other = sampleMapLevel(4);
    const saved = serializeMapProgress(mapPlayReducer(other, mapPlayReducer(other, startMapLevel(other), { type: 'pin', at: { lon: 0, lat: 0 } }), { type: 'confirm' }));
    renderPlay(memoryStorage({ [KEY]: saved }));
    expect(screen.getByText('Place 1 of 5')).toBeTruthy();
    expect(button('Confirm').disabled).toBe(true);
  });

  test('has zoom buttons', () => {
    renderPlay();
    const before = surface().getAttribute('data-scale');
    fireEvent.click(button('Zoom in'));
    expect(Number(surface().getAttribute('data-scale'))).toBeCloseTo(Number(before) * 2, 2);
    fireEvent.click(button('Zoom out'));
    expect(surface().getAttribute('data-scale')).toBe(before);
  });
});
