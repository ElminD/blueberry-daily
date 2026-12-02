import { describe, expect, test } from 'vitest';
import {
  ATTACHMENTS,
  ATTACHMENT_STYLE,
  DRY_MAX,
  DRY_PARCHED,
  DRY_READY,
  HAIR_STYLES,
  LENGTH_ROWS,
  MIN_LENGTH,
  RINSE_MAX,
  RINSE_SOAKED,
  SHIFT_HEARTS,
  START_BANGS,
  START_LENGTH,
  TARGET_BANGS,
  UNLOCKS,
  WIG_COLORS,
  attachmentFor,
  describeRequest,
  difficultyFor,
  generateJob,
  generateRequest,
  generateSweetSpot,
  heartsAfter,
  heatOutcome,
  idealHair,
  makeRng,
  moodFor,
  newUnlocks,
  newWig,
  nextUnlock,
  reviewFor,
  scoreClient,
  scoreDry,
  scoreStyle,
  scoreTrim,
  scoreWash,
  snip,
  starsFor,
  styleSection,
  styleSectionScore,
  tipsFor,
  trimSectionScore,
  trimVerdict,
  unlockedAt,
  type Hair,
  type HairSection,
  type LookRequest,
} from './rules';

const everything = unlockedAt(1000);
const lock = (over: Partial<HairSection> = {}): HairSection => ({ length: 21, finish: 'dry', perfect: false, redos: 0, ...over });

describe('the seeded generator', () => {
  test('the same seed gives the same stream, a different seed another', () => {
    const a = makeRng(42);
    const b = makeRng(42);
    const c = makeRng(43);
    const first = [a(), a(), a()];
    expect([b(), b(), b()]).toEqual(first);
    expect([c(), c(), c()]).not.toEqual(first);
    for (const n of first) {
      expect(n).toBeGreaterThanOrEqual(0);
      expect(n).toBeLessThan(1);
    }
  });

  test('a seed replays the same shift of jobs', () => {
    const shift = (seed: number) => {
      const rng = makeRng(seed);
      return Array.from({ length: 12 }, (_, i) => generateJob(rng, i, everything));
    };
    expect(shift(2026)).toEqual(shift(2026));
    expect(shift(2026)).not.toEqual(shift(2027));
  });
});

describe('difficulty', () => {
  test('the first client is gentle: two locks, a wide sweet spot, nothing fancy', () => {
    const d = difficultyFor(0);
    expect(d.sections).toBe(2);
    expect(d.trimTolerance).toBe(2);
    expect(d.latherDecay).toBe(0);
    expect(d.bangsChance + d.ponytailChance + d.mixChance).toBe(0);
  });

  test('every number only gets harder as the shift goes on, and stays playable', () => {
    for (let i = 1; i < 40; i++) {
      const before = difficultyFor(i - 1);
      const now = difficultyFor(i);
      expect(now.sections).toBeGreaterThanOrEqual(before.sections);
      expect(now.trimTolerance).toBeLessThanOrEqual(before.trimTolerance);
      expect(now.snipMs).toBeLessThanOrEqual(before.snipMs);
      expect(now.heatMs).toBeLessThanOrEqual(before.heatMs);
      expect(now.sweetWidth).toBeLessThanOrEqual(before.sweetWidth);
      expect(now.latherDecay).toBeGreaterThanOrEqual(before.latherDecay);
      expect(now.mixChance).toBeGreaterThanOrEqual(before.mixChance);
      // The sweet spot never closes to less than a tenth of a second.
      expect(now.sweetWidth * now.heatMs).toBeGreaterThanOrEqual(100);
      expect(now.snipMs).toBeGreaterThanOrEqual(70);
    }
    expect(difficultyFor(30).sections).toBe(6);
  });
});

