// The world map: drag to pan, pinch or double-tap (or the +/- buttons) to zoom,
// tap to drop the paw-print pin. No labels of any kind, so it never gives an
// answer away. Fully offline: the shapes are bundled (src/map/data/world-map.ts).
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { BORDER_PATH, LAND_PATH } from './data/world-map';
import type { LonLat } from './geo';
import { GestureTracker, type GestureEvent } from './gestures';
import {
  MAP_BOUNDS,
  blendViews,
  clampView,
  fitView,
  initialView,
  isOnMap,
  lonLatToScreen,
  panBy,
  screenToLonLat,
  zoomAt,
  type Point,
  type Size,
  type View,
} from './projection';
import { BlueberryMarker, PawPin } from './markers';
import './WorldMap.css';

/** Zoom step for the buttons and a double tap. */
export const ZOOM_STEP = 2;
/** The reveal zooms in no further than this (px per degree), so a near miss still shows some of the world. */
export const REVEAL_MAX_SCALE = 14;
/** Room (px) kept around the pin and the answer when the reveal fits them on screen. */
export const REVEAL_PADDING = 56;
const FIT_ANIMATION_MS = 450;
/** Used until the element has been measured (and in tests, where nothing has a size). */
const FALLBACK_SIZE: Size = { width: 360, height: 480 };

export interface WorldMapProps {
  /** Her pin, if dropped. */
  pin: LonLat | null;
  /** The real location, shown on the reveal. */
  answer?: LonLat | null;
  /** Called with the spot under a tap. Leave out to make taps do nothing (e.g. during the reveal). */
  onTap?: (at: LonLat) => void;
  /** Points to fit on screen, animated, whenever `fitKey` changes. */
  fitTo?: readonly LonLat[];
  fitKey?: string | number;
  /** Accessible name of the map. */
  label: string;
}

