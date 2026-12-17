// Round 3: a tail shows at some angle for a moment. She sets a second tail to match it from memory.
import { useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { Button } from '../../ui';
import { Adjuster, READY_MS, useElapsed, type RoundProps } from './shared';

export const ANGLE_SHOW_MS = 2500;
const W = 100;
const H = 80;
const BASE = { x: 50, y: 72 };
const LENGTH = 46;

function tip(degrees: number): { x: number; y: number } {
  const r = (degrees * Math.PI) / 180;
  return { x: BASE.x + Math.cos(r) * LENGTH, y: BASE.y - Math.sin(r) * LENGTH };
}

function Tail({ degrees }: { degrees: number }) {
  const t = tip(degrees);
  return (
    <g shapeRendering="crispEdges">
      <line x1={BASE.x} y1={BASE.y} x2={t.x} y2={t.y} stroke="#1f2f4f" strokeWidth={9} strokeLinecap="round" />
      <line x1={BASE.x} y1={BASE.y} x2={t.x} y2={t.y} stroke="#e0a458" strokeWidth={6.4} strokeLinecap="round" />
      <line x1={BASE.x} y1={BASE.y} x2={t.x} y2={t.y} stroke="#8a5a2b" strokeWidth={6.4} strokeDasharray="2.5 5" />
    </g>
  );
}

function Cat() {
  return (
    <g shapeRendering="crispEdges">
      <rect x={36} y={66} width={28} height={14} fill="#e0a458" stroke="#1f2f4f" strokeWidth={1.2} />
      <rect x={38} y={74} width={9} height={6} fill="#c98a4b" stroke="#1f2f4f" strokeWidth={1} />
      <rect x={53} y={74} width={9} height={6} fill="#c98a4b" stroke="#1f2f4f" strokeWidth={1} />
    </g>
  );
}

export function AngleRound({ puzzle, step, watch, answer, onSubmit }: RoundProps) {
  const truth = puzzle.angle.degrees;
  const [degrees, setDegrees] = useState(90);
  const live = step === 'shown' && watch;
  const begun = useElapsed(live, READY_MS);
  const looked = useElapsed(live && begun, ANGLE_SHOW_MS);
  const waiting = live && !begun;
  const showing = live && begun && !looked;
  const answering = step === 'shown' && !showing && !waiting;
  const reveal = step === 'reveal';
  const svgRef = useRef<SVGSVGElement | null>(null);
  const dragging = useRef(false);

  const setFromPointer = (e: ReactPointerEvent<SVGSVGElement>) => {
    const svg = svgRef.current;
    if (!svg) return;
    const r = svg.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) return;
    const px = ((e.clientX - r.left) / r.width) * W;
    const py = ((e.clientY - r.top) / r.height) * H;
    let a = (Math.atan2(BASE.y - py, px - BASE.x) * 180) / Math.PI;
    if (a < 0) a = px >= BASE.x ? 0 : 180;
    setDegrees(Math.round(Math.max(0, Math.min(180, a)) * 2) / 2);
  };

  let say = '';
  if (step === 'ready') say = 'A tail shows up for a moment. Remember its angle.';
  else if (waiting) say = 'Get ready...';
  else if (showing) say = 'Look at the tail!';
  else if (step === 'shown') say = watch ? 'Now set your tail to match.' : 'You looked away. Make your best guess.';

  const mine = reveal && answer ? answer[0] : degrees;
  const t = tip(truth);

  return (
    <>
      <svg
        ref={svgRef}
        className={answering ? 'g-senses-field g-senses-field--angle g-senses-field--drag' : 'g-senses-field g-senses-field--angle'}
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={showing ? `A tail at ${Math.round(truth)} degrees` : 'A cat seen from behind with a tail'}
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
        <rect x={0} y={0} width={W} height={H} fill="#e9f3fd" />
        <rect x={0} y={78} width={W} height={2} fill="#d9a86c" />
        {showing && <Tail degrees={truth} />}
        {(answering || reveal) && <Tail degrees={mine} />}
        {reveal && (
          <g shapeRendering="crispEdges">
            <line x1={BASE.x} y1={BASE.y} x2={t.x} y2={t.y} stroke="#2f6e3c" strokeWidth={1.6} strokeDasharray="3 2.5" />
            <circle cx={t.x} cy={t.y} r={3.2} fill="none" stroke="#2f6e3c" strokeWidth={1.6} />
          </g>
        )}
        <Cat />
        {!showing && !answering && !reveal && (
          <text x={50} y={36} textAnchor="middle" fontSize={14} fill="#4a6187" fontFamily="inherit">
            Ready?
          </text>
        )}
      </svg>
      {!reveal && (
        <p className="g-senses-say" role="status" aria-live="polite">
          {say}
        </p>
      )}
      {reveal && <p className="g-senses-key">Solid tail: yours. Dashed green line: the real one.</p>}
      {answering && (
        <div className="g-senses-controls">
          <Adjuster
            label="Tail angle"
            min={0}
            max={180}
            step={0.5}
            nudge={1}
            value={degrees}
            onChange={setDegrees}
            readout={<span className="g-senses-hint">Drag the field, or slide</span>}
            lessLabel="Turn the tail right"
            moreLabel="Turn the tail left"
            valueText={`${Math.round(degrees)} degrees`}
          />
          <Button block onClick={() => onSubmit([degrees])}>
            Lock it in
          </Button>
        </div>
      )}
    </>
  );
}
