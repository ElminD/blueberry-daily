import { describe, expect, test } from 'vitest';
import { DOUBLE_TAP_MS, GestureTracker, TAP_SLOP_PX } from './gestures';

const kinds = (events: { kind: string }[]) => events.map((event) => event.kind);

describe('GestureTracker', () => {
  test('a still touch is a tap at the point it went down', () => {
    const t = new GestureTracker();
    t.down(1, { x: 50, y: 60 });
    expect(t.up(1, { x: 50, y: 60 }, 100)).toEqual([{ kind: 'tap', point: { x: 50, y: 60 } }]);
  });

  test('a little finger wobble is still a tap and does not move the map', () => {
    const t = new GestureTracker();
    t.down(1, { x: 50, y: 60 });
    expect(t.move(1, { x: 53, y: 64 })).toEqual([]);
    expect(kinds(t.up(1, { x: 52, y: 62 }, 100))).toEqual(['tap']);
  });

  test('a drag pans and never drops a pin, even if it ends where it started', () => {
    const t = new GestureTracker();
    t.down(1, { x: 50, y: 60 });
    const first = t.move(1, { x: 50 + TAP_SLOP_PX + 5, y: 60 });
    expect(first).toEqual([{ kind: 'pan', dx: TAP_SLOP_PX + 5, dy: 0 }]);
    expect(t.move(1, { x: 80, y: 70 })).toEqual([{ kind: 'pan', dx: 80 - (50 + TAP_SLOP_PX + 5), dy: 10 }]);
    t.move(1, { x: 50, y: 60 });
    expect(t.up(1, { x: 50, y: 60 }, 100)).toEqual([]);
  });

  test('two fingers pinch, and lifting them is not a tap', () => {
    const t = new GestureTracker();
    t.down(1, { x: 100, y: 100 });
    t.down(2, { x: 200, y: 100 });
    const [pinch] = t.move(2, { x: 300, y: 100 });
    expect(pinch).toMatchObject({ kind: 'pinch', factor: 2, focus: { x: 200, y: 100 }, dx: 50, dy: 0 });
    expect(t.up(2, { x: 300, y: 100 }, 100)).toEqual([]);
    // The finger left behind pans, then lifts without tapping.
    expect(kinds(t.move(1, { x: 110, y: 100 }))).toEqual(['pan']);
    expect(t.up(1, { x: 110, y: 100 }, 120)).toEqual([]);
    expect(t.active).toBe(false);
  });

  test('two quick taps in one spot are a double tap', () => {
    const t = new GestureTracker();
    t.down(1, { x: 50, y: 50 });
    t.up(1, { x: 50, y: 50 }, 1000);
    t.down(2, { x: 55, y: 52 });
    expect(kinds(t.up(2, { x: 55, y: 52 }, 1000 + DOUBLE_TAP_MS - 10))).toEqual(['tap', 'double-tap']);
  });

  test('two slow taps are two single taps', () => {
    const t = new GestureTracker();
    t.down(1, { x: 50, y: 50 });
    t.up(1, { x: 50, y: 50 }, 1000);
    t.down(2, { x: 50, y: 50 });
    expect(kinds(t.up(2, { x: 50, y: 50 }, 1000 + DOUBLE_TAP_MS + 50))).toEqual(['tap']);
  });

  test('a cancelled touch is not a tap', () => {
    const t = new GestureTracker();
    t.down(1, { x: 50, y: 50 });
    t.cancel(1);
    expect(t.up(1, { x: 50, y: 50 }, 100)).toEqual([]);
    expect(t.active).toBe(false);
  });

  test('ignores moves and lifts of pointers it never saw', () => {
    const t = new GestureTracker();
    expect(t.move(9, { x: 1, y: 1 })).toEqual([]);
    expect(t.up(9, { x: 1, y: 1 }, 1)).toEqual([]);
  });
});
