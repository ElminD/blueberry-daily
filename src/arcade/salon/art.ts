// The salon's small props, typed as grids in the shared palette: Lemon's pink hot-air styler and its
// attachments, the stars and hearts, and the decor she unlocks.
import { composeLayers, type ComposedSprite, type Grid } from '../../sprites/compose';
import { recolor } from './clients';
import type { Attachment, Decor } from './rules';

const compose = (grid: Grid): ComposedSprite => composeLayers(grid[0]!.length, grid.length, [{ grid }]);

/** The styler's handle: pink with a silver collar and a white switch. Attachments click onto the top. */
const HANDLE: Grid = [
  '.llllll.',
  '.kjhhik.',
  '.kjhhik.',
  '.kjhWik.',
  '.kjhWik.',
  '.kjhhik.',
  '.kjhhik.',
  '.kjhhik.',
  '.kjhhik.',
  '.kjhhik.',
  '.kihhik.',
  '..kiik..',
  '...kk...',
];

const HEADS: Readonly<Record<Attachment, Grid>> = {
  // A flat nozzle that squeezes the air into a blade, for drying.
  dryer: [
    'kkkkkkkk',
    'kllllllk',
    '.klwwlk.',
    '.klwwlk.',
    '..khik..',
    '.khjhik.',
    '.khjhik.',
  ],
  // A flat brush with rows of bristles, for sleek hair.
  paddle: [
    '.kkkkkk.',
    'khWhWhik',
    'khhhhhik',
    'khWhWhik',
    'khhhhhik',
    'khWhWhik',
    'khhhhhik',
    'khWhWhik',
    'khhhhhik',
    '.kkkkkk.',
    '..khik..',
  ],
  // A round barrel with bristles all the way round, for a blowout.
  round: [
    '..kkkk..',
    'l.kjik.l',
    '.lkjikl.',
    'l.kjik.l',
    '.lkjikl.',
    'l.kjik.l',
    '.lkjikl.',
    'l.kjik.l',
    '.lkjikl.',
    '..kkkk..',
    '..khik..',
  ],
  // A fat barrel the hair wraps round, for loose waves.
  'wide-barrel': [
    '..kkkk..',
    '.kjhhik.',
    '.kjhiik.',
    '.kjihik.',
    '.kiihik.',
    '.kjhhik.',
    '.kjhiik.',
    '.kjihik.',
    '.kiihik.',
    '.kjhhik.',
    '.kkkkkk.',
    '..khik..',
  ],
  // A thin barrel, for tight bouncy curls.
  'slim-barrel': [
    '...kk...',
    '..kjik..',
    '..kiik..',
    '..kjik..',
    '..kiik..',
    '..kjik..',
    '..kiik..',
    '..kjik..',
    '..kiik..',
    '..kjik..',
    '..kiik..',
    '..kjik..',
    '..kkkk..',
    '..khik..',
  ],
};

/** The tallest head, so every styler sprite is the same size and swapping heads does not jump. */
const HEAD_ROWS = Math.max(...Object.values(HEADS).map((g) => g.length));
export const STYLER_WIDTH = 8;
export const STYLER_HEIGHT = HEAD_ROWS + HANDLE.length;

/** The pink styler with one attachment on, standing upright. */
export function composeStyler(attachment: Attachment): ComposedSprite {
  const head = HEADS[attachment];
  return composeLayers(STYLER_WIDTH, STYLER_HEIGHT, [
    { grid: head, y: HEAD_ROWS - head.length },
    { grid: HANDLE, y: HEAD_ROWS },
  ]);
}

const STAR: Grid = ['...J...', '..JYJ..', 'JJJYJJJ', 'JYYZYYJ', '.JYYYJ.', 'JYYJYYJ', 'JJJ.JJJ'];
export const STAR_FULL = compose(STAR);
export const STAR_EMPTY = recolor(STAR_FULL, { J: '2', Y: 'l', Z: 'l' });

const HEART: Grid = ['.kk.kk.', 'khhkhhk', 'khjhhhk', '.khhhk.', '..khk..', '...k...'];
export const HEART_FULL = compose(HEART);
export const HEART_EMPTY = recolor(HEART_FULL, { h: 'W', j: 'W', k: 'i' });

export const SPARKLE = compose(['..Y..', '..Z..', 'YZWZY', '..Z..', '..Y..']);

/** A pair of scissors, for the trim buttons. */
export const SCISSORS = compose(['2...2', '.2.2.', '..2..', '.khk.', 'k.k.k', 'kk.kk']);

const DECOR_GRIDS: Readonly<Record<Exclude<Decor, 'garland'>, Grid>> = {
  plant: [
    '....F.....',
    '...FfF..F.',
    '.F.FfF.FfF',
    'FfF.fFFfF.',
    '.FfFfFfF..',
    '..FfXfF...',
    '...fXf....',
    '....X.....',
    '.kkkkkkkk.',
    '.khhhhhik.',
    '.khjhhiik.',
    '..khhhik..',
    '..khhhik..',
    '...kkkk...',
  ],
  'disco-ball': [
    '....kk....',
    '....kk....',
    '..kkkkkk..',
    '.kWl3l3lk.',
    'kWl3l3l32k',
    'kl3lWl3l2k',
    'k3l3l3l32k',
    'kl3l3lWl2k',
    'k3l3l3l32k',
    '.k3l3l32k.',
    '..kkkkkk..',
  ],
};

export const PLANT = compose(DECOR_GRIDS.plant);
export const DISCO_BALL = compose(DECOR_GRIDS['disco-ball']);

/** Every grid typed in this file, for the format test. */
export const ALL_SALON_GRIDS: Readonly<Record<string, Grid>> = { HANDLE, ...HEADS, STAR, HEART, ...DECOR_GRIDS };
