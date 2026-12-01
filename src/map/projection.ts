// The world map's projection and the pan/zoom view over it.
//
// The map is equirectangular, in "map units" of one degree: x = lon + 180 runs
// 0 to 360 left to right, y = 90 - lat runs 0 to 180 top to bottom. A View puts
// map units on the screen: screen = map * scale + offset (CSS pixels, relative
// to the map element's top-left corner).
import type { LonLat } from './geo';

export interface Point {
  readonly x: number;
  readonly y: number;
}

export interface Size {
  readonly width: number;
  readonly height: number;
}

export interface View {
  /** CSS pixels per map unit (per degree). */
  readonly scale: number;
  readonly offsetX: number;
  readonly offsetY: number;
}

export interface Bounds {
  readonly minX: number;
  readonly minY: number;
  readonly maxX: number;
  readonly maxY: number;
}

/** The part of the world the map shows: all longitudes, from 85 N down to 60 S (no Antarctica). */
export const MAP_BOUNDS: Bounds = { minX: 0, minY: 90 - 85, maxX: 360, maxY: 90 + 60 };
/** The closest zoom, in CSS pixels per degree (about 3 km per pixel). */
export const MAX_SCALE = 40;

export function lonLatToMap({ lon, lat }: LonLat): Point {
  return { x: lon + 180, y: 90 - lat };
}

export function mapToLonLat({ x, y }: Point): LonLat {
  return { lon: x - 180, lat: 90 - y };
}

export function mapToScreen(view: View, point: Point): Point {
  return { x: point.x * view.scale + view.offsetX, y: point.y * view.scale + view.offsetY };
}

export function screenToMap(view: View, point: Point): Point {
  return { x: (point.x - view.offsetX) / view.scale, y: (point.y - view.offsetY) / view.scale };
}

export function lonLatToScreen(view: View, at: LonLat): Point {
  return mapToScreen(view, lonLatToMap(at));
}

/** The place under a screen point, clamped to the map so a tap at the very edge is still valid. */
export function screenToLonLat(view: View, point: Point, bounds: Bounds = MAP_BOUNDS): LonLat {
  const map = screenToMap(view, point);
  return mapToLonLat({
    x: clamp(map.x, bounds.minX, bounds.maxX),
    y: clamp(map.y, bounds.minY, bounds.maxY),
  });
}

/** True when a screen point is over the drawn map (not the empty margin around a small map). */
export function isOnMap(view: View, point: Point, bounds: Bounds = MAP_BOUNDS): boolean {
  const map = screenToMap(view, point);
  return map.x >= bounds.minX && map.x <= bounds.maxX && map.y >= bounds.minY && map.y <= bounds.maxY;
}

/** The smallest zoom: the whole map fits inside the viewport. */
export function minScale(viewport: Size, bounds: Bounds = MAP_BOUNDS): number {
  return Math.min(viewport.width / (bounds.maxX - bounds.minX), viewport.height / (bounds.maxY - bounds.minY));
}

/**
 * Keeps a view legal: zoom between "whole map" and MAX_SCALE, and the map never
 * dragged off screen. Along an axis where the map is smaller than the viewport
 * it is centered; otherwise its edges may not come inside the viewport's edges.
 */
export function clampView(view: View, viewport: Size, bounds: Bounds = MAP_BOUNDS): View {
  const scale = clamp(view.scale, minScale(viewport, bounds), Math.max(MAX_SCALE, minScale(viewport, bounds)));
  return {
    scale,
    offsetX: clampAxis(view.offsetX, scale, bounds.minX, bounds.maxX, viewport.width),
    offsetY: clampAxis(view.offsetY, scale, bounds.minY, bounds.maxY, viewport.height),
  };
}

function clampAxis(offset: number, scale: number, min: number, max: number, size: number): number {
  const length = (max - min) * scale;
  if (length <= size) return (size - length) / 2 - min * scale;
  // Left edge (min * scale + offset) at most 0; right edge (max * scale + offset) at least size.
  return clamp(offset, size - max * scale, -min * scale);
}

/** The whole map, centered. */
export function initialView(viewport: Size, bounds: Bounds = MAP_BOUNDS): View {
  return clampView({ scale: minScale(viewport, bounds), offsetX: 0, offsetY: 0 }, viewport, bounds);
}

/** The longitude the first view of each place is centered on. */
export const START_LON = 10;

/**
 * How each place starts. On a portrait phone the whole map is a thin strip, so the
 * map's full height fills the viewport instead and she pans sideways, centered on
 * START_LON (Europe and Africa). Where the whole map is already taller than that
 * (a wide screen), this is the whole map. Zooming out still reaches the whole map.
 */
export function startView(viewport: Size, bounds: Bounds = MAP_BOUNDS): View {
  const fillHeight = viewport.height / (bounds.maxY - bounds.minY);
  const scale = Math.min(MAX_SCALE, Math.max(minScale(viewport, bounds), fillHeight));
  const centerX = lonLatToMap({ lon: START_LON, lat: 0 }).x;
  return clampView({ scale, offsetX: viewport.width / 2 - centerX * scale, offsetY: 0 }, viewport, bounds);
}

/** Zooms by `factor` keeping the map point under `focus` (a screen point) where it is. */
export function zoomAt(view: View, focus: Point, factor: number, viewport: Size, bounds: Bounds = MAP_BOUNDS): View {
  const anchor = screenToMap(view, focus);
  const lo = minScale(viewport, bounds);
  const scale = clamp(view.scale * factor, lo, Math.max(MAX_SCALE, lo));
  return clampView({ scale, offsetX: focus.x - anchor.x * scale, offsetY: focus.y - anchor.y * scale }, viewport, bounds);
}

export function panBy(view: View, dx: number, dy: number, viewport: Size, bounds: Bounds = MAP_BOUNDS): View {
  return clampView({ ...view, offsetX: view.offsetX + dx, offsetY: view.offsetY + dy }, viewport, bounds);
}

/**
 * A view showing every point with `padding` CSS pixels to spare, zoomed in no
 * further than `maxScale` (so two close points do not fill the screen).
 */
export function fitView(
  points: readonly LonLat[],
  viewport: Size,
  padding: number,
  maxScale: number,
  bounds: Bounds = MAP_BOUNDS,
): View {
  if (points.length === 0) return initialView(viewport, bounds);
  const mapped = points.map(lonLatToMap);
  const xs = mapped.map((p) => p.x);
  const ys = mapped.map((p) => p.y);
  const box = { minX: Math.min(...xs), maxX: Math.max(...xs), minY: Math.min(...ys), maxY: Math.max(...ys) };
  const usableW = Math.max(1, viewport.width - 2 * padding);
  const usableH = Math.max(1, viewport.height - 2 * padding);
  const scale = Math.min(maxScale, usableW / Math.max(box.maxX - box.minX, 1e-6), usableH / Math.max(box.maxY - box.minY, 1e-6));
  const centerX = (box.minX + box.maxX) / 2;
  const centerY = (box.minY + box.maxY) / 2;
  return clampView(
    { scale, offsetX: viewport.width / 2 - centerX * scale, offsetY: viewport.height / 2 - centerY * scale },
    viewport,
    bounds,
  );
}

/** A view part way from `a` to `b` (t from 0 to 1), for a short animated move. */
export function blendViews(a: View, b: View, t: number): View {
  const mix = (p: number, q: number) => p + (q - p) * t;
  return { scale: mix(a.scale, b.scale), offsetX: mix(a.offsetX, b.offsetX), offsetY: mix(a.offsetY, b.offsetY) };
}

function clamp(value: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, value));
}