describe('requests', () => {
  test('a request only uses colors and styles she has unlocked', () => {
    const starter = unlockedAt(0);
    const rng = makeRng(5);
    for (let i = 0; i < 300; i++) {
      const request = generateRequest(rng, difficultyFor(i % 15), starter);
      expect(starter.colors).toContain(request.color);
      for (const style of request.styles) expect(starter.attachments).toContain(attachmentFor(style));
    }
  });

  test('a request has one style per lock, and a mixed one puts the second style beside the face', () => {
    const rng = makeRng(9);
    let mixed = 0;
    for (let i = 0; i < 300; i++) {
      const difficulty = difficultyFor(12);
      const request = generateRequest(rng, difficulty, everything);
      expect(request.styles).toHaveLength(difficulty.sections);
      const kinds = new Set(request.styles);
      expect(kinds.size).toBeLessThanOrEqual(2);
      if (kinds.size === 2) {
        mixed++;
        expect(request.styles[2]).toBe(request.styles[3]);
        expect(request.styles[0]).not.toBe(request.styles[2]);
        expect(new Set([request.styles[0], request.styles[1], request.styles[4], request.styles[5]]).size).toBe(1);
      }
    }
    expect(mixed).toBeGreaterThan(50);
  });

  test('early clients never ask for bangs, a ponytail or two styles', () => {
    const rng = makeRng(3);
    for (let i = 0; i < 100; i++) {
      const request = generateRequest(rng, difficultyFor(0), everything);
      expect(request.bangs || request.ponytail).toBe(false);
      expect(new Set(request.styles).size).toBe(1);
    }
  });

  test('sweet spots sit inside the meter and are as wide as the difficulty says', () => {
    const rng = makeRng(11);
    for (let level = 0; level < 20; level++) {
      const difficulty = difficultyFor(level);
      const spot = generateSweetSpot(rng, difficulty);
      expect(spot.start).toBeGreaterThanOrEqual(0.4);
      expect(spot.end).toBeLessThanOrEqual(0.93);
      expect(spot.end - spot.start).toBeCloseTo(difficulty.sweetWidth);
    }
  });

  test('the request reads as plain words', () => {
    const request: LookRequest = { color: 'pink', length: 'long', styles: ['curls', 'curls'], bangs: true, ponytail: false };
    expect(describeRequest(request)).toBe('Long bouncy curls, in bubblegum pink, with bangs');
    const fancy: LookRequest = { color: 'blue', length: 'bob', styles: ['sleek', 'waves', 'waves', 'sleek'], bangs: false, ponytail: true };
    expect(describeRequest(fancy)).toBe(
      'Chin-length sleek straight, with beach waves framing the face, in blueberry blue, up in a high ponytail',
    );
  });

  test('every style has exactly one attachment, and the dryer makes none', () => {
    for (const style of HAIR_STYLES) expect(ATTACHMENT_STYLE[attachmentFor(style)]).toBe(style);
    expect(ATTACHMENT_STYLE.dryer).toBeNull();
    expect(ATTACHMENTS.filter((a) => ATTACHMENT_STYLE[a] !== null)).toHaveLength(HAIR_STYLES.length);
  });
});

describe('wash', () => {
  test('a full lather and a clean rinse is 100', () => {
    expect(scoreWash([1, 1, 1], 1.1)).toBe(100);
  });

  test('a missed spot, leftover suds and a soaked client each cost points', () => {
    expect(scoreWash([1, 1, 0], 1.1)).toBe(80);
    expect(scoreWash([1, 1, 1], 0.5)).toBe(80);
    expect(scoreWash([1, 1, 1], RINSE_SOAKED)).toBe(100);
    expect(scoreWash([1, 1, 1], RINSE_MAX)).toBe(76);
    expect(scoreWash([0, 0, 0], 0)).toBe(0);
  });
});

describe('trim', () => {
  test('a wig starts overgrown and each snip takes one row, never below a tuft', () => {
    expect(snip(START_LENGTH)).toBe(START_LENGTH - 1);
    expect(snip(MIN_LENGTH)).toBe(MIN_LENGTH);
    for (const rows of Object.values(LENGTH_ROWS)) {
      expect(rows).toBeLessThan(START_LENGTH);
      expect(rows).toBeGreaterThan(MIN_LENGTH);
    }
  });

  test('inside the tolerance is spot on; too short costs more than too long', () => {
    expect(trimVerdict(21, 21, 0)).toBe('right');
    expect(trimVerdict(23, 21, 2)).toBe('right');
    expect(trimVerdict(24, 21, 2)).toBe('long');
    expect(trimVerdict(18, 21, 2)).toBe('short');
    expect(trimSectionScore(22, 21, 1)).toBe(100);
    expect(trimSectionScore(25, 21, 1)).toBeGreaterThan(trimSectionScore(17, 21, 1));
    expect(trimSectionScore(MIN_LENGTH, 27, 0)).toBe(0);
  });

  test('the trim score averages the locks and counts the bangs as one more', () => {
    const request: LookRequest = { color: 'pink', length: 'shoulder', styles: ['sleek', 'sleek'], bangs: true, ponytail: false };
    const difficulty = difficultyFor(0);
    const perfect: Hair = { color: 'pink', sections: [lock(), lock()], bangs: TARGET_BANGS, ponytail: false };
    expect(scoreTrim(perfect, request, difficulty)).toEqual({ score: 100, tooShort: 0, tooLong: 0 });
    const uncut = newWig('pink', 2, true);
    const lazy = scoreTrim(uncut, request, difficulty);
    expect(lazy.tooLong).toBe(3);
    expect(lazy.score).toBeLessThan(60);
    const scalped: Hair = { ...perfect, sections: [lock({ length: MIN_LENGTH }), lock()], bangs: 0 };
    const oops = scoreTrim(scalped, request, difficulty);
    expect(oops.tooShort).toBe(2);
    expect(oops.score).toBeLessThan(70);
    // Cutting too short costs points but is never a dead end: there is still a score.
    expect(oops.score).toBeGreaterThan(0);
  });

  test('a wig only has bangs when the look asks for them', () => {
    expect(newWig('black', 4, false).bangs).toBeNull();
    expect(newWig('black', 4, true).bangs).toBe(START_BANGS);
    expect(newWig('black', 4, true).sections).toHaveLength(4);
  });
});

