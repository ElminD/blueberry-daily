// Test helpers only.
import { reduce, startLevel, type PlayState } from '../game/play';
import type { Level } from '../levels/types';
import type { StorageLike } from './progress';

/** Plays a whole Level, answering each Prompt with its Answer Bank entry at `entryIndex`. */
export function playThrough(level: Level, entryIndex = 0): PlayState {
  let state = startLevel(level);
  while (state.phase !== 'finished') {
    const entry = level.prompts[state.promptIndex]?.answerBank[entryIndex];
    state = entry ? reduce(state, { type: 'submit', text: entry.answer }) : reduce(state, { type: 'tick', elapsedMs: 30_000 });
    state = reduce(state, { type: 'next' });
  }
  return state;
}

/** A Level part-played: the first Prompt answered, waiting on the second. */
export function playPartway(level: Level): PlayState {
  let state = startLevel(level);
  state = reduce(state, { type: 'submit', text: level.prompts[0]!.answerBank[0]!.answer });
  state = reduce(state, { type: 'next' });
  return reduce(state, { type: 'tick', elapsedMs: 5_000 });
}

export class FakeStorage implements StorageLike {
  readonly data = new Map<string, string>();
  getItem(key: string): string | null {
    return this.data.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    this.data.set(key, value);
  }
  removeItem(key: string): void {
    this.data.delete(key);
  }
}
