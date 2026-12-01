// The 3D globe's geometry, kept free of WebGL so it can be tested directly. The globe is a unit
// sphere at the origin. The camera hangs above one spot on it (lon, lat) at `distance` Earth radii
// from the center, looking at the center with north up.
import { MathUtils, PerspectiveCamera, Ray, Raycaster, Sphere, Vector2, Vector3 } from 'three';
import type { LonLat } from './geo';
import type { Point, Size } from './projection';

export interface GlobeView {
  /** The spot under the middle of the screen. */
  readonly lon: number;
  readonly lat: number;
  /** Camera distance from the center, in Earth radii (1 would be on the surface). */
  readonly distance: number;
}

/** Vertical field of view of the camera, in degrees. */
export const FOV = 40;
/** Closest zoom: low enough to pick out a city, before the satellite image turns blurry. */
export const MIN_DISTANCE = 1.12;
/** Furthest zoom: the whole globe with room round it, even on a narrow phone. */
export const MAX_DISTANCE = 6;
/** The view each new place starts from: the whole globe, Europe and Africa in front. */
export const START_VIEW: GlobeView = { lon: 10, lat: 25, distance: 3.4 };
/** The camera never goes right over a pole, so north stays up. */
export const MAX_VIEW_LAT = 80;
/** The reveal zooms in no closer than this, so a near miss still shows the region round it. */
export const REVEAL_MIN_DISTANCE = 1.6;

const ORIGIN = new Vector3();
const UNIT_SPHERE = new Sphere(ORIGIN, 1);

/**
 * The point on the unit sphere for a place. It matches the UV layout of three's SphereGeometry, so
 * an equirectangular texture (longitude -180 at its left edge, north at the top) lines up.
 */
export function lonLatToVector({ lon, lat }: LonLat): Vector3 {
  const phi = MathUtils.degToRad(lon + 180);
  const theta = MathUtils.degToRad(90 - lat);
  return new Vector3(-Math.cos(phi) * Math.sin(theta), Math.cos(theta), Math.sin(phi) * Math.sin(theta));
}

/** The place for a direction from the center (any length). */
export function vectorToLonLat(vector: Vector3): LonLat {
  const n = vector.clone().normalize();
  const lat = 90 - MathUtils.radToDeg(Math.acos(MathUtils.clamp(n.y, -1, 1)));
  const lon = wrapLon(MathUtils.radToDeg(Math.atan2(n.z, -n.x)) - 180);
  return { lon, lat };
}

/** Longitude folded into -180 (inclusive) to 180 (exclusive). */
export function wrapLon(lon: number): number {
  return ((((lon + 180) % 360) + 360) % 360) - 180;
}

/** Keeps a view legal: longitude wrapped, latitude off the poles, distance in range. */
export function clampGlobeView(view: GlobeView): GlobeView {
  return {
    lon: wrapLon(view.lon),
    lat: MathUtils.clamp(view.lat, -MAX_VIEW_LAT, MAX_VIEW_LAT),
    distance: MathUtils.clamp(view.distance, MIN_DISTANCE, MAX_DISTANCE),
  };
}

/** A camera for the view, sized to the element. */
export function cameraFor(view: GlobeView, size: Size): PerspectiveCamera {
  const camera = new PerspectiveCamera(FOV, size.width / Math.max(1, size.height), 0.001, 100);
  camera.position.copy(lonLatToVector(view).multiplyScalar(view.distance));
  camera.up.set(0, 1, 0);
  camera.lookAt(ORIGIN);
  camera.updateMatrixWorld();
  camera.updateProjectionMatrix();
  return camera;
}

/** True when a place is on the side of the globe facing the camera (not behind the horizon). */
export function isFacing(view: GlobeView, at: LonLat): boolean {
  return lonLatToVector(at).dot(lonLatToVector(view)) > 1 / view.distance;
}

/** Where a place shows on screen (CSS pixels from the element's top-left), or null when it is round the back. */
export function globeToScreen(view: GlobeView, size: Size, at: LonLat): Point | null {
  if (!isFacing(view, at)) return null;
  const projected = lonLatToVector(at).project(cameraFor(view, size));
  return { x: ((projected.x + 1) / 2) * size.width, y: ((1 - projected.y) / 2) * size.height };
}

/** The place under a screen point, or null when the point is off the globe (in space). */
export function screenToGlobe(view: GlobeView, size: Size, point: Point): LonLat | null {
  const ndc = new Vector2((point.x / size.width) * 2 - 1, -(point.y / size.height) * 2 + 1);
  const raycaster = new Raycaster();
  raycaster.setFromCamera(ndc, cameraFor(view, size));
  const hit = (raycaster.ray as Ray).intersectSphere(UNIT_SPHERE, new Vector3());
  return hit ? vectorToLonLat(hit) : null;
}

/** How many CSS pixels the globe's radius covers on screen. */
export function globeRadiusPx(view: GlobeView, size: Size): number {
  const angularRadius = Math.asin(1 / view.distance);
  return ((size.height / 2) * Math.tan(angularRadius)) / Math.tan(MathUtils.degToRad(FOV / 2));
}

