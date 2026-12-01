// The 3D globe for "Where's Blueberry?": NASA's December Blue Marble satellite image on a sphere,
// with faint country borders on a see-through layer just above it and no labels, so it never gives
// an answer away. Drag to spin, pinch, double-tap, scroll or use +/- to zoom, tap to drop the
// paw-print pin. The pin, the blueberry and the line between them are the same pixel-art markers
// as the flat map, drawn over the globe. Fully offline: the images are bundled (8192 wide where the
// phone's graphics chip can take it, 4096 otherwise). Without WebGL it calls onUnsupported and the
// flat map is used.
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import {
  BackSide,
  CanvasTexture,
  Mesh,
  MeshBasicMaterial,
  SRGBColorSpace,
  Scene,
  SphereGeometry,
  Texture,
  WebGLRenderer,
} from 'three';
import earthSharpImageUrl from './data/blue-marble-december-8k.jpg';
import earthImageUrl from './data/blue-marble-december.jpg';
import { BORDER_PATH } from './data/world-map';
import type { LonLat } from './geo';
import { GestureTracker, type GestureEvent } from './gestures';
import {
  blendGlobeViews,
  cameraFor,
  fitGlobe,
  globeToScreen,
  greatCirclePoints,
  rotateBy,
  screenToGlobe,
  startGlobeView,
  visibleRuns,
  zoomBy,
  type GlobeView,
} from './sphere';
import { BlueberryMarker, PawPin } from './markers';
import type { Point, Size } from './projection';
import { REVEAL_PADDING, ZOOM_STEP, type WorldMapProps } from './WorldMap';
import './Globe.css';

const FIT_ANIMATION_MS = 700;
/** Used until the element has been measured (and in tests, where nothing has a size). */
const FALLBACK_SIZE: Size = { width: 360, height: 480 };
/** The border layer's size. A canvas, so it stays inside the iPhone canvas limit (about 16.7 million pixels). */
const BORDERS_WIDTH = 4096;
const BORDERS_HEIGHT = 2048;
/** The sharp satellite image is this wide; phones whose graphics chip cannot take it get the 4096 one. */
const SHARP_IMAGE_WIDTH = 8192;

/** True when this browser can draw the globe. Checked once; jsdom and very old phones say no. */
let webglSupport: boolean | null = null;
export function canUseWebGL(): boolean {
  if (webglSupport !== null) return webglSupport;
  try {
    if (typeof window === 'undefined' || typeof window.WebGLRenderingContext === 'undefined') return (webglSupport = false);
    const canvas = document.createElement('canvas');
    webglSupport = Boolean(canvas.getContext('webgl2') ?? canvas.getContext('webgl'));
  } catch {
    webglSupport = false;
  }
  return webglSupport;
}

/** The country borders, faint white on a see-through sheet, wrapped just above the satellite image. */
function bordersCanvas(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = BORDERS_WIDTH;
  canvas.height = BORDERS_HEIGHT;
  const context = canvas.getContext('2d')!;
  // Border paths are in tenths of a degree, x = (lon + 180) * 10, y = (90 - lat) * 10.
  const borders = new Path2D(BORDER_PATH);
  context.scale(BORDERS_WIDTH / 3600, BORDERS_HEIGHT / 1800);
  context.strokeStyle = 'rgba(255, 255, 255, 0.5)';
  context.lineWidth = 2;
  context.lineJoin = 'round';
  // A few shapes run past the date line, so draw once more shifted a full turn west.
  for (const shift of [0, -3600]) {
    context.save();
    context.translate(shift, 0);
    context.stroke(borders);
    context.restore();
  }
  return canvas;
}

interface GlobeProps extends WorldMapProps {
  /** Called if WebGL cannot start after all, so the parent can show the flat map instead. */
  onUnsupported: () => void;
}

