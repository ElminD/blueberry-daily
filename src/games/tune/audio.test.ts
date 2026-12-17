import { afterEach, describe, expect, test, vi } from 'vitest';
import { TunePlayer } from './audio';
import { notesOf } from './melody';

/** Records what the player asks of Web Audio. */
const log = { resumed: 0, stops: [] as (number | undefined)[], ramps: [] as [number, number][] };

class Param {
  value = 0;
  setValueAtTime(v: number) {
    this.value = v;
  }
  linearRampToValueAtTime(v: number, t: number) {
    log.ramps.push([v, t]);
  }
  cancelScheduledValues() {}
}
class Node {
  gain = new Param();
  frequency = new Param();
  type = '';
  onended: (() => void) | null = null;
  connect() {}
  disconnect() {}
  start() {}
  stop(t?: number) {
    log.stops.push(t);
  }
}
function contextIn(state: string) {
  return class {
    state = state;
    currentTime = 5;
    destination = {};
    createGain = () => new Node();
    createBiquadFilter = () => new Node();
    createOscillator = () => new Node();
    resume() {
      log.resumed += 1;
      this.state = 'running';
      return Promise.resolve();
    }
    close() {
      return Promise.resolve();
    }
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
  log.resumed = 0;
  log.stops = [];
  log.ramps = [];
});

const notes = notesOf(['C4:4 D4:4 E4:8']);

describe('the tune player', () => {
  test('wakes a context Safari left "interrupted" after a call or the screen locking', () => {
    vi.stubGlobal('AudioContext', contextIn('interrupted'));
    new TunePlayer().play(notes, 120);
    expect(log.resumed).toBe(1);
  });

  test('does not ask a running context to resume', () => {
    vi.stubGlobal('AudioContext', contextIn('running'));
    new TunePlayer().play(notes, 120);
    expect(log.resumed).toBe(0);
  });

  test('Stop fades the notes out over a moment instead of cutting them, which would click', () => {
    vi.stubGlobal('AudioContext', contextIn('running'));
    const player = new TunePlayer();
    player.play(notes, 120);
    log.stops = [];
    log.ramps = [];
    player.stop();
    expect(log.stops).toHaveLength(3);
    for (const t of log.stops) expect(t).toBeGreaterThan(5);
    for (const [v, t] of log.ramps) {
      expect(v).toBe(0);
      expect(t).toBeGreaterThan(5);
    }
  });
});
