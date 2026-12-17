// Finish the Line: three charts that stop partway. Draw where each goes next, press Check, see the real line.
import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { Badge, Button, Heading, Text } from '../../ui';
import type { GamePlayProps } from '../types';
import { ChartView, describePoint } from './ChartView';
import {
  advance,
  bandOfMark,
  check,
  clamp,
  clearChart,
  detailOf,
  drawRun,
  drawnCount,
  decode,
  emptyState,
  encode,
  flatLine,
  isComplete,
  markOf,
  nudge,
  type LineState,
} from './rules';
import { puzzleFor } from './puzzles';
import { CHARTS_PER_DAY } from './score';
import './line.css';

const MARK_LINES = {
  low: 'A tricky one.',
  good: 'Pretty close.',
  great: 'Nearly spot on!',
} as const;

/** "U.S. Bureau of Labor Statistics, average price ..., via FRED" shortens to its first words. */
export function shortSource(name: string): string {
  const first = name.split(',')[0].trim();
  return /via FRED$/.test(name) ? `${first}, via FRED` : first;
}

export function Play({ day, puzzle, saved, onSave, onFinished, onBack }: GamePlayProps) {
  const data = useMemo(() => puzzleFor(puzzle), [puzzle]);
  const [state, setState] = useState<LineState>(() => decode(saved, data) ?? emptyState(data));
  const [selected, setSelected] = useState(0);
  const stateRef = useRef(state);
  stateRef.current = state;
  const lastPoint = useRef<{ index: number; value: number } | null>(null);
  const reported = useRef(false);
  const onFinishedRef = useRef(onFinished);
  onFinishedRef.current = onFinished;

  const commit = useCallback(
    (next: LineState) => {
      stateRef.current = next;
      setState(next);
      onSave(encode(next));
    },
    [onSave],
  );

  // Report the end once, also for a finished save that is opened again.
  useEffect(() => {
    if (!state.done || reported.current) return;
    const detail = detailOf(state, data);
    if (!detail) return;
    reported.current = true;
    onFinishedRef.current(detail);
  }, [state, data]);

  const at = state.at;
  const chart = data.charts[at];
  const revealed = state.checked[at];
  const hidden = chart.values.length - chart.shown;
  const drawn = state.drawn[at];
  const complete = isComplete(state, at);
  const count = drawnCount(state, at);
  const mark = revealed ? markOf(state, at, chart) : 0;
  const lastChart = at === CHARTS_PER_DAY - 1;

  const onStroke = (index: number, value: number, start: boolean) => {
    if (index < 0) {
      // Starting on the cut: draw nothing yet, but run from the finger to wherever it goes next.
      lastPoint.current = { index: -1, value: clamp(value, chart) };
      return;
    }
    const from = start ? null : lastPoint.current;
    const next = drawRun(stateRef.current, at, chart, index, value, from);
    lastPoint.current = { index, value: next.drawn[at][index] as number };
    stateRef.current = next;
    setState(next);
    setSelected(index);
  };
  const onStrokeEnd = () => {
    lastPoint.current = null;
    onSave(encode(stateRef.current));
  };

  const move = (delta: number) => setSelected((s) => Math.max(0, Math.min(hidden - 1, s + delta)));
  const raise = (direction: 1 | -1) => commit(nudge(stateRef.current, at, chart, selected, direction));

  const onKey = (event: KeyboardEvent<HTMLDivElement>) => {
    if (revealed) return;
    const key = event.key;
    if (key === 'ArrowLeft') move(-1);
    else if (key === 'ArrowRight') move(1);
    else if (key === 'ArrowUp') raise(1);
    else if (key === 'ArrowDown') raise(-1);
    else return;
    event.preventDefault();
  };

  const onCheck = () => commit(check(stateRef.current, at));
  const onNext = () => {
    const next = advance(stateRef.current);
    setSelected(0);
    commit(next);
  };

  const status = revealed
    ? `Score ${mark} out of 100. ${MARK_LINES[bandOfMark(mark)]}`
    : count === 0
      ? 'Drag across the shaded part, or use the buttons below.'
      : `${describePoint(chart, selected, drawn[selected])}. ${count} of ${hidden} points drawn.`;

  return (
    <main className="g-line-screen">
      <div className="g-line-column">
        <header className="g-line-header">
          <Button variant="secondary" className="g-line-back" onClick={onBack}>
            Back
          </Button>
          <Heading level={1} size="md">
            Finish the Line
          </Heading>
          <Badge>Day {day}</Badge>
        </header>

        <div className="g-line-titlebar">
          <Text size="sm" muted as="span">
            Chart {at + 1} of {CHARTS_PER_DAY}
          </Text>
        </div>
        <Heading level={2} size="md" className="g-line-title">
          {chart.title}
        </Heading>
        <Text size="sm" muted className="g-line-unit">
          {chart.yLabel}
        </Text>

        <div
          className="g-line-board"
          tabIndex={revealed ? -1 : 0}
          role="group"
          aria-label="Drawing area. Left and right arrows pick a point, up and down arrows move it."
          onKeyDown={onKey}
        >
          <ChartView
            chart={chart}
            drawn={drawn}
            revealed={revealed}
            selected={selected}
            onStroke={onStroke}
            onStrokeEnd={onStrokeEnd}
          />
        </div>

        {!revealed && (
          <Text size="sm" muted center className="g-line-intro">
            {at === 0 && count === 0 ? 'The chart stops. Draw where you think it goes next.' : 'Where does it go next?'}
          </Text>
        )}

        <p className="g-line-status" role="status" aria-live="polite">
          {status}
        </p>

        {revealed ? (
          <section className="g-line-reveal" aria-label="What happened">
            <p className="g-line-legend">
              <span className="g-line-key g-line-key--real" aria-hidden="true" /> Real
              <span className="g-line-key g-line-key--hers" aria-hidden="true" /> Yours
            </p>
            <p className="g-line-sentence">{chart.sentence}</p>
            <p className="g-line-source">
              Source: {shortSource(chart.source.name)}.{' '}
              <a href={chart.source.url} target="_blank" rel="noreferrer noopener">
                Open the numbers
              </a>
            </p>
            <Button block className="g-line-next" onClick={onNext}>
              {lastChart ? 'See results' : 'Next chart'}
            </Button>
          </section>
        ) : (
          <>
            <div className="g-line-tools" role="group" aria-label="Draw with buttons">
              <Button variant="secondary" className="g-line-tool" aria-label="Earlier point" onClick={() => move(-1)} disabled={selected === 0}>
                {'<'}
              </Button>
              <Button variant="secondary" className="g-line-tool" aria-label="Later point" onClick={() => move(1)} disabled={selected >= hidden - 1}>
                {'>'}
              </Button>
              <Button variant="secondary" className="g-line-tool" aria-label="Move the point up" onClick={() => raise(1)}>
                Up
              </Button>
              <Button variant="secondary" className="g-line-tool" aria-label="Move the point down" onClick={() => raise(-1)}>
                Down
              </Button>
              <Button variant="secondary" className="g-line-tool" aria-label="Start with a flat line" onClick={() => commit(flatLine(stateRef.current, at, chart))}>
                Flat
              </Button>
              <Button variant="secondary" className="g-line-tool" aria-label="Clear my line" onClick={() => commit(clearChart(stateRef.current, at))} disabled={count === 0}>
                Clear
              </Button>
            </div>
            <Button block className="g-line-check" onClick={onCheck} disabled={!complete}>
              {complete ? 'Check' : `Draw all ${hidden} points to check`}
            </Button>
          </>
        )}
      </div>
    </main>
  );
}
