// Small idle animations for the cat sprites. An animation frame is the whole sprite drawn again
// with a few pixels changed (eyes shut, an ear tip down, the tail tip moved). PixelImage draws
// the pixels both share once and puts the changed pixels in their own groups, which
// src/sprites/motion.css switches on and off with steps() timing. Whole-body moves (breathing,
// a hop) are whole art-pixel translates in the same CSS. Nothing animates through React state.
import { toRuns, type ComposedSprite, type Grid, type Layer, type PixelRun } from './compose';

export const FRAME_NAMES = ['blink', 'ear', 'tail', 'z1', 'z2'] as const;
export type FrameName = (typeof FRAME_NAMES)[number];

/**
 * How the whole sprite moves: a slow breath when awake, a little hop now and then when happy,
 * slower breathing asleep. "still" keeps the body in place (only the frames play), for a sprite
 * whose screen moves it in its own way, like the upside-down diver in the Cheez-It bag.
 */
export type SpriteMood = 'awake' | 'happy' | 'asleep' | 'still';

export interface SpriteFrame {
  readonly name: FrameName;
  readonly sprite: ComposedSprite;
}

export interface SpriteMotion {
  readonly mood: SpriteMood;
  readonly frames: readonly SpriteFrame[];
}

/** One frame split for drawing: pixels it draws over the still sprite, and still pixels it hides. */
export interface FrameRuns {
  readonly name: FrameName;
  readonly on: PixelRun[];
  readonly off: PixelRun[];
}

export interface AnimatedRuns {
  /** Drawn all the time. */
  readonly still: PixelRun[];
  readonly frames: FrameRuns[];
}

const masked = (sprite: ComposedSprite, keep: (i: number) => boolean): ComposedSprite => ({
  ...sprite,
  pixels: sprite.pixels.map((ch, i) => (keep(i) ? ch : null)),
});

/** The pixels that change in a frame, as indexes into the sprite. */
export function changedPixels(base: ComposedSprite, frame: ComposedSprite): number[] {
  if (frame.width !== base.width || frame.height !== base.height) {
    throw new Error(`Frame is ${frame.width}x${frame.height}, the sprite is ${base.width}x${base.height}`);
  }
  const changed: number[] = [];
  frame.pixels.forEach((ch, i) => {
    if (ch !== base.pixels[i]) changed.push(i);
  });
  return changed;
}

/**
 * Splits a sprite and its frames into runs: the still pixels, and per frame the pixels it draws
 * on top ("on") and the still pixels it turns transparent ("off", left out of the still runs).
 */
export function animatedRuns(base: ComposedSprite, frames: readonly SpriteFrame[]): AnimatedRuns {
  const hidden = new Set<number>();
  const split = frames.map(({ name, sprite }) => {
    const changed = new Set(changedPixels(base, sprite));
    const off = new Set([...changed].filter((i) => sprite.pixels[i] === null));
    for (const i of off) hidden.add(i);
    return {
      name,
      on: toRuns(masked(sprite, (i) => changed.has(i))),
      off: toRuns(masked(base, (i) => off.has(i))),
    };
  });
  return { still: toRuns(masked(base, (i) => !hidden.has(i))), frames: split };
}

// Shared overlay grids. Head coordinates match HEAD in src/sprites/blueberry/head.ts, which
// Lemon's head shares.

/** The viewer's-left ear flicks down: the tip pixel goes and the top flattens, at head x=6, y=0. */
export const EAR_TWITCH: Grid = ['._.', 'KKK'];
export const EAR_TWITCH_X = 6;

/**
 * The tail tip on the sit pose swings one pixel to the right, upright over the tail below it.
 * Drawn at x=25, y=18. `tip` is the tail tip color.
 */
export const tailFlick = (tip: string): Grid => ['..._KK.', `.._K${tip}${tip}K`, `.._K${tip}${tip}K`];
export const TAIL_FLICK_X = 25;
export const TAIL_FLICK_Y = 18;

/** A small "z" and a bigger one floating up from a sleeping cat. */
export const Z_SMALL: Grid = ['NNN', '.N.', 'NNN'];
export const Z_BIG: Grid = ['NNNN', '..N.', '.N..', 'NNNN'];

/** Where the two z's float for each sleeping pose, clear of the ears. */
export const Z_SPOTS = {
  'sleep-curled': { small: { x: 25, y: 5 }, big: { x: 28, y: 0 } },
  'sleep-belly-up': { small: { x: 26, y: 8 }, big: { x: 28, y: 2 } },
} as const;

/** The two z frames for a sleeping pose, as layers to add on top of the still sprite. */
export function zLayers(pose: keyof typeof Z_SPOTS): { z1: Layer; z2: Layer } {
  const { small, big } = Z_SPOTS[pose];
  return { z1: { grid: Z_SMALL, ...small }, z2: { grid: Z_BIG, ...big } };
}

/** Every animation overlay grid, for format tests. */
export const ALL_MOTION_GRIDS = {
  EAR_TWITCH,
  TAIL_FLICK_BLUEBERRY: tailFlick('D'),
  TAIL_FLICK_LEMON: tailFlick('d'),
  Z_SMALL,
  Z_BIG,
} as const;
