// Pieces the five rounds share.
import { useEffect, useState, type ReactNode } from 'react';
import type { Puzzle } from './puzzle';
import type { Step } from './rules';

export interface RoundProps {
  puzzle: Puzzle;
  step: Step;
  /** True only when the round was started on this screen, so it may show its moving or timed part. After a reload it is false. */
  watch: boolean;
  /** Her answer, once the round is in the reveal step. */
  answer: readonly number[] | null;
  reduced: boolean;
  onSubmit(answer: number[]): void;
}

export function prefersReducedMotion(): boolean {
  try {
    return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  } catch {
    return false;
  }
}

/** After Start, a short "Get ready" before anything timed is shown, so her eyes can move from the button to the field. */
export const READY_MS = 800;

/** True once `ms` have passed since `active` became true. */
export function useElapsed(active: boolean, ms: number): boolean {
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (!active) return;
    const timer = window.setTimeout(() => setDone(true), ms);
    return () => window.clearTimeout(timer);
  }, [active, ms]);
  return done;
}

interface AdjusterProps {
  label: string;
  min: number;
  max: number;
  step?: number;
  value: number;
  /** What a small step is, in the slider's own units. */
  nudge?: number;
  onChange(value: number): void;
  readout: ReactNode;
  lessLabel: string;
  moreLabel: string;
  valueText?: string;
}

/** A slider with a step button on each side, so there is always a plain tap way to set a value. */
export function Adjuster({
  label,
  min,
  max,
  step = 1,
  value,
  nudge = step,
  onChange,
  readout,
  lessLabel,
  moreLabel,
  valueText,
}: AdjusterProps) {
  const clamp = (v: number) => Math.max(min, Math.min(max, v));
  return (
    <div className="g-senses-adjuster">
      <div className="g-senses-readout" aria-hidden>
        {readout}
      </div>
      <div className="g-senses-adjuster__row">
        <button
          type="button"
          className="g-senses-step"
          aria-label={lessLabel}
          onClick={() => onChange(clamp(value - nudge))}
          disabled={value <= min}
        >
          -
        </button>
        <input
          type="range"
          className="g-senses-slider"
          aria-label={label}
          aria-valuetext={valueText}
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(clamp(Number(e.target.value)))}
        />
        <button
          type="button"
          className="g-senses-step"
          aria-label={moreLabel}
          onClick={() => onChange(clamp(value + nudge))}
          disabled={value >= max}
        >
          +
        </button>
      </div>
    </div>
  );
}

/** A pixel-art couch for the aim round, in a 100 by 70 room. */
export function Couch({ x, groundY }: { x: number; groundY: number }) {
  const w = 100 - x;
  const top = 24;
  const bottom = groundY + 2;
  return (
    <g shapeRendering="crispEdges">
      <rect x={x} y={top} width={w} height={bottom - top} fill="#5a7fb8" stroke="#1f2f4f" strokeWidth={1} />
      <rect x={x + 2} y={top + 2} width={w - 4} height={14} fill="#7fa0d3" />
      <rect x={x + 2} y={top + 20} width={(w - 6) / 2} height={12} fill="#7fa0d3" />
      <rect x={x + 4 + (w - 6) / 2} y={top + 20} width={(w - 6) / 2} height={12} fill="#7fa0d3" />
      <rect x={x} y={top + 14} width={5} height={bottom - top - 14} fill="#46689d" stroke="#1f2f4f" strokeWidth={1} />
      <rect x={x + 3} y={bottom} width={3} height={2} fill="#1f2f4f" />
      <rect x={96} y={bottom} width={3} height={2} fill="#1f2f4f" />
    </g>
  );
}

/** A small toy mouse, nose to the right. (x, y) is the middle of its belly. */
export function ToyMouse({ x, y }: { x: number; y: number }) {
  return (
    <g shapeRendering="crispEdges" transform={`translate(${x - 4} ${y - 5})`}>
      <rect x={-3} y={4} width={3} height={1} fill="#8a7a74" />
      <rect x={0} y={2} width={7} height={5} fill="#c8c0bd" stroke="#1f2f4f" strokeWidth={0.8} />
      <rect x={6} y={3} width={3} height={3} fill="#c8c0bd" stroke="#1f2f4f" strokeWidth={0.8} />
      <rect x={4} y={0} width={3} height={3} fill="#f6bccb" stroke="#1f2f4f" strokeWidth={0.8} />
      <rect x={7} y={3.5} width={1} height={1} fill="#1f2f4f" />
    </g>
  );
}
