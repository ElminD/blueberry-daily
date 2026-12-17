import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { StrictMode } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { FINISH_DELAY_MS, Play } from './Play';
import { bandFor } from '../band';
import { puzzleFor } from './puzzles';
import { Result } from './Result';
import { serialize, NEW_STATE, guess, skip } from './rules';
import { score, type TuneDetail } from './score';

const answer = puzzleFor(1);

/** A stand-in for Web Audio that records what was asked of it. */
const audio = { made: 0, starts: [] as number[], freqs: [] as number[], closed: 0, resumed: 0 };

class FakeParam {
  value = 0;
  setValueAtTime(v: number) {
    this.value = v;
  }
  linearRampToValueAtTime() {}
  cancelScheduledValues() {}
}
class FakeNode {
  gain = new FakeParam();
  frequency = new FakeParam();
  type = '';
  connect() {}
  disconnect() {}
  start(t: number) {
    audio.starts.push(t);
    audio.freqs.push(this.frequency.value);
  }
  stop() {}
}
class FakeContext {
  state = 'suspended';
  currentTime = 0;
  destination = {};
  constructor() {
    audio.made += 1;
  }
  createGain() {
    return new FakeNode();
  }
  createBiquadFilter() {
    return new FakeNode();
  }
  createOscillator() {
    return new FakeNode();
  }
  resume() {
    audio.resumed += 1;
    this.state = 'running';
    return Promise.resolve();
  }
  close() {
    audio.closed += 1;
    this.state = 'closed';
    return Promise.resolve();
  }
}

beforeEach(() => {
  vi.useFakeTimers();
  audio.made = 0;
  audio.starts = [];
  audio.freqs = [];
  audio.closed = 0;
  audio.resumed = 0;
  vi.stubGlobal('AudioContext', FakeContext);
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function setup(saved: string | null = null) {
  const saves: string[] = [];
  const onFinished = vi.fn<(detail: unknown) => void>();
  const view = render(
    <StrictMode>
      <Play day={12} puzzle={1} saved={saved} onSave={(t) => saves.push(t)} onFinished={onFinished} onBack={() => {}} />
    </StrictMode>,
  );
  return { saves, onFinished, view };
}

const type = (text: string) => fireEvent.change(screen.getByLabelText('Name the tune'), { target: { value: text } });
const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));

function guessByName(name: string) {
  type(name);
  fireEvent.click(screen.getAllByRole('button', { name: new RegExp(`^${name}`, 'i') })[0]);
  press('Guess');
}

describe('First Notes play', () => {
  test('no audio is made until she taps, then plays the first note on the audio clock', () => {
    setup();
    expect(audio.made).toBe(0);
    press(/^Play 1 note$/);
    expect(audio.made).toBe(1);
    expect(audio.resumed).toBe(1);
    expect(audio.starts).toHaveLength(1);
    // The first note of Deck the Halls is A4, 440 hertz.
    expect(audio.freqs[0]).toBeCloseTo(440, 3);
  });

  test('plays a puzzle to the end: one skip, one wrong name, then the right one', () => {
    const { saves, onFinished } = setup();
    press('Hear more');
    expect(screen.getByRole('status').textContent).toMatch(/Here are 2 notes/);
    expect(audio.starts).toHaveLength(2);

    guessByName('Silent Night');
    expect(screen.getByRole('status').textContent).toMatch(/Not Silent Night/);
    expect(screen.getByRole('status').textContent).toMatch(/4 notes/);
    // A name already tried is gone from the list.
    type('Silent Night');
    expect(screen.queryAllByRole('button', { name: /^Silent Night/ })).toHaveLength(0);

    guessByName('Deck the Halls');
    expect(screen.getByRole('status').textContent).toMatch(/Yes! It is Deck the Halls/);
    expect(saves.length).toBe(3);
    expect(onFinished).not.toHaveBeenCalled();
    act(() => void vi.advanceTimersByTime(FINISH_DELAY_MS + 10));
    expect(onFinished).toHaveBeenCalledTimes(1);
    const detail = onFinished.mock.calls[0][0] as TuneDetail;
    expect(detail.marks).toBe('smw');
    expect(score.points(detail)).toBe(70);
    act(() => void vi.advanceTimersByTime(5000));
    expect(onFinished).toHaveBeenCalledTimes(1);
  });

  test('giving up on every try loses, shows the answer, and scores nothing', () => {
    const { onFinished } = setup();
    for (let i = 0; i < 5; i++) press('Hear more');
    press('Give up');
    expect(screen.getByRole('status').textContent).toMatch(/It was Deck the Halls/);
    act(() => void vi.advanceTimersByTime(FINISH_DELAY_MS + 10));
    expect(onFinished).toHaveBeenCalledTimes(1);
    expect(score.points(onFinished.mock.calls[0][0] as TuneDetail)).toBe(0);
  });

  test('Enter in the box guesses the top match', () => {
    const { onFinished } = setup();
    type('deck the');
    fireEvent.keyDown(screen.getByLabelText('Name the tune'), { key: 'Enter' });
    expect(screen.getByRole('status').textContent).toMatch(/Yes!/);
    act(() => void vi.advanceTimersByTime(FINISH_DELAY_MS + 10));
    expect(onFinished).toHaveBeenCalledTimes(1);
  });

  test('a saved game resumes where she was', () => {
    let state = skip(NEW_STATE);
    if (!state) throw new Error('skip failed');
    const outcome = guess(state, answer.id, 'silent-night');
    if (!outcome.ok) throw new Error('guess failed');
    state = outcome.state;
    setup(serialize(state));
    expect(screen.getByRole('button', { name: /^Play 4 notes$/ })).toBeTruthy();
  });

  test('a finished save reopens on the answer and reports once', () => {
    const { onFinished } = setup('t1:s;s;s;s;s;s');
    expect(screen.getByRole('status').textContent).toMatch(/It was Deck the Halls/);
    expect(onFinished).toHaveBeenCalledTimes(1);
    expect((onFinished.mock.calls[0][0] as TuneDetail).marks).toBe('ssssss');
  });

  test('a damaged save starts fresh', () => {
    const { onFinished } = setup('t1:wdeck-the-halls;s');
    expect(screen.getByRole('button', { name: /^Play 1 note$/ })).toBeTruthy();
    expect(onFinished).not.toHaveBeenCalled();
    cleanup();
    setup('garbage');
    expect(screen.getByRole('button', { name: /^Play 1 note$/ })).toBeTruthy();
  });

  test('leaving the screen gives the audio device back', () => {
    const { view } = setup();
    press(/^Play 1 note$/);
    view.unmount();
    expect(audio.closed).toBeGreaterThan(0);
  });

  test('says once that silent mode mutes it', () => {
    setup();
    expect(screen.getAllByText(/not on silent/i)).toHaveLength(1);
  });
});

describe('First Notes result', () => {
  test('shows the answer and the squares for a loss', () => {
    render(
      <Result day={12} puzzle={1} detail={{ marks: 'mmmmmm' }} band={bandFor(0)} footer={<span>footer</span>} />,
    );
    expect(screen.getAllByText(/Deck the Halls/).length).toBeGreaterThan(0);
    expect(screen.getByText('footer')).toBeTruthy();
  });
});
