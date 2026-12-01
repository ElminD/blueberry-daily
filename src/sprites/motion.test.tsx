import { readFileSync } from 'node:fs';
import { act, render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import { allVariations, blueberryMotion, composeBlueberry } from './blueberry';
import { composeLayers } from './compose';
import { allLemonVariations, composeLemon, lemonMotion } from './lemon';
import { LemonSprite } from './LemonSprite';
import { ALL_MOTION_GRIDS, animatedRuns, changedPixels, type SpriteMotion } from './motion';
import { OVERLAY_CHARS } from './palette';
import { PixelImage } from './PixelImage';
import { Sprite } from './Sprite';

const names = (motion: SpriteMotion) => motion.frames.map((f) => f.name);

describe('animation overlay grids', () => {
  test.each(Object.entries(ALL_MOTION_GRIDS))('%s uses palette characters in even rows', (_, grid) => {
    expect(grid.length).toBeGreaterThan(0);
    for (const row of grid) {
      expect(row.length).toBe(grid[0]!.length);
      for (const ch of row) expect(OVERLAY_CHARS.has(ch), `"${ch}"`).toBe(true);
    }
  });
});

describe('animation frames', () => {
  const cases = [
    ...allVariations().map((options) => ({
      label: JSON.stringify(options),
      base: composeBlueberry(options),
      motion: blueberryMotion(options),
    })),
    ...allLemonVariations().map((options) => ({
      label: `Lemon ${JSON.stringify(options)}`,
      base: composeLemon(options),
      motion: lemonMotion(options),
    })),
  ];

  test.each(cases)('$label: frames are 32x32, change something, and never touch the same pixel', ({ base, motion }) => {
    expect(motion.frames.length).toBeGreaterThan(0);
    const claimed = new Set<number>();
    for (const frame of motion.frames) {
      expect(frame.sprite.width).toBe(32);
      expect(frame.sprite.height).toBe(32);
      const changed = changedPixels(base, frame.sprite);
      expect(changed.length, frame.name).toBeGreaterThan(0);
      // Small, local changes: a blink or a twitch, not a redraw.
      expect(changed.length, frame.name).toBeLessThan(120);
      for (const i of changed) {
        expect(claimed.has(i), `${frame.name} overlaps another frame`).toBe(false);
        claimed.add(i);
      }
    }
  });

  test('open eyes blink, shut eyes do not', () => {
    expect(names(blueberryMotion({ reaction: 'calm' }))).toContain('blink');
    expect(names(blueberryMotion({ reaction: 'smug' }))).toContain('blink');
    expect(names(blueberryMotion({ reaction: 'blissful' }))).not.toContain('blink');
    expect(names(lemonMotion())).toContain('blink');
  });

  test('sitting cats flick their tails and twitch an ear, unless the ears are hidden', () => {
    expect(names(blueberryMotion({ pose: 'sit' }))).toEqual(['blink', 'ear', 'tail']);
    expect(names(blueberryMotion({ pose: 'loaf' }))).toEqual(['blink', 'ear']);
    expect(names(blueberryMotion({ reaction: 'pounce' }))).not.toContain('ear');
    expect(names(lemonMotion({ outfit: 'cowboy-hat' }))).toEqual(['blink', 'tail']);
  });

  test.each(['sleep-curled', 'sleep-belly-up'] as const)('the z over %s floats in clear air', (pose) => {
    const base = composeBlueberry({ pose });
    for (const frame of blueberryMotion({ pose }).frames) {
      for (const i of changedPixels(base, frame.sprite)) expect(base.pixels[i], frame.name).toBeNull();
    }
  });

  test('happy faces hop, sleeping cats breathe slowly with floating z', () => {
    expect(blueberryMotion({ reaction: 'awe' }).mood).toBe('happy');
    expect(blueberryMotion({ reaction: 'blissful' }).mood).toBe('happy');
    expect(blueberryMotion({ reaction: 'calm' }).mood).toBe('awake');
    for (const motion of [blueberryMotion({ pose: 'sleep-curled' }), blueberryMotion({ pose: 'sleep-belly-up' })]) {
      expect(motion.mood).toBe('asleep');
      expect(names(motion)).toEqual(['z1', 'z2']);
    }
    expect(names(lemonMotion({ pose: 'sleep-curled' }))).toEqual(['z1', 'z2']);
  });
});

describe('animatedRuns', () => {
  test('keeps shared pixels still, draws changes on top, and hides pixels a frame clears', () => {
    const base = composeLayers(3, 1, [{ grid: ['KGK'] }]);
    const frame = composeLayers(3, 1, [{ grid: ['KW.'] }]);
    const { still, frames } = animatedRuns(base, [{ name: 'tail', sprite: frame }]);
    expect(still.map((r) => [r.x, r.length])).toEqual([
      [0, 1],
      [1, 1],
    ]);
    expect(frames[0]!.on.map((r) => r.x)).toEqual([1]);
    expect(frames[0]!.off.map((r) => r.x)).toEqual([2]);
  });
});

describe('animated sprites', () => {
  test('a sprite without motion draws plain runs with no animation groups', () => {
    const { container } = render(<PixelImage sprite={composeLayers(2, 1, [{ grid: ['KK'] }])} label="dot" />);
    const svg = container.querySelector('svg')!;
    expect(svg.classList.contains('pixel-sprite')).toBe(false);
    expect(svg.querySelector('g')).toBeNull();
  });

  test('Blueberry gets frame groups, a mood and a random cycle offset', () => {
    render(<Sprite name="sit" reaction="awe" />);
    const svg = screen.getByRole('img', { name: 'Blueberry sitting, awe' });
    expect(svg.classList.contains('pixel-sprite')).toBe(true);
    expect(svg.getAttribute('data-mood')).toBe('happy');
    expect(svg.style.getPropertyValue('--sprite-seed')).toMatch(/^0\.\d{3}$|^1\.000$/);
    const frames = [...svg.querySelectorAll('.pixel-sprite__on')].map((g) => g.getAttribute('data-frame'));
    expect(frames).toEqual(['blink', 'ear', 'tail']);
    // The tail tip moves, so its old pixels sit in their own group to be hidden.
    expect(svg.querySelector('.pixel-sprite__off[data-frame="tail"]')).not.toBeNull();
  });

  test('Lemon animates too', () => {
    render(<LemonSprite outfit="bandana" />);
    const svg = screen.getByRole('img', { name: 'Lemon sitting, calm, wearing a red bandana' });
    expect(svg.getAttribute('data-mood')).toBe('awake');
  });

  test('hops once when the sprite changes, but not when it first appears', () => {
    const { container, rerender } = render(<Sprite name="sit" reaction="calm" />);
    const svg = () => container.querySelector('svg')!;
    expect(svg().classList.contains('pixel-sprite--pop')).toBe(false);
    act(() => rerender(<Sprite name="sit" reaction="calm" />));
    expect(svg().classList.contains('pixel-sprite--pop')).toBe(false);
    act(() => rerender(<Sprite name="sit" reaction="goofy" />));
    expect(svg().classList.contains('pixel-sprite--pop')).toBe(true);
  });
});

describe('motion.css', () => {
  // Vitest stubs CSS imports, so read the file itself (tests run from the repo root).
  const css = readFileSync('src/sprites/motion.css', 'utf8');
  const block = (start: number) => {
    let depth = 0;
    for (let i = css.indexOf('{', start); i < css.length; i++) {
      if (css[i] === '{') depth++;
      if (css[i] === '}' && --depth === 0) return css.slice(start, i + 1);
    }
    throw new Error('Unclosed block');
  };
  const media = block(css.indexOf('@media (prefers-reduced-motion: no-preference)'));

  test('every animation is inside the no-preference media query, so reduced motion keeps the cats still', () => {
    const outside = css.replace(media, '');
    expect(outside).not.toMatch(/animation\s*:/);
    expect(media.match(/animation\s*:/g)!.length).toBeGreaterThan(5);
  });

  test('while a Level is played only the blink runs', () => {
    const inner = media.slice(media.indexOf('{') + 1).replace(/\/\*[\s\S]*?\*\//g, '');
    const rules = inner.split('}').filter((rule) => /animation\s*:/.test(rule));
    for (const rule of rules) {
      const selector = rule.slice(0, rule.indexOf('{'));
      if (selector.includes("data-frame='blink'")) continue;
      for (const part of selector.split(',')) expect(part.trim().startsWith('body:not(.bb-page--calm)'), part).toBe(true);
    }
  });

  test('moves are whole art pixels with stepped timing', () => {
    for (const move of css.match(/translateY\([^)]*\)/g)!) expect(move).toMatch(/^translateY\(-?[12]px\)$/);
    for (const timing of media.match(/animation\s*:[^;]*/g)!) expect(timing).toContain('step-end');
  });
});
