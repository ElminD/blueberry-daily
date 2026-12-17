import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { StrictMode } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { game, LINE_PUZZLES } from './index';
import {
  advance,
  chartScore,
  check,
  clearChart,
  decode,
  detailOf,
  domainOf,
  drawRun,
  emptyState,
  encode,
  flatLine,
  flatScore,
  formatNumber,
  hiddenValues,
  nudge,
  tickText,
} from './rules';
import { Play } from './Play';
import { PUZZLES, puzzleFor } from './puzzles';
import { Result } from './Result';
import { pointsOf, readDetail, score } from './score';
import { validatePuzzles } from './validate';

afterEach(() => cleanup());

const first = PUZZLES[0];
const chart0 = first.charts[0];

describe('the puzzle set', () => {
  test('index.ts counts the puzzles right', () => {
    expect(LINE_PUZZLES).toBe(PUZZLES.length);
    expect(game.puzzles).toBe(PUZZLES.length);
  });

  test('every puzzle passes validate.ts', () => {
    expect(validatePuzzles(PUZZLES)).toEqual([]);
  });

  test('a puzzle number past the last starts over', () => {
    expect(puzzleFor(PUZZLES.length + 1)).toBe(PUZZLES[0]);
    expect(puzzleFor(1)).toBe(PUZZLES[0]);
  });

  test('validate.ts catches a chart with no source, too few points and a repeated kind', () => {
    const broken = structuredClone(PUZZLES.slice(0, 1));
    broken[0].charts[0].source.url = '';
    broken[0].charts[1].values = [1, 2, 3];
    broken[0].charts[1].labels = ['a', 'b', 'c'];
    expect(validatePuzzles(broken).length).toBeGreaterThanOrEqual(2);
    const many = Array.from({ length: 4 }, (_, i) => ({
      day: i + 1,
      charts: PUZZLES[0].charts.map((c, j) => ({ ...c, id: `${c.id}-${i}-${j}`, kind: 'same' })),
    }));
    expect(validatePuzzles(many).some((p) => p.includes('more than 3'))).toBe(true);
  });

  test('a flat line from the cut usually earns about 30 to 60', () => {
    const flats = PUZZLES.flatMap((p) => p.charts.map(flatScore)).sort((a, b) => a - b);
    const median = flats[Math.floor(flats.length / 2)];
    expect(median).toBeGreaterThanOrEqual(30);
    expect(median).toBeLessThanOrEqual(60);
  });

  test('a fair guess, most of the way from the cut toward the real numbers, usually earns 70 or more', () => {
    const fair = PUZZLES.flatMap((p) =>
      p.charts.map((c) => {
        const last = c.values[c.shown - 1];
        return chartScore(c, hiddenValues(c).map((v) => last + (v - last) * 0.6));
      }),
    ).sort((a, b) => a - b);
    expect(fair[Math.floor(fair.length / 2)]).toBeGreaterThanOrEqual(70);
  });

  test('at least a third of the charts are about the U.S. or the Midwest', () => {
    const world = new Set(['countries', 'commodity']);
    const near = PUZZLES.flatMap((p) => p.charts).filter((c) => !world.has(c.kind)).length;
    expect(near / (PUZZLES.length * 3)).toBeGreaterThan(1 / 3);
  });
});

describe('scoring a chart', () => {
  test('the real numbers score 100 and a wild line scores low', () => {
    const real = hiddenValues(chart0);
    expect(chartScore(chart0, real)).toBe(100);
    const { lo } = domainOf(chart0);
    expect(chartScore(chart0, real.map(() => lo))).toBeLessThan(25);
  });

  test('a closer line never scores less', () => {
    const real = hiddenValues(chart0);
    const near = real.map((v) => v * 1.02);
    const far = real.map((v) => v * 1.3);
    expect(chartScore(chart0, near)).toBeGreaterThan(chartScore(chart0, far));
  });

  test('the side axis does not say which way the hidden part goes', () => {
    // The same shown line, once rising after the cut and once falling by as much: the axis is the same.
    const base = [150, 152, 149, 151, 150];
    const up = { values: [...base, 160, 175, 192], shown: 5 };
    const down = { values: [...base, 140, 125, 109], shown: 5 };
    expect(domainOf(up)).toEqual(domainOf(down));
    for (const p of PUZZLES) {
      for (const c of p.charts) {
        const { lo, hi } = domainOf(c);
        expect(lo).toBeLessThanOrEqual(Math.min(...c.values));
        expect(hi).toBeGreaterThanOrEqual(Math.max(...c.values));
      }
    }
  });

  test('tick labels keep the places their step needs', () => {
    expect(tickText(chart0, 2.5, 2.5)).toMatch(/2\.5/);
    expect(tickText(chart0, 0.25, 0.25)).toMatch(/0\.25/);
    expect(tickText(chart0, 20, 20)).toMatch(/^\$?20/);
  });

  test('the axis leaves room above and below the data', () => {
    const { lo, hi } = domainOf(chart0);
    expect(lo).toBeLessThan(Math.min(...chart0.values));
    expect(hi).toBeGreaterThan(Math.max(...chart0.values));
  });
});