export function Globe({ pin, answer = null, onTap, fitTo, fitKey, label, onUnsupported }: GlobeProps) {
  const frameRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<Size>(FALLBACK_SIZE);
  const [view, setView] = useState<GlobeView>(() => startGlobeView(FALLBACK_SIZE));
  const measured = useRef(false);
  const [loaded, setLoaded] = useState(false);
  /** Width of the satellite image in use (8192 sharp, 4096 otherwise), for checking from outside. */
  const [imageWidth, setImageWidth] = useState(0);
  const sizeRef = useRef(size);
  sizeRef.current = size;
  const viewRef = useRef(view);
  viewRef.current = view;
  const tracker = useRef(new GestureTracker());
  const animation = useRef<number | null>(null);
  /** The points being fitted (the reveal) until she moves the globe herself; kept fitted if it resizes. */
  const fitting = useRef<readonly LonLat[] | null>(null);
  const gl = useRef<{ renderer: WebGLRenderer; scene: Scene } | null>(null);

  const stopAnimation = () => {
    if (animation.current !== null) cancelAnimationFrame(animation.current);
    animation.current = null;
  };
  const takeOver = () => {
    stopAnimation();
    fitting.current = null;
  };
  const fitTarget = (points: readonly LonLat[]) => fitGlobe(points, sizeRef.current, REVEAL_PADDING);

  const draw = useCallback(() => {
    const current = gl.current;
    if (!current) return;
    current.renderer.render(current.scene, cameraFor(viewRef.current, sizeRef.current));
  }, []);

  // Start WebGL, build the globe and load the satellite image. Each start gets its own canvas, so
  // giving the context back on cleanup can never leave a dead canvas for the next start.
  useEffect(() => {
    const host = frameRef.current;
    if (!host) return;
    const canvas = document.createElement('canvas');
    canvas.className = 'globe__canvas';
    canvas.setAttribute('aria-hidden', 'true');
    host.prepend(canvas);
    let renderer: WebGLRenderer;
    try {
      renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
    } catch {
      canvas.remove();
      onUnsupported();
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(sizeRef.current.width, sizeRef.current.height, false);
    const scene = new Scene();
    const geometry = new SphereGeometry(1, 256, 128);
    // A deep ocean blue until the image arrives.
    const material = new MeshBasicMaterial({ color: '#1c3f73' });
    scene.add(new Mesh(geometry, material));
    // The borders float a hair above the surface, so the satellite image itself is never redrawn.
    const bordersGeometry = new SphereGeometry(1.0008, 128, 64);
    const bordersTexture = new CanvasTexture(bordersCanvas());
    bordersTexture.colorSpace = SRGBColorSpace;
    bordersTexture.anisotropy = renderer.capabilities.getMaxAnisotropy();
    const bordersMaterial = new MeshBasicMaterial({ map: bordersTexture, transparent: true, depthWrite: false });
    const bordersMesh = new Mesh(bordersGeometry, bordersMaterial);
    bordersMesh.visible = false;
    scene.add(bordersMesh);
    // A thin glow of atmosphere round the edge.
    const haloGeometry = new SphereGeometry(1.035, 64, 48);
    const haloMaterial = new MeshBasicMaterial({ color: '#9fd0ff', transparent: true, opacity: 0.22, side: BackSide });
    scene.add(new Mesh(haloGeometry, haloMaterial));
    gl.current = { renderer, scene };

    let texture: Texture | null = null;
    let cancelled = false;
    const image = new Image();
    image.decoding = 'async';
    const sharp = renderer.capabilities.maxTextureSize >= SHARP_IMAGE_WIDTH;
    image.onerror = () => {
      // The sharp image did not load or decode: fall back to the smaller one, once.
      if (cancelled || image.src.endsWith(earthImageUrl)) return;
      image.src = earthImageUrl;
    };
    image.onload = () => {
      if (cancelled) return;
      texture = new Texture(image);
      texture.needsUpdate = true;
      texture.colorSpace = SRGBColorSpace;
      texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
      material.map = texture;
      material.color.set('#ffffff');
      material.needsUpdate = true;
      bordersMesh.visible = true;
      setImageWidth(image.naturalWidth);
      setLoaded(true);
      draw();
    };
    image.src = sharp ? earthSharpImageUrl : earthImageUrl;
    draw();

    return () => {
      cancelled = true;
      image.onload = null;
      image.onerror = null;
      gl.current = null;
      texture?.dispose();
      geometry.dispose();
      material.dispose();
      bordersGeometry.dispose();
      bordersTexture.dispose();
      bordersMaterial.dispose();
      haloGeometry.dispose();
      haloMaterial.dispose();
      renderer.dispose();
      // Each place gets a fresh globe; give the WebGL context back so they never pile up.
      renderer.forceContextLoss();
      canvas.remove();
    };
    // onUnsupported only matters on the first try.
  }, [draw]);

  // Measure the element; keep the reveal fitted when it resizes (the footer grows on the reveal).
  useLayoutEffect(() => {
    const element = frameRef.current;
    if (!element) return;
    const update = () => {
      const rect = element.getBoundingClientRect();
      if (rect.width < 1 || rect.height < 1) return;
      const next = { width: rect.width, height: rect.height };
      sizeRef.current = next;
      setSize(next);
      gl.current?.renderer.setSize(next.width, next.height, false);
      const points = fitting.current;
      if (points && animation.current === null) setView(fitTarget(points));
      else if (!measured.current) setView(startGlobeView(next));
      measured.current = true;
      draw();
    };
    update();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, [draw]);

  // Redraw whenever the view changes.
  useLayoutEffect(draw, [view, draw]);

  // Fit the requested points (the reveal), with a glide round the globe.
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
      const eased = t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
      setView(blendGlobeViews(from, fitTarget(fitTo), eased));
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
          const at = screenToGlobe(viewRef.current, sizeRef.current, event.point);
          if (onTap && at) onTap(at);
        } else if (event.kind === 'double-tap') {
          setView((current) => zoomBy(current, ZOOM_STEP));
        } else if (event.kind === 'pan') {
          setView((current) => rotateBy(current, event.dx, event.dy, sizeRef.current));
        } else {
          setView((current) => zoomBy(rotateBy(current, event.dx, event.dy, sizeRef.current), event.factor));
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

  // Scroll-wheel zoom on a computer, and no Safari page pinch-zoom over the globe.
  useEffect(() => {
    const element = frameRef.current;
    if (!element) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      takeOver();
      const factor = Math.exp(-event.deltaY * (event.ctrlKey ? 0.01 : 0.0025));
      setView((current) => zoomBy(current, factor));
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
    setView((current) => zoomBy(current, factor));
  };

  const pinAt = pin ? globeToScreen(view, size, pin) : null;
  const answerAt = answer ? globeToScreen(view, size, answer) : null;
  const line = pin && answer ? visibleRuns(view, size, greatCirclePoints(pin, answer)) : [];

  return (
    <div className="world-map globe">
      <div
        ref={frameRef}
        className="world-map__surface globe__surface"
        role="application"
        aria-label={label}
        aria-busy={!loaded}
        data-distance={view.distance.toFixed(3)}
        data-image-width={imageWidth}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerCancel}
      >
        <svg className="world-map__svg" width={size.width} height={size.height} aria-hidden>
          {line.map((run, index) => (
            <polyline
              key={index}
              className="world-map__line globe__line"
              points={run.map((point) => `${point.x},${point.y}`).join(' ')}
            />
          ))}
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