/** The distance at which the whole globe fits the element, with a small margin round it. */
export function wholeGlobeDistance(size: Size, margin = 0.9): number {
  const radiusPx = (Math.min(size.width, size.height) / 2) * margin;
  const k = (radiusPx * Math.tan(MathUtils.degToRad(FOV / 2))) / (size.height / 2);
  return MathUtils.clamp(1 / Math.sin(Math.atan(k)), MIN_DISTANCE, MAX_DISTANCE);
}

/** Where each new place starts: the whole globe in view, Europe and Africa in front. */
export function startGlobeView(size: Size): GlobeView {
  return { ...START_VIEW, distance: wholeGlobeDistance(size) };
}

/**
 * Turns the globe under a drag of dx, dy CSS pixels, so the spot under the finger follows it.
 * Near the surface the globe turns slowly; zoomed out it turns faster.
 */
export function rotateBy(view: GlobeView, dx: number, dy: number, size: Size): GlobeView {
  const surfacePx = globeRadiusPx(view, size) * Math.sqrt(Math.max(0, 1 - 1 / view.distance ** 2));
  const degreesPerPx = MathUtils.radToDeg(1 / Math.max(1, surfacePx)) * (1 - 1 / view.distance) * 1.6;
  return clampGlobeView({
    lon: view.lon - (dx * degreesPerPx) / Math.max(0.2, Math.cos(MathUtils.degToRad(view.lat))),
    lat: view.lat + dy * degreesPerPx,
    distance: view.distance,
  });
}

/** Zooms in by `factor` (above 1 zooms in): the camera's height above the surface shrinks by it. */
export function zoomBy(view: GlobeView, factor: number): GlobeView {
  return clampGlobeView({ ...view, distance: 1 + (view.distance - 1) / factor });
}

/** The point halfway between some places on the globe. */
export function centerOf(points: readonly LonLat[]): LonLat {
  const sum = new Vector3();
  for (const point of points) sum.add(lonLatToVector(point));
  // Places on opposite sides of the world cancel out; fall back to the first one.
  return sum.lengthSq() < 1e-6 ? points[0]! : vectorToLonLat(sum);
}

/**
 * The closest view that shows every point on the front of the globe, at least `padding` CSS pixels
 * inside the edges, and no closer than REVEAL_MIN_DISTANCE.
 */
export function fitGlobe(points: readonly LonLat[], size: Size, padding: number): GlobeView {
  const { lon, lat } = centerOf(points);
  const center = clampGlobeView({ lon, lat, distance: REVEAL_MIN_DISTANCE });
  const fits = (view: GlobeView) =>
    points.every((point) => {
      const at = globeToScreen(view, size, point);
      return (
        at !== null && at.x >= padding && at.x <= size.width - padding && at.y >= padding && at.y <= size.height - padding
      );
    });
  for (let distance = REVEAL_MIN_DISTANCE; distance < MAX_DISTANCE; distance += 0.05) {
    const view = { ...center, distance };
    if (fits(view)) return view;
  }
  return { ...center, distance: MAX_DISTANCE };
}

/** A view part way (t from 0 to 1) from a to b, turning the short way round the globe. */
export function blendGlobeViews(a: GlobeView, b: GlobeView, t: number): GlobeView {
  const from = lonLatToVector(a);
  const to = lonLatToVector(b);
  const angle = from.angleTo(to);
  let direction: Vector3;
  if (angle < 1e-6) {
    direction = from;
  } else {
    // Spherical interpolation between the two directions.
    const sin = Math.sin(angle);
    direction = from
      .clone()
      .multiplyScalar(Math.sin((1 - t) * angle) / sin)
      .add(to.clone().multiplyScalar(Math.sin(t * angle) / sin));
  }
  const { lon, lat } = vectorToLonLat(direction);
  return clampGlobeView({ lon, lat, distance: a.distance + (b.distance - a.distance) * t });
}

/** Points along the great circle from a to b, for drawing the line between her pin and the answer. */
export function greatCirclePoints(a: LonLat, b: LonLat, steps = 48): LonLat[] {
  const from = lonLatToVector(a);
  const to = lonLatToVector(b);
  const angle = from.angleTo(to);
  if (angle < 1e-6) return [a, b];
  const sin = Math.sin(angle);
  return Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps;
    const v = from
      .clone()
      .multiplyScalar(Math.sin((1 - t) * angle) / sin)
      .add(to.clone().multiplyScalar(Math.sin(t * angle) / sin));
    return vectorToLonLat(v);
  });
}

/**
 * Screen paths for a line of places: one polyline per run of points on the front of the globe, so a
 * line that goes round the back is drawn in pieces rather than straight through the Earth.
 */
export function visibleRuns(view: GlobeView, size: Size, points: readonly LonLat[]): Point[][] {
  const runs: Point[][] = [];
  let current: Point[] = [];
  for (const point of points) {
    const at = globeToScreen(view, size, point);
    if (at) {
      current.push(at);
    } else if (current.length) {
      runs.push(current);
      current = [];
    }
  }
  if (current.length) runs.push(current);
  return runs.filter((run) => run.length > 1);
}