describe('drawing and saving', () => {
  test('a stroke fills the points between, and Check needs all of them', () => {
    let s = emptyState(first);
    const n = s.drawn[0].length;
    s = drawRun(s, 0, chart0, 0, chart0.values[chart0.shown - 1], null);
    expect(check(s, 0).checked[0]).toBe(false);
    s = drawRun(s, 0, chart0, n - 1, chart0.values[chart0.shown - 1] + 1, { index: 0, value: chart0.values[chart0.shown - 1] });
    expect(s.drawn[0].every((v) => v !== null)).toBe(true);
    expect(check(s, 0).checked[0]).toBe(true);
  });

  test('a quick swipe from the cut fills every point it passed, starting from the finger', () => {
    const s = drawRun(emptyState(first), 0, chart0, 3, 10, { index: -1, value: 0 });
    expect(s.drawn[0].slice(0, 4)).toEqual([2.5, 5, 7.5, 10]);
    expect(s.drawn[0].slice(4).every((v) => v === null)).toBe(true);
  });

  test('buttons: flat line, nudge and clear, and a checked chart is locked', () => {
    let s = flatLine(emptyState(first), 0, chart0);
    const last = chart0.values[chart0.shown - 1];
    expect(s.drawn[0].every((v) => v === last)).toBe(true);
    s = nudge(s, 0, chart0, 2, 1);
    expect(s.drawn[0][2]).toBeGreaterThan(last);
    s = nudge(s, 0, chart0, 2, -1);
    expect(s.drawn[0][2]).toBeCloseTo(last, 9);
    expect(clearChart(s, 0).drawn[0].every((v) => v === null)).toBe(true);
    const locked = check(s, 0);
    expect(drawRun(locked, 0, chart0, 0, last + 5, null)).toBe(locked);
    expect(clearChart(locked, 0)).toBe(locked);
  });

  test('a saved day comes back exactly', () => {
    let s = flatLine(emptyState(first), 0, chart0);
    s = nudge(s, 0, chart0, 1, 1);
    s = advance(check(s, 0));
    expect(s.at).toBe(1);
    const back = decode(encode(s), first);
    expect(back).toEqual(s);
  });

  test('damaged saved text starts fresh instead of crashing', () => {
    const good = JSON.parse(encode(flatLine(emptyState(first), 0, chart0)));
    const bad: unknown[] = [
      null,
      '',
      'not json',
      '[]',
      '{"v":2}',
      { ...good, a: 7 },
      { ...good, d: good.d.slice(1) },
      { ...good, d: [[1], good.d[1], good.d[2]] },
      { ...good, d: [good.d[0].map(() => 1e9), good.d[1], good.d[2]] },
      { ...good, k: [1, 0, 0], d: [good.d[0].map((_: unknown, i: number) => (i ? null : 1)), good.d[1], good.d[2]] },
      { ...good, a: 2 },
      { ...good, f: 1 },
    ];
    for (const item of bad) {
      const text = typeof item === 'string' || item === null ? item : JSON.stringify(item);
      expect(decode(text, first)).toBeNull();
    }
  });

  test('the detail needs all three charts checked', () => {
    let s = emptyState(first);
    expect(detailOf(s, first)).toBeNull();
    for (let c = 0; c < 3; c++) {
      s = flatLine(s, c, first.charts[c]);
      s = advance(check(s, c));
    }
    const detail = detailOf(s, first);
    expect(detail?.marks).toHaveLength(3);
    expect(s.done).toBe(true);
  });

  test('numbers print with commas and the places asked for', () => {
    expect(formatNumber(1234567.891, 1)).toBe('1,234,567.9');
    expect(formatNumber(0.5, 2)).toBe('0.50');
  });
});