export function WorldMap({ pin, answer = null, onTap, fitTo, fitKey, label }: WorldMapProps) {
  const frameRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<Size>(FALLBACK_SIZE);
  const [view, setView] = useState<View>(() => initialView(FALLBACK_SIZE));
  const sizeRef = useRef(size);
  sizeRef.current = size;
  const viewRef = useRef(view);
  viewRef.current = view;
  const tracker = useRef(new GestureTracker());
  const animation = useRef<number | null>(null);
  const measured = useRef(false);
  /** The points being fitted (the reveal) until she moves the map herself; kept fitted if the map resizes. */
  const fitting = useRef<readonly LonLat[] | null>(null);

  const stopAnimation = () => {
    if (animation.current !== null) cancelAnimationFrame(animation.current);
    animation.current = null;
  };
  /** She is moving the map: stop any glide and stop keeping the reveal fitted. */
  const takeOver = () => {
    stopAnimation();
    fitting.current = null;
  };
  const fitTarget = (points: readonly LonLat[]) => fitView(points, sizeRef.current, REVEAL_PADDING, REVEAL_MAX_SCALE);

  // Measure the element and keep the view legal when its size changes (rotation, toolbar).
  useLayoutEffect(() => {
    const element = frameRef.current;
    if (!element) return;
    const update = () => {
      const rect = element.getBoundingClientRect();
      if (rect.width < 1 || rect.height < 1) return;
      const next = { width: rect.width, height: rect.height };
      sizeRef.current = next;
      setSize(next);
      // The footer changes height on the reveal, so a fit in progress is redone for the new size.
      const points = fitting.current;
      if (points && animation.current === null) setView(fitTarget(points));
      else setView((current) => (measured.current ? clampView(current, next) : initialView(next)));
      measured.current = true;
    };
    update();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  // Fit the requested points (the reveal), with a short glide.
  useEffect(() => {
    if (fitKey === undefined || !fitTo || fitTo.length === 0) return;
    fitting.current = fitTo;
    stopAnimation();
    const reduce = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce || typeof requestAnimationFrame === 'undefined') {
      setView(fitTarget(fitTo));
      return;
    }
    const from = viewRef.current;
    const startTime = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - startTime) / FIT_ANIMATION_MS);
      const eased = 1 - (1 - t) ** 3;
      // The target is worked out each frame, so a resize during the glide is taken into account.
      setView(blendViews(from, fitTarget(fitTo), eased));
      animation.current = t < 1 ? requestAnimationFrame(step) : null;
    };
    animation.current = requestAnimationFrame(step);
    return stopAnimation;
    // fitTo is read only when the key changes, on purpose.
  }, [fitKey]);

  const apply = useCallback(
    (events: GestureEvent[]) => {
      for (const event of events) {
        if (event.kind === 'tap') {
          const current = viewRef.current;
          if (onTap && isOnMap(current, event.point)) onTap(screenToLonLat(current, event.point));
        } else if (event.kind === 'double-tap') {
          setView((current) => zoomAt(current, event.point, ZOOM_STEP, sizeRef.current));
        } else if (event.kind === 'pan') {
          setView((current) => panBy(current, event.dx, event.dy, sizeRef.current));
        } else {
          setView((current) =>
            zoomAt(panBy(current, event.dx, event.dy, sizeRef.current), event.focus, event.factor, sizeRef.current),
          );
        }
      }
    },
    [onTap],
  );

  const local = (event: { clientX: number; clientY: number }): Point => {
    const rect = frameRef.current!.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  };

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    takeOver();
    event.currentTarget.setPointerCapture?.(event.pointerId);
    apply(tracker.current.down(event.pointerId, local(event)));
  };
  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!tracker.current.active) return;
    apply(tracker.current.move(event.pointerId, local(event)));
  };
  const onPointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    apply(tracker.current.up(event.pointerId, local(event), event.timeStamp));
  };
  const onPointerCancel = (event: ReactPointerEvent<HTMLDivElement>) => {
    tracker.current.cancel(event.pointerId);
  };

  // Mouse wheel / trackpad zoom (desktop), and stopping Safari's own page pinch-zoom over the map.
  // Both need non-passive native listeners.
  useEffect(() => {
    const element = frameRef.current;
    if (!element) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      takeOver();
      const rect = element.getBoundingClientRect();
      const focus = { x: event.clientX - rect.left, y: event.clientY - rect.top };
      const factor = Math.exp(-event.deltaY * (event.ctrlKey ? 0.01 : 0.0025));
      setView((current) => zoomAt(current, focus, factor, sizeRef.current));
    };
    const block = (event: Event) => event.preventDefault();
    element.addEventListener('wheel', onWheel, { passive: false });
    element.addEventListener('gesturestart', block);
    element.addEventListener('gesturechange', block);
    element.addEventListener('touchmove', block, { passive: false });
    return () => {
      element.removeEventListener('wheel', onWheel);
      element.removeEventListener('gesturestart', block);
      element.removeEventListener('gesturechange', block);
      element.removeEventListener('touchmove', block);
    };
  }, []);

  const zoomButton = (factor: number) => () => {
    takeOver();
    setView((current) => zoomAt(current, { x: sizeRef.current.width / 2, y: sizeRef.current.height / 2 }, factor, sizeRef.current));
  };

  const land = useMemo(
    () => (
      <g transform="scale(0.1)" clipPath="url(#world-map-clip)">
        <path className="world-map__land" d={LAND_PATH} fillRule="evenodd" vectorEffect="non-scaling-stroke" />
        <path className="world-map__borders" d={BORDER_PATH} vectorEffect="non-scaling-stroke" />
      </g>
    ),
    [],
  );

  const pinAt = pin ? lonLatToScreen(view, pin) : null;
  const answerAt = answer ? lonLatToScreen(view, answer) : null;
  const { minX, minY, maxX, maxY } = MAP_BOUNDS;

  return (
    <div className="world-map">
      <div
        ref={frameRef}
        className="world-map__surface"
        role="application"
        aria-label={label}
        data-scale={view.scale.toFixed(3)}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerCancel}
      >
        <svg className="world-map__svg" width={size.width} height={size.height} aria-hidden>
          <defs>
            {/* In the land's own units (tenths of a degree): a few shapes run past the date line. */}
            <clipPath id="world-map-clip">
              <rect x={minX * 10} y={minY * 10} width={(maxX - minX) * 10} height={(maxY - minY) * 10} />
            </clipPath>
          </defs>
          <g transform={`translate(${view.offsetX} ${view.offsetY}) scale(${view.scale})`}>
            <rect className="world-map__ocean" x={minX} y={minY} width={maxX - minX} height={maxY - minY} />
            {land}
          </g>
          {pinAt && answerAt && (
            <line className="world-map__line" x1={pinAt.x} y1={pinAt.y} x2={answerAt.x} y2={answerAt.y} />
          )}
          {answerAt && <BlueberryMarker at={answerAt} />}
          {pinAt && <PawPin at={pinAt} />}
        </svg>
      </div>
      <div className="world-map__zoom">
        <button type="button" className="world-map__zoom-button" aria-label="Zoom in" onClick={zoomButton(ZOOM_STEP)}>
          +
        </button>
        <button type="button" className="world-map__zoom-button" aria-label="Zoom out" onClick={zoomButton(1 / ZOOM_STEP)}>
          −
        </button>
      </div>
    </div>
  );
}
