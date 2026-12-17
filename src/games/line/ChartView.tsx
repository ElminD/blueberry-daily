// The chart itself, drawn as SVG with pixel-style lines. Dragging across the shaded part draws her line.
// Her line is dashed with square dots, the real line is solid with round dots, so they differ by more
// than color.
import { useRef, type PointerEvent as ReactPointerEvent } from 'react';
import { domainOf, formatValue, tickText, ticksOf } from './rules';
import type { ChartData } from './puzzles';

const W = 340;
const H = 226;
const LEFT = 50;
const RIGHT = 12;
const TOP = 10;
const BOTTOM = 32;
const PLOT_W = W - LEFT - RIGHT;
const PLOT_H = H - TOP - BOTTOM;

interface ChartViewProps {
  chart: ChartData;
  drawn: readonly (number | null)[];
  /** Show the real line over hers. */
  revealed: boolean;
  /** The hidden point the buttons and arrow keys are working on. */
  selected: number;
  /** A finger went down or moved: the hidden point and the value under it. -1 is a stroke starting on the cut. */
  onStroke?: (hiddenIndex: number, value: number, start: boolean) => void;
  onStrokeEnd?: () => void;
}

export function ChartView({ chart, drawn, revealed, selected, onStroke, onStrokeEnd }: ChartViewProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const active = useRef(false);
  const n = chart.values.length;
  const domain = domainOf(chart);
  const span = domain.hi - domain.lo;
  const x = (i: number) => LEFT + (i / (n - 1)) * PLOT_W;
  const y = (v: number) => TOP + ((domain.hi - v) / span) * PLOT_H;
  const hatchId = `g-line-hatch-${chart.id}`;

  const locate = (event: ReactPointerEvent<SVGSVGElement>) => {
    const box = svgRef.current?.getBoundingClientRect();
    if (!box || box.width === 0) return null;
    const vx = ((event.clientX - box.left) * W) / box.width;
    const vy = ((event.clientY - box.top) * H) / box.height;
    const pos = ((vx - LEFT) / PLOT_W) * (n - 1);
    const value = domain.hi - ((vy - TOP) / PLOT_H) * span;
    return { pos, value };
  };

  const handle = (event: ReactPointerEvent<SVGSVGElement>, start: boolean) => {
    if (revealed || !onStroke) return;
    const at = locate(event);
    if (!at) return;
    // A stroke may start on the last point shown, where the line stops, as well as anywhere to its right.
    if (start && at.pos < chart.shown - 1.5) return;
    if (start) {
      active.current = true;
      try {
        svgRef.current?.setPointerCapture(event.pointerId);
      } catch {
        // Not every test or old browser can capture; the stroke still works while the finger stays on the chart.
      }
    }
    if (!active.current) return;
    const index = Math.round(at.pos) - chart.shown;
    // A finger set down on the cut itself only says where the stroke begins: -1.
    if (start && index < 0) {
      onStroke(-1, at.value, true);
      return;
    }
    onStroke(Math.max(0, Math.min(n - chart.shown - 1, index)), at.value, start);
  };

  const end = () => {
    if (!active.current) return;
    active.current = false;
    onStrokeEnd?.();
  };

  const realShown = chart.values.slice(0, chart.shown).map((v, i) => `${x(i)},${y(v)}`).join(' ');
  const realHidden = chart.values
    .slice(chart.shown - 1)
    .map((v, i) => `${x(chart.shown - 1 + i)},${y(v)}`)
    .join(' ');

  // Hers: runs of drawn points, joined to the last point shown when the first one is drawn.
  const runs: string[] = [];
  let current: string[] = [];
  const lastShown = chart.values[chart.shown - 1];
  drawn.forEach((value, i) => {
    if (value === null) {
      if (current.length > 1) runs.push(current.join(' '));
      current = [];
      return;
    }
    if (current.length === 0 && i === 0) current.push(`${x(chart.shown - 1)},${y(lastShown)}`);
    current.push(`${x(chart.shown + i)},${y(value)}`);
  });
  if (current.length > 1) runs.push(current.join(' '));

  const every = n > 14 ? Math.ceil(n / 6) : n > 8 ? 2 : 1;
  const xLabelIdx: number[] = [];
  for (let i = 0; i < n; i += every) xLabelIdx.push(i);
  if (n - 1 - xLabelIdx[xLabelIdx.length - 1] >= every - 1 && !xLabelIdx.includes(n - 1) && n > 14) xLabelIdx.push(n - 1);

  const summary = `${chart.title}. ${chart.yLabel}. The line is shown from ${chart.labels[0]} to ${chart.labels[chart.shown - 1]}${
    revealed ? `, and the real numbers from ${chart.labels[chart.shown]} to ${chart.labels[n - 1]} are now shown.` : ' and then stops.'
  }`;

  return (
    <svg
      ref={svgRef}
      className={`g-line-svg${revealed ? '' : ' g-line-svg--draw'}`}
      viewBox={`0 0 ${W} ${H}`}
      role="img"
      aria-label={summary}
      onPointerDown={(e) => handle(e, true)}
      onPointerMove={(e) => handle(e, false)}
      onPointerUp={end}
      onPointerCancel={end}
    >
      <defs>
        <pattern id={hatchId} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="6" height="6" className="g-line-hatch-bg" />
          <rect width="2" height="6" className="g-line-hatch-bar" />
        </pattern>
      </defs>
      <rect x={LEFT} y={TOP} width={PLOT_W} height={PLOT_H} className="g-line-plot" />
      {!revealed && (
        <rect x={x(chart.shown - 1)} y={TOP} width={x(n - 1) - x(chart.shown - 1)} height={PLOT_H} fill={`url(#${hatchId})`} />
      )}
      {ticksOf(domain).map((tick) => (
        <g key={tick}>
          <line x1={LEFT} x2={W - RIGHT} y1={y(tick)} y2={y(tick)} className="g-line-grid" />
          <text x={LEFT - 5} y={y(tick) + 4} textAnchor="end" className="g-line-tick">
            {tickText(chart, tick, domain.step)}
          </text>
        </g>
      ))}
      {xLabelIdx.map((i) => (
        <text key={i} x={x(i)} y={H - BOTTOM + 14} textAnchor="middle" className="g-line-tick">
          {chart.labels[i]}
        </text>
      ))}
      <text x={LEFT + PLOT_W / 2} y={H - 3} textAnchor="middle" className="g-line-axis">
        {chart.xLabel}
      </text>
      <line x1={x(chart.shown - 1)} x2={x(chart.shown - 1)} y1={TOP} y2={TOP + PLOT_H} className="g-line-cut" />

      <polyline points={realShown} className="g-line-real" />
      {chart.values.slice(0, chart.shown).map((v, i) => (
        <circle key={i} cx={x(i)} cy={y(v)} r={n > 20 ? 1.8 : 2.6} className="g-line-real-dot" />
      ))}

      {runs.map((points, i) => (
        <polyline key={i} points={points} className="g-line-hers" />
      ))}
      {drawn.map((value, i) =>
        value === null ? null : (
          <rect key={i} x={x(chart.shown + i) - 2.5} y={y(value) - 2.5} width={5} height={5} className="g-line-hers-dot" />
        ),
      )}

      {revealed && (
        <>
          <polyline points={realHidden} className="g-line-real g-line-real--over" />
          {chart.values.slice(chart.shown).map((v, i) => (
            <circle key={i} cx={x(chart.shown + i)} cy={y(v)} r={n > 20 ? 2.2 : 3} className="g-line-real-dot g-line-real-dot--over" />
          ))}
        </>
      )}

      {!revealed && (
        <>
          <text x={(x(chart.shown - 1) + x(n - 1)) / 2} y={TOP + 14} textAnchor="middle" className="g-line-hint">
            Draw here
          </text>
          <rect
            x={x(chart.shown + selected) - 4}
            y={drawn[selected] === null ? TOP + PLOT_H - 6 : y(drawn[selected] as number) - 4}
            width={8}
            height={drawn[selected] === null ? 6 : 8}
            className="g-line-selected"
          />
        </>
      )}
    </svg>
  );
}

export function describePoint(chart: ChartData, hiddenIndex: number, value: number | null): string {
  const label = chart.labels[chart.shown + hiddenIndex];
  return value === null ? `${label}: not drawn yet` : `${label}: ${formatValue(chart, value)}`;
}
