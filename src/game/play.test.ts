import { describe, expect, test } from 'vitest';
import { makeLevel } from '../levels/test-level';
import { PROMPT_TIME_MS, reduce, selectResults, startLevel, type PlayEvent, type PlayState } from './play';

function play(state: PlayState, ...events: PlayEvent[]): PlayState {
  return events.reduce(reduce, state);
}

const submit = (text: string): PlayEvent => ({ type: 'submit', text });
const tick = (elapsedMs: number): PlayEvent => ({ type: 'tick', elapsedMs });
const next: PlayEvent = { type: 'next' };

describe('startLevel', () => {
  test('opens the first Prompt with a full clock', () => {
    const state = startLevel(makeLevel());
    expect(state).toMatchObject({
      promptIndex: 0,
      phase: 'answering',
      timeLeftMs: PROMPT_TIME_MS,
      misses: [],
      outcomes: [],
      lastSubmit: null,
    });
    expect(PROMPT_TIME_MS).toBe(30_000);
  });

  test('a Level without Prompts is finished at once', () => {
    expect(startLevel({ day: 1, prompts: [] }).phase).toBe('finished');
  });
});

describe('submit', () => {
  test('an accepted answer decides the Prompt and shows its outcome', () => {
    const state = play(startLevel(makeLevel()), tick(4_000), submit('  Basenji '));
    expect(state.phase).toBe('outcome');
    expect(state.outcomes).toEqual([
      {
        status: 'answered',
        entryIndex: 9,
        answer: 'Basenji',
        typed: 'Basenji',
        via: 'exact',
        rarity: 3,
        points: 3,
        timeLeftMs: 26_000,
      },
    ]);
    expect(state.lastSubmit).toEqual({ result: 'match', typed: 'Basenji', seq: 1 });
  });

  test('a typo is accepted and recorded as one', () => {
    const state = play(startLevel(makeLevel()), submit('dachsund'));
    expect(state.outcomes[0]).toMatchObject({ answer: 'Dachshund', typed: 'dachsund', via: 'typo', points: 2 });
  });

  test('a miss is recorded and she can keep trying', () => {
    const state = play(startLevel(makeLevel()), submit('Husky'), submit('Collie'));
    expect(state.phase).toBe('answering');
    expect(state.misses).toEqual(['Husky', 'Collie']);
    expect(state.outcomes).toEqual([]);
    expect(state.lastSubmit).toEqual({ result: 'miss', typed: 'Collie', seq: 2 });
  });

  test('a repeated miss is not recorded twice but still reported', () => {
    const state = play(startLevel(makeLevel()), submit('Husky'), submit(' husky!'), submit('HUSKY'));
    expect(state.misses).toEqual(['Husky']);
    expect(state.lastSubmit).toEqual({ result: 'repeat-miss', typed: 'HUSKY', seq: 3 });
  });

  test('empty input changes nothing', () => {
    const start = play(startLevel(makeLevel()), submit('Husky'));
    expect(reduce(start, submit(''))).toBe(start);
    expect(reduce(start, submit('   '))).toBe(start);
    expect(reduce(start, submit('?!'))).toBe(start);
  });

  test('submits after the Prompt is decided are ignored', () => {
    const answered = play(startLevel(makeLevel()), submit('Poodle'));
    expect(reduce(answered, submit('Otterhound'))).toBe(answered);
    expect(reduce(answered, submit('Husky'))).toBe(answered);
    const timedOut = play(startLevel(makeLevel()), tick(PROMPT_TIME_MS));
    expect(reduce(timedOut, submit('Otterhound'))).toBe(timedOut);
  });

  test('a submit right after the clock reaches zero is ignored', () => {
    // Even if a restored state somehow has no time left while answering.
    const state: PlayState = { ...startLevel(makeLevel()), timeLeftMs: 0 };
    expect(reduce(state, submit('Poodle'))).toBe(state);
  });

  test('a submit with 1 ms left is accepted', () => {
    const state = play(startLevel(makeLevel()), tick(PROMPT_TIME_MS - 1), submit('Poodle'));
    expect(state.outcomes[0]).toMatchObject({ status: 'answered', timeLeftMs: 1 });
  });
});

describe('tick', () => {
  test('counts the clock down', () => {
    const state = play(startLevel(makeLevel()), tick(1_000), tick(250));
    expect(state.timeLeftMs).toBe(28_750);
    expect(state.phase).toBe('answering');
  });

  test('reaching exactly zero times the Prompt out', () => {
    const state = play(startLevel(makeLevel()), tick(10_000), tick(20_000));
    expect(state.timeLeftMs).toBe(0);
    expect(state.phase).toBe('outcome');
    expect(state.outcomes).toEqual([{ status: 'timed-out', points: 0 }]);
  });

  test('overshooting zero clamps the clock and times out once', () => {
    const state = play(startLevel(makeLevel()), tick(29_000), tick(5_000), tick(5_000));
    expect(state.timeLeftMs).toBe(0);
    expect(state.outcomes).toEqual([{ status: 'timed-out', points: 0 }]);
  });

  test('keeps the misses of a timed-out Prompt until next', () => {
    const state = play(startLevel(makeLevel()), submit('Husky'), tick(PROMPT_TIME_MS));
    expect(state.misses).toEqual(['Husky']);
    expect(play(state, next).misses).toEqual([]);
  });

  test('the clock does not run while an outcome is showing', () => {
    const answered = play(startLevel(makeLevel()), tick(5_000), submit('Poodle'));
    expect(reduce(answered, tick(60_000))).toBe(answered);
    expect(answered.timeLeftMs).toBe(25_000);
  });

  test('ignores zero, negative and non-finite ticks', () => {
    const start = startLevel(makeLevel());
    for (const elapsedMs of [0, -500, NaN, Infinity]) {
      expect(reduce(start, tick(elapsedMs))).toBe(start);
    }
  });
});

