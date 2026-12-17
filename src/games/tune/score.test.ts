import { describe, expect, test } from 'vitest';
import { game } from './index';
import { score } from './score';

describe('First Notes score', () => {
  test('reads good details and rejects bad ones', () => {
    expect(score.read({ marks: 'w' })).toEqual({ marks: 'w' });
    expect(score.read({ marks: 'msmw' })).toEqual({ marks: 'msmw' });
    expect(score.read({ marks: 'mmmmmw' })).toEqual({ marks: 'mmmmmw' });
    expect(score.read({ marks: 'mmmmmm' })).toEqual({ marks: 'mmmmmm' });
    expect(score.read({ marks: 'ssssss' })).toEqual({ marks: 'ssssss' });
    for (const bad of [
      null,
      undefined,
      'w',
      7,
      {},
      { marks: 5 },
      { marks: '' },
      { marks: 'm' }, // still going: not a finished day
      { marks: 'mmmmm' },
      { marks: 'wm' }, // a right guess ends the day
      { marks: 'mwm' },
      { marks: 'mmmmmmw' }, // seven tries
      { marks: 'mmmmmmm' },
      { marks: 'x' },
      { marks: 'W' },
    ]) {
      expect(score.read(bad)).toBeNull();
    }
  });

  test('points are 100, 85, 70, 55, 40, 25, or 0', () => {
    expect(score.points({ marks: 'w' })).toBe(100);
    expect(score.points({ marks: 'mw' })).toBe(85);
    expect(score.points({ marks: 'smw' })).toBe(70);
    expect(score.points({ marks: 'smmw' })).toBe(55);
    expect(score.points({ marks: 'smmsw' })).toBe(40);
    expect(score.points({ marks: 'smmssw' })).toBe(25);
    expect(score.points({ marks: 'mmmmmm' })).toBe(0);
    expect(score.points({ marks: 'ssssss' })).toBe(0);
  });

  test('the label and the share text do not give the tune away', () => {
    expect(game.label({ marks: 'msw' })).toBe('Got it in 3');
    expect(game.label({ marks: 'mmmmmm' })).toBe('Missed it');
    const won = game.share({ marks: 'msw' });
    expect(won[0]).toBe('🟥⬜🟩⬛⬛⬛');
    expect(won.join(' ')).toMatch(/try 3 of 6/);
    const lost = game.share({ marks: 'msmsms' });
    expect(lost[0].match(/⬛/g)).toBeNull();
    expect(lost[0]).toBe('🟥⬜🟥⬜🟥⬜');
  });
});