describe('style', () => {
  const spot = { start: 0.5, end: 0.7 };

  test('letting go early is limp, late is frizz, and the middle of the sweet spot is perfect', () => {
    expect(heatOutcome(0.2, spot)).toBe('limp');
    expect(heatOutcome(0.52, spot)).toBe('good');
    expect(heatOutcome(0.6, spot)).toBe('perfect');
    expect(heatOutcome(0.68, spot)).toBe('good');
    expect(heatOutcome(0.9, spot)).toBe('frizz');
  });

  test('the attachment decides the style, whatever was asked for', () => {
    expect(styleSection(lock(), 'slim-barrel', 'perfect', 0.8)).toMatchObject({ finish: 'curls', perfect: true, redos: 0 });
    expect(styleSection(lock(), 'paddle', 'good', 0.8)).toMatchObject({ finish: 'sleek', perfect: false });
    expect(styleSection(lock(), 'round', 'limp', 0.8).finish).toBe('limp');
    expect(styleSection(lock(), 'wide-barrel', 'frizz', 0.8).finish).toBe('frizz');
    // The dryer is not a styling head.
    expect(styleSection(lock(), 'dryer', 'perfect', 0.8)).toEqual(lock());
  });

  test('wet hair falls limp whatever the timing', () => {
    expect(styleSection(lock({ finish: 'wet' }), 'slim-barrel', 'perfect', DRY_READY - 0.1).finish).toBe('limp');
  });

  test('styling a lock again is allowed but singes it a little', () => {
    const limp = styleSection(lock(), 'paddle', 'limp', 0.8);
    const again = styleSection(limp, 'paddle', 'perfect', 0.8);
    expect(again).toMatchObject({ finish: 'sleek', perfect: true, redos: 1 });
    expect(styleSectionScore(again, 'sleek')).toBe(90);
  });

  test('lock scores rank: perfect, good, limp, the wrong style, frizz, unstyled, wet', () => {
    const scores = [
      styleSectionScore(lock({ finish: 'waves', perfect: true }), 'waves'),
      styleSectionScore(lock({ finish: 'waves' }), 'waves'),
      styleSectionScore(lock({ finish: 'limp' }), 'waves'),
      styleSectionScore(lock({ finish: 'curls', perfect: true }), 'waves'),
      styleSectionScore(lock({ finish: 'frizz' }), 'waves'),
      styleSectionScore(lock({ finish: 'dry' }), 'waves'),
      styleSectionScore(lock({ finish: 'wet' }), 'waves'),
    ];
    expect(scores[0]).toBe(100);
    expect([...scores].sort((a, b) => b - a)).toEqual(scores);
    expect(new Set(scores).size).toBe(scores.length);
  });

  test('the blow-dry is best stopped between ready and parched', () => {
    expect(scoreDry(0)).toBe(0);
    expect(scoreDry(DRY_READY)).toBe(100);
    expect(scoreDry(DRY_PARCHED)).toBe(100);
    expect(scoreDry(DRY_READY / 2)).toBeLessThan(scoreDry(DRY_READY));
    expect(scoreDry(DRY_MAX)).toBe(40);
  });

  test('the style score is a fifth blow-dry and the rest locks, less 15 for the wrong updo', () => {
    const request: LookRequest = { color: 'pink', length: 'shoulder', styles: ['waves', 'waves'], bangs: false, ponytail: false };
    const done: Hair = { color: 'pink', sections: [lock({ finish: 'waves', perfect: true }), lock({ finish: 'waves', perfect: true })], bangs: null, ponytail: false };
    expect(scoreStyle(done, request, 0.8)).toBe(100);
    expect(scoreStyle({ ...done, ponytail: true }, request, 0.8)).toBe(85);
    expect(scoreStyle(done, request, DRY_MAX)).toBe(88);
    expect(scoreStyle({ ...done, sections: [done.sections[0]!, lock({ finish: 'frizz' })] }, request, 0.8)).toBe(72);
  });
});

