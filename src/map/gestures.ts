// Turns raw pointer events on the map into taps, pans and pinches. Kept free of
// the DOM so the tap-versus-drag rules can be tested directly.
import type { Point } from './projection';

/** A finger that moves further than this (CSS px) is dragging, not tapping. */
export const TAP_SLOP_PX = 10;
/** Two taps this close in time (ms) and space (px) are a double tap. */
export const DOUBLE_TAP_MS = 320;
export const DOUBLE_TAP_PX = 30;

export type GestureEvent =
  | { readonly kind: 'tap'; readonly point: Point }
  | { readonly kind: 'double-tap'; readonly point: Point }
  | { readonly kind: 'pan'; readonly dx: number; readonly dy: number }
  /** Zoom by `factor` around `focus`, after moving by dx/dy (two fingers can pan and zoom at once). */
  | { readonly kind: 'pinch'; readonly factor: number; readonly focus: Point; readonly dx: number; readonly dy: number };

export class GestureTracker {
  private readonly pointers = new Map<number, Point>();
  private start: Point | null = null;
  /** False once the current touch has moved too far or used two fingers. */
  private couldBeTap = false;
  private lastTap: { point: Point; time: number } | null = null;

  get active(): boolean {
    return this.pointers.size > 0;
  }

  down(id: number, point: Point): GestureEvent[] {
    if (this.pointers.size === 0) {
      this.start = point;
      this.couldBeTap = true;
    } else {
      this.couldBeTap = false;
    }
    this.pointers.set(id, point);
    return [];
  }

  move(id: number, point: Point): GestureEvent[] {
    const before = this.pointers.get(id);
    if (!before) return [];
    if (this.pointers.size === 1) {
      if (this.couldBeTap && this.start && distance(this.start, point) <= TAP_SLOP_PX) {
        // Still inside the tap slop: the map does not move yet, so a tap never nudges it.
        this.pointers.set(id, point);
        return [];
      }
      // Leaving the slop: pan from the start point, so the map catches up with the finger.
      const from = this.couldBeTap && this.start ? this.start : before;
      this.couldBeTap = false;
      this.pointers.set(id, point);
      return [{ kind: 'pan', dx: point.x - from.x, dy: point.y - from.y }];
    }
    // Two or more fingers: pinch with the first two.
    const [a, b] = [...this.pointers.keys()];
    const otherId = id === a ? b! : a!;
    const other = this.pointers.get(otherId)!;
    if (id !== a && id !== b) {
      this.pointers.set(id, point);
      return [];
    }
    const oldMid = midpoint(before, other);
    const newMid = midpoint(point, other);
    const oldDist = distance(before, other);
    const newDist = distance(point, other);
    this.pointers.set(id, point);
    const factor = oldDist > 0 && newDist > 0 ? newDist / oldDist : 1;
    return [{ kind: 'pinch', factor, focus: newMid, dx: newMid.x - oldMid.x, dy: newMid.y - oldMid.y }];
  }

  up(id: number, point: Point, time: number): GestureEvent[] {
    if (!this.pointers.has(id)) return [];
    this.pointers.delete(id);
    if (this.pointers.size > 0 || !this.couldBeTap || !this.start || distance(this.start, point) > TAP_SLOP_PX) {
      if (this.pointers.size === 0) this.start = null;
      return [];
    }
    const tapPoint = this.start;
    this.start = null;
    const events: GestureEvent[] = [{ kind: 'tap', point: tapPoint }];
    const last = this.lastTap;
    if (last && time - last.time <= DOUBLE_TAP_MS && distance(last.point, tapPoint) <= DOUBLE_TAP_PX) {
      events.push({ kind: 'double-tap', point: tapPoint });
      this.lastTap = null;
    } else {
      this.lastTap = { point: tapPoint, time };
    }
    return events;
  }

  /** The browser took the pointer away (e.g. a system gesture): forget it, and it is not a tap. */
  cancel(id: number): void {
    this.pointers.delete(id);
    this.couldBeTap = false;
    if (this.pointers.size === 0) this.start = null;
  }
}

function distance(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function midpoint(a: Point, b: Point): Point {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
}