describe('read, points and share', () => {
  test('read rejects what could not have happened', () => {
    expect(readDetail(null)).toBeNull();
    expect(readDetail({})).toBeNull();
    expect(readDetail({ marks: [1, 2] })).toBeNull();
    expect(readDetail({ marks: [1, 2, 3, 4] })).toBeNull();
    expect(readDetail({ marks: [1, 2, 101] })).toBeNull();
    expect(readDetail({ marks: [1, 2, -1] })).toBeNull();
    expect(readDetail({ marks: [1.5, 2, 3] })).toBeNull();
    expect(readDetail({ marks: ['1', 2, 3] })).toBeNull();
    expect(readDetail({ marks: [10, 20, 30] })).toEqual({ marks: [10, 20, 30] });
    expect(score.read({ marks: [10, 20, 30] })).toEqual({ marks: [10, 20, 30] });
  });

  test('points are the average at both ends', () => {
    expect(pointsOf({ marks: [100, 100, 100] })).toBe(100);
    expect(pointsOf({ marks: [0, 0, 0] })).toBe(0);
    expect(pointsOf({ marks: [50, 60, 71] })).toBe(60);
    expect(score.points({ marks: [100, 100, 99] })).toBe(100);
  });

  test('the share text shows squares and the average, nothing about the charts', () => {
    const lines = game.share({ marks: [90, 60, 20] });
    expect(lines).toEqual(['\u{1F7E9}\u{1F7E8}\u{1F7E5}', 'Average 57 of 100']);
    const text = lines.join(' ').toLowerCase();
    for (const chart of first.charts) expect(text).not.toContain(chart.title.toLowerCase());
    expect(game.label({ marks: [90, 60, 20] })).toBe('57 of 100');
  });
});

describe('the screens', () => {
  function playToEnd(props: { saved: string | null; onSave: (t: string) => void; onFinished: (d: unknown) => void }) {
    return render(
      <StrictMode>
        <Play day={12} puzzle={1} onBack={() => {}} {...props} />
      </StrictMode>,
    );
  }

  test('plays a puzzle to the end, saves each step and reports once', () => {
    const onFinished = vi.fn();
    const saves: string[] = [];
    playToEnd({ saved: null, onSave: (t) => saves.push(t), onFinished });
    expect(screen.getByText('Chart 1 of 3')).toBeTruthy();
    const check0 = screen.getByRole('button', { name: /draw all/i });
    expect((check0 as HTMLButtonElement).disabled).toBe(true);
    for (let c = 0; c < 3; c++) {
      fireEvent.click(screen.getByRole('button', { name: /start with a flat line/i }));
      fireEvent.click(screen.getByRole('button', { name: 'Move the point up' }));
      fireEvent.click(screen.getByRole('button', { name: 'Check' }));
      expect(screen.getByText(/Score \d+ out of 100/)).toBeTruthy();
      expect(screen.getByText(first.charts[c].sentence)).toBeTruthy();
      expect(screen.getByRole('link', { name: /open the numbers/i }).getAttribute('href')).toBe(first.charts[c].source.url);
      fireEvent.click(screen.getByRole('button', { name: c === 2 ? 'See results' : 'Next chart' }));
    }
    expect(onFinished).toHaveBeenCalledTimes(1);
    const detail = onFinished.mock.calls[0][0];
    expect(readDetail(detail)).not.toBeNull();
    expect(saves.length).toBeGreaterThanOrEqual(10);
  });

  test('reopening part way lands on the same chart and line', () => {
    const saves: string[] = [];
    const first1 = playToEnd({ saved: null, onSave: (t) => saves.push(t), onFinished: vi.fn() });
    fireEvent.click(screen.getByRole('button', { name: /start with a flat line/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Check' }));
    fireEvent.click(screen.getByRole('button', { name: 'Next chart' }));
    first1.unmount();
    playToEnd({ saved: saves[saves.length - 1], onSave: () => {}, onFinished: vi.fn() });
    expect(screen.getByText('Chart 2 of 3')).toBeTruthy();
  });

  test('a finished save reports at once, once, and damaged text starts fresh', () => {
    let s = emptyState(first);
    for (let c = 0; c < 3; c++) s = advance(check(flatLine(s, c, first.charts[c]), c));
    const onFinished = vi.fn();
    playToEnd({ saved: encode(s), onSave: () => {}, onFinished });
    expect(onFinished).toHaveBeenCalledTimes(1);
    cleanup();
    playToEnd({ saved: '{{{', onSave: () => {}, onFinished: vi.fn() });
    expect(screen.getByText('Chart 1 of 3')).toBeTruthy();
  });

  test('the arrow keys move and draw a point', () => {
    const saves: string[] = [];
    playToEnd({ saved: null, onSave: (t) => saves.push(t), onFinished: vi.fn() });
    const board = screen.getByRole('group', { name: /drawing area/i });
    fireEvent.keyDown(board, { key: 'ArrowUp' });
    fireEvent.keyDown(board, { key: 'ArrowRight' });
    fireEvent.keyDown(board, { key: 'ArrowDown' });
    expect(saves.length).toBe(2);
    expect(screen.getByRole('status').textContent).toMatch(/of \d+ points drawn/);
  });

  test('the results show each chart and the points', () => {
    render(
      <Result day={12} puzzle={1} detail={{ marks: [90, 55, 10] }} band="good" footer={<button type="button">Done</button>} />,
    );
    for (const c of first.charts) expect(screen.getByText(c.title)).toBeTruthy();
    expect(screen.getByText('52 out of 100')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Done' })).toBeTruthy();
  });
});