describe('next', () => {
  test('moves to the next Prompt with a fresh clock and no misses', () => {
    const state = play(startLevel(makeLevel()), submit('Husky'), tick(3_000), submit('Poodle'), next);
    expect(state).toMatchObject({
      promptIndex: 1,
      phase: 'answering',
      timeLeftMs: PROMPT_TIME_MS,
      misses: [],
      lastSubmit: null,
      submitCount: 2,
    });
  });

  test('is ignored while answering or once finished', () => {
    const start = startLevel(makeLevel());
    expect(reduce(start, next)).toBe(start);
    const finished = play(start, ...Array.from({ length: 7 }, () => [tick(PROMPT_TIME_MS), next]).flat());
    expect(finished.phase).toBe('finished');
    expect(reduce(finished, next)).toBe(finished);
    expect(reduce(finished, tick(1_000))).toBe(finished);
    expect(reduce(finished, submit('Tuna'))).toBe(finished);
  });
});

describe('a full play-through', () => {
  const events: PlayEvent[] = [
    // A dog breed: two misses (one repeated), then a Rarity 3 answer.
    submit('Husky'),
    tick(2_000),
    submit('husky'),
    submit('Basenji'),
    tick(1_000),
    next,
    // A luxury fashion house: runs out of time.
    submit('Zara'),
    tick(15_000),
    tick(15_000),
    next,
    // A Real Housewives city: Rarity 4.
    submit('Cheshire'),
    next,
    // A TV game show: a typo of a Rarity 1 answer.
    submit('Wheel of Fortun'),
    next,
    // A Taylor Swift album: a number.
    submit('1989'),
    next,
    // A famous internet cat: Rarity 4.
    tick(29_999),
    submit('ceiling cat'),
    next,
    // A snack Blueberry would steal: an alias of a Rarity 3 answer.
    submit('prawns'),
    next,
  ];

  test('plays seven Prompts in order to the end', () => {
    const states = events.reduce<PlayState[]>((all, event) => [...all, reduce(all.at(-1)!, event)], [
      startLevel(makeLevel()),
    ]);
    const final = states.at(-1)!;
    expect(final.phase).toBe('finished');
    expect(final.promptIndex).toBe(6);
    expect(final.outcomes.map((outcome) => outcome.points)).toEqual([3, 0, 5, 1, 1, 5, 3]);
    expect(final.outcomes.map((outcome) => (outcome.status === 'answered' ? outcome.answer : null))).toEqual([
      'Basenji',
      null,
      'Cheshire',
      'Wheel of Fortune',
      '1989',
      'Ceiling Cat',
      'Shrimp',
    ]);
    // The Prompt index only ever moves forward one at a time.
    const indexes = states.map((state) => state.promptIndex);
    indexes.slice(1).forEach((index, i) => expect(index - indexes[i]!).toBeGreaterThanOrEqual(0));
  });

  test('the results screen shows each Prompt, the rarest answers, totals and band', () => {
    const results = selectResults(play(startLevel(makeLevel()), ...events));
    expect(results).toMatchObject({ total: 18, max: 35, band: 'good', finished: true });
    expect(results.prompts).toHaveLength(7);

    expect(results.prompts[0]).toMatchObject({
      text: 'A dog breed',
      category: 'animals',
      answer: 'Basenji',
      rarity: 3,
      points: 3,
      maxPoints: 5,
      rarestAnswers: [
        { answer: 'Otterhound', rarity: 4, points: 5 },
        { answer: 'Lagotto Romagnolo', rarity: 4, points: 5 },
        { answer: 'Shiba Inu', rarity: 3, points: 3 },
      ],
    });
    expect(results.prompts[1]).toMatchObject({
      answer: null,
      rarity: null,
      points: 0,
      outcome: { status: 'timed-out', points: 0 },
      rarestAnswers: [
        { answer: 'Schiaparelli', rarity: 4 },
        { answer: 'Maison Margiela', rarity: 4 },
        { answer: 'Balenciaga', rarity: 3 },
      ],
    });
    // Her own answer is not offered back as one she could have given.
    expect(results.prompts[2]!.rarestAnswers.map((rare) => rare.answer)).toEqual([
      'Washington, D.C.',
      'Miami',
      'Dallas',
    ]);
  });

  test('can be saved and restored as JSON at any point', () => {
    const level = makeLevel();
    let live = startLevel(level);
    let restored = startLevel(level);
    for (const event of events) {
      live = reduce(live, event);
      restored = reduce(JSON.parse(JSON.stringify(restored)) as PlayState, event);
      expect(restored).toEqual(live);
    }
    expect(selectResults(restored)).toEqual(selectResults(live));
  });
});

describe('selectResults mid-Level', () => {
  test('counts undecided Prompts as 0 and is not finished', () => {
    const results = selectResults(play(startLevel(makeLevel()), submit('Otterhound'), next, submit('Gucci')));
    expect(results).toMatchObject({ total: 6, max: 35, band: 'low', finished: false });
    expect(results.prompts[1]).toMatchObject({ outcome: { points: 1 }, answer: 'Gucci' });
    expect(results.prompts[2]).toMatchObject({ outcome: null, answer: null, points: 0 });
  });

  test('a perfect Level is great', () => {
    const rarest = ['Otterhound', 'Schiaparelli', 'Cheshire', 'Concentration', 'The Life of a Showgirl', 'Ceiling Cat', 'Olives'];
    const state = play(startLevel(makeLevel()), ...rarest.flatMap((answer) => [submit(answer), next]));
    expect(selectResults(state)).toMatchObject({ total: 35, band: 'great', finished: true });
  });
});
