import { describe, expect, test } from 'vitest';
import { game } from './index';
import { groupsFound, mistakesOf, readDetail, score, type GroupsDetail } from './score';

const A = [0, 0, 0, 0];
const B = [1, 1, 1, 1];
const C = [2, 2, 2, 2];
const D = [3, 3, 3, 3];
const miss1 = [0, 0, 0, 1];
const miss2 = [1, 2, 2, 3];
const miss3 = [0, 1, 2, 3];
const miss4 = [3, 3, 3, 2];

const perfect: GroupsDetail = { solved: true, rows: [A, B, C, D] };
const lost: GroupsDetail = { solved: false, rows: [A, [1, 2, 2, 3], [1, 2, 3, 3], [1, 1, 2, 3], [1, 1, 1, 2]] };

describe('score', () => {
  test('points at both ends', () => {
    expect(score.points(perfect)).toBe(100);
    expect(score.points({ solved: true, rows: [miss1, A, B, C, D] })).toBe(90);
    expect(score.points({ solved: true, rows: [miss1, miss2, miss3, A, B, C, D] })).toBe(70);
    expect(score.points({ solved: false, rows: [miss1, miss2, miss3, miss4] })).toBe(0);
    expect(score.points(lost)).toBe(10);
    expect(score.points({ solved: false, rows: [A, B, [2, 2, 3, 3], [2, 3, 3, 3], [2, 2, 2, 3], [2, 3, 2, 3]] })).toBe(20);
  });

  test('counts found groups and mistakes', () => {
    expect(groupsFound(perfect)).toBe(4);
    expect(mistakesOf(perfect)).toBe(0);
    expect(mistakesOf(lost)).toBe(4);
    expect(groupsFound(lost)).toBe(1);
  });

  test('read keeps a good detail, also after JSON', () => {
    expect(readDetail(JSON.parse(JSON.stringify(perfect)))).toEqual(perfect);
    expect(game.read(lost)).toEqual(lost);
  });

  test('read rejects what could not have happened', () => {
    const bad: unknown[] = [
      null,
      'x',
      {},
      { solved: true },
      { solved: 'yes', rows: [A, B, C, D] },
      { solved: true, rows: [A, B, C] }, // a win needs all four groups
      { solved: true, rows: [A, A, B, C, D] }, // a group found twice
      { solved: true, rows: [A, B, C, D, miss1] }, // a guess after the end
      { solved: true, rows: [A, B, C, [3, 3, 3, 9]] },
      { solved: true, rows: [A, B, C, [3, 3, 3]] },
      { solved: true, rows: [A, B, C, [3, 3, 3, 3.5]] },
      { solved: true, rows: [A, B, [0, 2, 2, 3], C, D] }, // used tiles of a group already found
      { solved: true, rows: [A, B, C, [1, 1, 2, 3], D] }, // a guess when only one group was left
      { solved: true, rows: [miss1, miss2, miss3, miss4, A, B, C, D] }, // four mistakes is a loss
      { solved: false, rows: [A, B, C, D] },
      { solved: false, rows: [miss1, miss2, miss3] }, // a loss needs four mistakes
      { solved: false, rows: [miss1, miss2, miss3, miss4, miss1] },
      { solved: false, rows: [A, B, C, miss1, miss2, miss3, miss4] }, // three found means the fourth is found for her
      { solved: false, rows: [miss1, miss2, miss3, A, miss4].reverse() },
      { solved: false, rows: Array.from({ length: 9 }, () => miss1) },
    ];
    for (const detail of bad) expect(readDetail(detail), JSON.stringify(detail)).toBeNull();
  });

  test('every point total is between 0 and 100', () => {
    for (const detail of [perfect, lost, { solved: true, rows: [miss1, miss2, miss3, A, B, C, D] }]) {
      const points = score.points(detail);
      expect(points).toBeGreaterThanOrEqual(0);
      expect(points).toBeLessThanOrEqual(100);
    }
  });

  test('labels and share text give no answer away', () => {
    expect(game.label(perfect)).toBe('4 of 4');
    expect(game.label(lost)).toBe('1 of 4');
    const lines = game.share(lost);
    expect(lines[0]).toBe('Found 1 of 4 groups');
    expect(lines).toHaveLength(1 + lost.rows.length);
    for (const row of lines.slice(1)) expect([...row]).toHaveLength(4);
    expect(game.share(perfect).join('\n')).not.toMatch(/[a-z]{5,}\s+[a-z]{5,}\s+[a-z]{5,}/);
    expect(game.share({ solved: true, rows: [miss1, A, B, C, D] })[0]).toBe('Sorted with 1 mistake');
    expect(game.share(perfect)[0]).toBe('Sorted with no mistakes');
  });
});
