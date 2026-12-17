// Round 2: a toy mouse flies in an arc and goes behind the couch. She marks where it lands on the floor.
import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { Button } from '../../ui';
import { ROOM, arcPoint } from './puzzle';
import { Adjuster, Couch, READY_MS, ToyMouse, useElapsed, type RoundProps } from './shared';

export const AIM_FLIGHT_MS = 1900;
const X_MIN = 10;
const X_MAX = 100;
const START_X = 78;

export function AimRound({ puzzle, step, watch, answer, reduced, onSubmit }: RoundProps) {
  const aim = puzzle.aim;
  const [x, setX] = useState(START_X);
  const [u, setU] = useState(0);
  const [flying, setFlying] = useState(false);
  const [flown, setFlown] = useState(false);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const dragging = useRef(false);

  // With Reduce Motion the still dots need no countdown; otherwise the mouse waits on its mat for a moment.
  const begun = useElapsed(step === 'shown' && watch && !reduced, READY_MS);
  const waiting = step === 'shown' && watch && !reduced && !begun;
  const startFlight = step === 'shown' && watch && !reduced && begun;
  useEffect(() => {
    if (!startFlight) return;
    let frame = 0;
    const t0 = performance.now();
    setFlying(true);
    const tick = (now: number) => {
      const k = Math.min(1, (now - t0) / AIM_FLIGHT_MS);
      setU(k);
      if (k < 1) frame = requestAnimationFrame(tick);
      else {
        setFlying(false);
        setFlown(true);
      }
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [startFlight]);

  const reveal = step === 'reveal';
  const answering = step === 'shown' && !waiting && !flying && (!startFlight || flown);
  const resting = step === 'ready' || waiting;
  const showDots = reduced && step === 'shown' && watch;

  // Still dots for the part of the arc she can see (everything left of the couch), or the whole arc in the reveal.
  const dots: { x: number; y: number }[] = [];
  if (showDots || reveal) {
    for (let i = 0; i <= 40; i++) {
      const p = arcPoint(aim, i / 40);
      if (reveal || p.x < aim.couchX) dots.push(p);
    }
  }

  const setFromPointer = useCallback((e: ReactPointerEvent<SVGSVGElement>) => {
    const svg = svgRef.current;
    if (!svg) return;
    const r = svg.getBoundingClientRect();
    if (r.width <= 0) return;
    const v = ((e.clientX - r.left) / r.width) * ROOM.w;
    setX(Math.round(Math.max(X_MIN, Math.min(X_MAX, v)) * 2) / 2);
  }, []);

  const mouse = flying ? arcPoint(aim, u) : null;
  const marker = reveal && answer ? answer[0] : x;
  const showMarker = answering || reveal;

  let say = '';
  if (step === 'ready') say = 'This toy mouse will fly behind the couch. Watch, then mark where it lands.';
  else if (waiting) say = 'Get ready...';
  else if (flying) say = 'Watch it go!';
  else if (step === 'shown')
    say = showDots
      ? 'Here is its path so far. Where does it land on the floor?'
      : watch
        ? 'Tap the floor where it landed.'
        : 'You looked away. Make your best guess.';

  return (
    <>
      <svg
        ref={svgRef}
        className={answering ? 'g-senses-field g-senses-field--aim g-senses-field--drag' : 'g-senses-field g-senses-field--aim'}
        viewBox={`0 0 ${ROOM.w} ${ROOM.h}`}
        role="img"
        aria-label="A living room with a couch on the right and a floor in front of it"
        onPointerDown={(e) => {
          if (!answering) return;
          dragging.current = true;
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {
            // Not every browser lets a test pointer be captured.
          }
          setFromPointer(e);
        }}
        onPointerMove={(e) => {
          if (dragging.current) setFromPointer(e);
        }}
        onPointerUp={() => {
          dragging.current = false;
        }}
        onPointerCancel={() => {
          dragging.current = false;
        }}
      >
        <rect x={0} y={0} width={ROOM.w} height={aim.groundY + 2} fill="#e9f3fd" />
        <rect x={0} y={aim.groundY + 2} width={ROOM.w} height={ROOM.h - aim.groundY - 2} fill="#d9a86c" />
        <rect x={0} y={aim.groundY + 2} width={ROOM.w} height={1} fill="#1f2f4f" />
        <rect x={2} y={aim.groundY - 1} width={9} height={3} fill="#7a4f2a" stroke="#1f2f4f" strokeWidth={0.8} />
        {dots.map((p, i) => (
          <rect key={i} x={p.x - 0.7} y={p.y - 0.7} width={1.4} height={1.4} fill="#c2476b" />
        ))}
        {mouse && <ToyMouse x={mouse.x} y={mouse.y} />}
        {resting && <ToyMouse x={aim.launchX} y={aim.groundY} />}
        {reveal && <ToyMouse x={aim.landingX} y={aim.groundY - 1} />}
        <g opacity={reveal ? 0.4 : 1}>
          <Couch x={aim.couchX} groundY={aim.groundY} />
        </g>
        {showMarker && (
          <g shapeRendering="crispEdges">
            <line x1={marker} x2={marker} y1={reveal ? 40 : 30} y2={ROOM.h - 6} stroke="#c2476b" strokeWidth={0.8} strokeDasharray="2 2" />
            <path d={`M${marker} ${ROOM.h - 8} l3 3 l-3 3 l-3 -3 z`} fill="#c2476b" stroke="#1f2f4f" strokeWidth={0.8} />
          </g>
        )}
        {reveal && (
          <rect
            x={aim.landingX - 2.2}
            y={ROOM.h - 5}
            width={4.4}
            height={4.4}
            fill="#9fd89a"
            stroke="#1f2f4f"
            strokeWidth={0.9}
            shapeRendering="crispEdges"
          />
        )}
      </svg>
      {!reveal && (
        <p className="g-senses-say" role="status" aria-live="polite">
          {say}
        </p>
      )}
      {reveal && (
        <p className="g-senses-key">
          Rose diamond: you. Green square: where it landed.
        </p>
      )}
      {answering && (
        <div className="g-senses-controls">
          <Adjuster
            label="Where it lands, left to right"
            min={X_MIN}
            max={X_MAX}
            step={0.5}
            nudge={1}
            value={x}
            onChange={setX}
            readout={<span className="g-senses-hint">Tap the floor, or slide</span>}
            lessLabel="Move marker left"
            moreLabel="Move marker right"
            valueText={`${Math.round(x)} out of 100 across the room`}
          />
          <Button block onClick={() => onSubmit([x])}>
            Lock it in
          </Button>
        </div>
      )}
    </>
  );
}