describe('the result', () => {
  const job = generateJob(makeRng(1), 0, everything);

  test('the look exactly as asked scores 100 and five stars', () => {
    const score = scoreClient({ wash: 100, hair: idealHair(job.request), dryness: 0.8 }, job);
    expect(score).toMatchObject({ wash: 100, trim: 100, style: 100, colorMatch: true, total: 100, stars: 5, tooShort: 0 });
    expect(score.tips).toBe(tipsFor(100, 0));
  });

  test('the wrong wig color costs 15 points', () => {
    const wrong = WIG_COLORS.find((c) => c !== job.request.color)!;
    const score = scoreClient({ wash: 100, hair: { ...idealHair(job.request), color: wrong }, dryness: 0.8 }, job);
    expect(score.colorMatch).toBe(false);
    expect(score.total).toBe(85);
  });

  test('a wig straight from the box, unwashed and uncut, is one star', () => {
    const score = scoreClient({ wash: 0, hair: newWig(job.request.color, job.difficulty.sections, job.request.bangs), dryness: 0 }, job);
    expect(score.stars).toBe(1);
    expect(score.total).toBeLessThan(35);
  });

  test('stars, tips, hearts and moods follow the total', () => {
    expect([0, 34, 35, 55, 75, 90, 100].map(starsFor)).toEqual([1, 1, 2, 3, 4, 5, 5]);
    expect(tipsFor(100, 0)).toBe(20);
    expect(tipsFor(100, 10)).toBeGreaterThan(tipsFor(100, 0));
    expect(tipsFor(0, 10)).toBe(0);
    expect(heartsAfter(SHIFT_HEARTS, 5)).toBe(SHIFT_HEARTS);
    expect(heartsAfter(SHIFT_HEARTS, 3)).toBe(SHIFT_HEARTS);
    expect(heartsAfter(SHIFT_HEARTS, 2)).toBe(SHIFT_HEARTS - 1);
    expect(heartsAfter(0, 1)).toBe(0);
    expect([1, 2, 3, 4, 5].map(moodFor)).toEqual(['shocked', 'unimpressed', 'calm', 'happy', 'thrilled']);
  });

  test('reviews are seeded, and none uses an em dash', () => {
    const score = scoreClient({ wash: 100, hair: idealHair(job.request), dryness: 0.8 }, job);
    expect(reviewFor(makeRng(4), score)).toBe(reviewFor(makeRng(4), score));
    const rng = makeRng(8);
    for (let stars = 1; stars <= 5; stars++) {
      for (let i = 0; i < 20; i++) expect(reviewFor(rng, { ...score, stars })).not.toMatch(/—/);
    }
    expect(reviewFor(rng, { ...score, stars: 2, tooShort: 1 })).toMatch(/grow back/);
  });
});

describe('unlocks', () => {
  test('she starts with four colors and three attachments, enough to fill any early request', () => {
    const start = unlockedAt(0);
    expect(start.colors).toEqual(['blonde', 'brunette', 'black', 'pink']);
    expect(start.attachments).toEqual(['dryer', 'paddle', 'wide-barrel']);
    expect(start.decor).toEqual([]);
  });

  test('stars unlock things in order until she has it all', () => {
    expect(UNLOCKS.map((u) => u.stars)).toEqual([...UNLOCKS.map((u) => u.stars)].sort((a, b) => a - b));
    expect(nextUnlock(0)).toBe(UNLOCKS[0]);
    expect(newUnlocks(0, UNLOCKS[0]!.stars)).toEqual([UNLOCKS[0]]);
    expect(newUnlocks(3, 3)).toEqual([]);
    expect(unlockedAt(UNLOCKS[0]!.stars).attachments).toContain('round');
    expect(everything.colors).toEqual([...WIG_COLORS]);
    expect(everything.attachments).toEqual([...ATTACHMENTS]);
    expect(everything.decor).toHaveLength(3);
    expect(nextUnlock(1000)).toBeNull();
  });

  test('every unlock names a real color, attachment or decor', () => {
    for (const unlock of UNLOCKS) {
      const pool: readonly string[] = unlock.kind === 'color' ? WIG_COLORS : unlock.kind === 'attachment' ? ATTACHMENTS : ['garland', 'plant', 'disco-ball'];
      expect(pool).toContain(unlock.id);
    }
  });
});
