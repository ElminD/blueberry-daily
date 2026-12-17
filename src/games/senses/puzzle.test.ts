import { describe, expect, test } from 'vitest';
import {
  ANGLE_MAX,
  ANGLE_MIN,
  BEAT_MAX,
  BEAT_MIN,
  COUNT_MAX,
  COUNT_MIN,
  PUZZLE_COUNT,
  ROOM,
  arcPoint,
  halvingT,
  polygonArea,
  puzzleFor,
  shareAt,
  wrapPuzzle,
} from './puzzle';
import { game } from './index';
import { composeFruit } from '../../sprites';
import { TREAT_PIXEL_PCT } from './CountRound';

const ALL = Array.from({ length: PUZZLE_COUNT }, (_, i) => puzzleFor(i + 1));

describe('the 365 puzzles', () => {
  test('the game says how many there are', () => {
    expect(game.puzzles).toBe(PUZZLE_COUNT);
    expect(PUZZLE_COUNT).toBe(365);
  });

  test('the same number always makes the same puzzle', () => {
    for (const n of [1, 77, 365]) expect(puzzleFor(n)).toEqual(puzzleFor(n));
    expect(wrapPuzzle(366)).toBe(1);
    expect(wrapPuzzle(0)).toBe(365);
    expect(puzzleFor(366)).toEqual({ ...puzzleFor(1), n: 1 });
  });

  test('every round of every puzzle is in range', () => {
    for (const p of ALL) {
      expect(p.count.count).toBeGreaterThanOrEqual(COUNT_MIN);
      expect(p.count.count).toBeLessThanOrEqual(COUNT_MAX);
      expect(p.count.spots).toHaveLength(p.count.count);
      expect(new Set(p.count.spots.map((s) => `${s.x},${s.y}`)).size).toBe(p.count.count);
      for (const s of p.count.spots) {
        expect(s.x).toBeGreaterThan(0);
        expect(s.x).toBeLessThan(100);
        expect(s.y).toBeGreaterThan(0);
        expect(s.y).toBeLessThan(100);
      }
      expect(p.angle.degrees).toBeGreaterThanOrEqual(ANGLE_MIN);
      expect(p.angle.degrees).toBeLessThanOrEqual(ANGLE_MAX);
      expect(p.beat.interval).toBeGreaterThanOrEqual(BEAT_MIN);
      expect(p.beat.interval).toBeLessThanOrEqual(BEAT_MAX);
      expect(p.halve.start).toBeGreaterThan(0);
      expect(p.halve.start).toBeLessThan(1);
    }
  });

  test('every treat sits inside the field, and no two cover each other', () => {
    // The field is 4 by 3, and a treat's size is a share of its width, so this holds at any phone size.
    for (const p of ALL) {
      const sprite = composeFruit(p.count.fruit);
      const w = sprite.width * TREAT_PIXEL_PCT;
      const h = sprite.height * TREAT_PIXEL_PCT * (4 / 3);
      for (const s of p.count.spots) {
        expect(s.x - w / 2).toBeGreaterThanOrEqual(0);
        expect(s.x + w / 2).toBeLessThanOrEqual(100);
        expect(s.y - h / 2).toBeGreaterThanOrEqual(0);
        expect(s.y + h / 2).toBeLessThanOrEqual(100);
      }
      for (let i = 0; i < p.count.spots.length; i++) {
        for (let j = i + 1; j < p.count.spots.length; j++) {
          const a = p.count.spots[i];
          const b = p.count.spots[j];
          // At most one sprite pixel of their boxes may touch, and the fruit are round, so they never cover.
          const apart = Math.abs(a.x - b.x) >= w - TREAT_PIXEL_PCT || Math.abs(a.y - b.y) >= h - TREAT_PIXEL_PCT;
          expect(apart).toBe(true);
        }
      }
    }
  });

  test('the toy mouse is hidden by the couch before it lands, and lands on the floor behind it', () => {
    for (const { aim } of ALL) {
      expect(aim.landingX).toBeGreaterThan(aim.couchX + 8);
      expect(aim.landingX).toBeLessThan(ROOM.w - 4);
      const apexX = aim.launchX + (aim.landingX - aim.launchX) / 2;
      expect(apexX).toBeLessThanOrEqual(aim.couchX);
      const top = 24;
      for (let i = 0; i <= 100; i++) {
        const p = arcPoint(aim, i / 100);
        if (p.x >= aim.couchX) expect(p.y).toBeGreaterThan(top + 2);
      }
      expect(arcPoint(aim, 1).y).toBeCloseTo(aim.groundY, 6);
    }
  });

  test('every puzzle differs from the one before it, round by round', () => {
    for (let i = 1; i < ALL.length; i++) {
      const a = ALL[i - 1];
      const b = ALL[i];
      expect(b.count.count).not.toBe(a.count.count);
      expect(Math.abs(b.aim.landingX - a.aim.landingX)).toBeGreaterThan(4);
      expect(Math.abs(b.angle.degrees - a.angle.degrees)).toBeGreaterThan(20);
      expect(Math.abs(b.beat.interval - a.beat.interval)).toBeGreaterThan(40);
      let dn = Math.abs(b.halve.normalDeg - a.halve.normalDeg);
      dn = Math.min(dn, 180 - dn);
      expect(dn).toBeGreaterThan(20);
      expect(b.halve.polygon).not.toEqual(a.halve.polygon);
      expect(b).not.toEqual({ ...a, n: b.n });
    }
  });

  test('no two puzzles are the same', () => {
    const seen = new Set(ALL.map((p) => JSON.stringify({ ...p, n: 0 })));
    expect(seen.size).toBe(PUZZLE_COUNT);
  });

  test('every cracker is a real shape with a big enough area', () => {
    for (const p of ALL) {
      expect(p.halve.polygon.length).toBeGreaterThanOrEqual(9);
      expect(polygonArea(p.halve.polygon)).toBeGreaterThan(1200);
    }
  });

  test('the halving line has exactly one right place', () => {
    for (const { halve } of ALL) {
      // The share rises steadily from 0 to 1 as the line slides across, so it crosses one half once.
      let last = -1;
      let crossings = 0;
      for (let i = 0; i <= 400; i++) {
        const s = shareAt(halve, i / 400);
        expect(s).toBeGreaterThanOrEqual(last);
        if (i > 0 && i < 400) expect(s).toBeGreaterThan(last);
        if (last < 0.5 && s >= 0.5) crossings++;
        last = s;
      }
      expect(crossings).toBe(1);
      expect(shareAt(halve, 0)).toBeCloseTo(0, 9);
      expect(shareAt(halve, 1)).toBeCloseTo(1, 9);
      const t = halvingT(halve);
      expect(shareAt(halve, t)).toBeCloseTo(0.5, 8);
    }
    // And cutting down the middle of the cracker is not the fair cut for most of them.
    const off = ALL.filter((p) => Math.abs(shareAt(p.halve, 0.5) - 0.5) > 0.03).length;
    expect(off).toBeGreaterThan(PUZZLE_COUNT * 0.4);
  });
});
