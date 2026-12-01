import { describe, expect, test } from 'vitest';
import { depthLabel, diveResultLine, diveShare, diveStepLine, diveZone } from './dive';

describe('the dive', () => {
  test('every point is one cracker deeper, and the Level maximum is the bottom', () => {
    expect(diveShare(0, 35)).toBe(0);
    expect(diveShare(7, 35)).toBeCloseTo(0.2);
    expect(diveShare(35, 35)).toBe(1);
    expect(diveShare(40, 35)).toBe(1);
    expect(diveShare(5, 0)).toBe(0);
  });

  test('zones follow the score bands, and only a perfect Level reaches the bottom', () => {
    expect(diveZone(0, 35)).toBe('top');
    expect(diveZone(12, 35)).toBe('top');
    expect(diveZone(13, 35)).toBe('middle');
    expect(diveZone(23, 35)).toBe('deep');
    expect(diveZone(34, 35)).toBe('deep');
    expect(diveZone(35, 35)).toBe('bottom');
  });

  test('labels count crackers', () => {
    expect(depthLabel(1)).toBe('1 cracker deep');
    expect(depthLabel(12)).toBe('12 crackers deep');
    expect(diveStepLine(5)).toBe('Blueberry dives 5 crackers deeper');
    expect(diveStepLine(1)).toBe('Blueberry dives 1 cracker deeper');
    expect(diveStepLine(0)).toBe('Blueberry stays put, crunching');
    expect(diveResultLine(0, 35)).toBe('Blueberry only sniffed the bag');
    expect(diveResultLine(21, 35)).toBe('Blueberry dove 21 crackers deep');
    expect(diveResultLine(35, 35)).toBe('Blueberry dove all 35 crackers to the bottom!');
  });
});
