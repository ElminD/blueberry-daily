// Round 5: cut an odd-shaped cracker into two equal areas by sliding a line.
import { useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { Button } from '../../ui';
import { clipPolygon, extentOf, normalOf, offsetAt, type Pt } from './puzzle';
import { truthT } from './rules';
import { Adjuster, type RoundProps } from './shared';

const STEPS = 200;
// The cracker reaches 46 from its middle; a little more keeps its outline inside the frame.
const VIEW = 49;

function points(poly: readonly Pt[]): string {
  return poly.map((p) => `${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(' ');
}

export function HalveRound({ puzzle, step, answer, onSubmit }: RoundProps) {
  const { halve } = puzzle;
  const n = normalOf(halve);
  const [pos, setPos] = useState(Math.round(halve.start * STEPS));
  const svgRef = useRef<SVGSVGElement | null>(null);
  const dragging = useRef(false);
  const reveal = step === 'reveal';
  const answering = step === 'shown';

  const t = reveal && answer ? answer[0] : pos / STEPS;
  const c = offsetAt(halve, t);
  const low = clipPolygon(halve.polygon, n.x, n.y, c, true);
  const high = clipPolygon(halve.polygon, n.x, n.y, c, false);
  const show = step !== 'ready';

  // The line, trimmed to the picture so it never runs past the edge.
  const lineAt = (offset: number) => {
    const px = n.x * offset;
    const py = n.y * offset;
    const dx = -n.y;
    const dy = n.x;
    let lo = -200;
    let hi = 200;
    for (const [p, d] of [[px, dx], [py, dy]] as const) {
      if (Math.abs(d) < 1e-9) continue;
      const a = (-VIEW - p) / d;
      const b = (VIEW - p) / d;
      lo = Math.max(lo, Math.min(a, b));
      hi = Math.min(hi, Math.max(a, b));
    }
    return { x1: px + dx * lo, y1: py + dy * lo, x2: px + dx * hi, y2: py + dy * hi };
  };
  const mine = lineAt(c);
  const real = lineAt(offsetAt(halve, truthT(puzzle)));

  const setFromPointer = (e: ReactPointerEvent<SVGSVGElement>) => {
    const svg = svgRef.current;
    if (!svg) return;
    const r = svg.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) return;
    const px = -VIEW + ((e.clientX - r.left) / r.width) * VIEW * 2;
    const py = -VIEW + ((e.clientY - r.top) / r.height) * VIEW * 2;
    const { min, max } = extentOf(halve);
    const v = (n.x * px + n.y * py - min) / (max - min);
    setPos(Math.round(Math.max(0, Math.min(1, v)) * STEPS));
  };

  let say = '';
  if (step === 'ready') say = 'Slide the line to cut the cracker into two equal halves, by area.';
  else if (step === 'shown') say = 'Equal amounts of cracker on each side.';

  return (
    <>
      <svg
        ref={svgRef}
        className={answering ? 'g-senses-field g-senses-field--halve g-senses-field--drag' : 'g-senses-field g-senses-field--halve'}
        viewBox={`${-VIEW} ${-VIEW} ${VIEW * 2} ${VIEW * 2}`}
        role="img"
        aria-label="An odd-shaped cracker with a cutting line across it"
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
        <rect x={-VIEW} y={-VIEW} width={VIEW * 2} height={VIEW * 2} fill="#e9f3fd" />
        {show ? (
          <>
            <polygon points={points(low)} fill="#f0cf8c" stroke="#1f2f4f" strokeWidth={1.3} strokeLinejoin="miter" />
            <polygon points={points(high)} fill="#e2b668" stroke="#1f2f4f" strokeWidth={1.3} strokeLinejoin="miter" />
          </>
        ) : (
          <polygon points={points(halve.polygon)} fill="#f0cf8c" stroke="#1f2f4f" strokeWidth={1.3} strokeLinejoin="miter" />
        )}
        {halve.polygon.length > 0 && [0.3, 0.55, 0.8].map((k, i) => (
          <rect
            key={i}
            x={halve.polygon[(i * 3) % halve.polygon.length].x * k - 1}
            y={halve.polygon[(i * 3) % halve.polygon.length].y * k - 1}
            width={2}
            height={2}
            fill="#a8803f"
          />
        ))}
        {show && (
          <line {...mine} stroke="#c2476b" strokeWidth={1.8} shapeRendering="crispEdges" />
        )}
        {reveal && (
          <line {...real} stroke="#2f6e3c" strokeWidth={1.6} strokeDasharray="3 2.4" shapeRendering="crispEdges" />
        )}
      </svg>
      {!reveal && (
        <p className="g-senses-say" role="status" aria-live="polite">
          {say}
        </p>
      )}
      {reveal && <p className="g-senses-key">Rose line: your cut. Dashed green line: the fair cut.</p>}
      {answering && (
        <div className="g-senses-controls">
          <Adjuster
            label="Where the line cuts"
            min={0}
            max={STEPS}
            value={pos}
            onChange={setPos}
            readout={<span className="g-senses-hint">Drag the cracker, or slide</span>}
            lessLabel="Move the line back"
            moreLabel="Move the line forward"
            valueText="Cutting line position"
          />
          <Button block onClick={() => onSubmit([pos / STEPS])}>
            Cut here
          </Button>
        </div>
      )}
    </>
  );
}
